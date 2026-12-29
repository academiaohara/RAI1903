      // Injected into the original document class. Physics and native timelines stay intact.
      private var raiConfig:Object;
      private var raiCallback:String = "";
      private var raiFinished:Boolean = false;
      private var raiDisposed:Boolean = false;
      private var raiUserPaused:Boolean = false;
      private var raiNativePaused:Boolean = false;
      private var raiRightSide:String = "away";
      private var raiLeftSide:String = "home";
      private var raiPeriod:String = "regular";
      private var raiDuration:int = 60;
      private var raiExtraDuration:int = 20;
      private var raiPreviousLeft:int = 0;
      private var raiPreviousRight:int = 0;
      private var raiMasks:Object = {home:0,away:0};
      private var raiKeyStates:Object = {};
      private var raiHeadSprites:Object = {};
      private var raiHeadLoaders:Array = [];
      private var raiVisitorHead:Sprite;
      private var raiAnnouncement:String = "";
      private var raiAnnouncementFrames:int = 0;
      private var raiItems:Object = {home:0,away:0};
      private var raiLastTouchMethod:String = "other";
      private var raiRoundGeneration:int = 0;
      private var raiLeftSaveTimer:int = 1000;
      private var raiPendingStart:Boolean = false;
      private var raiPendingLevel:int = 7;
      private var raiGameReady:Boolean = false;

      private function raiBoot() : void
      {
         stop();
         mouseChildren = false;
         mouseEnabled = false;
         stage.frameRate = 30;
         var parameters:Object = loaderInfo.parameters;
         raiCallback = parameters.raiCallback ? String(parameters.raiCallback) : "";
         if(ExternalInterface.available)
         {
            ExternalInterface.addCallback("raiStart",raiStart);
            ExternalInterface.addCallback("raiInput",raiInput);
            ExternalInterface.addCallback("raiPause",raiPause);
            ExternalInterface.addCallback("raiAudio",raiAudio);
            ExternalInterface.addCallback("raiDispose",raiDispose);
            raiEmit("ready",{bridgeVersion:1,width:800,height:480,frameRate:30,engine:"sports-heads-original"});
         }
      }

      private function raiEmit(kind:String, payload:Object) : void
      {
         if(raiDisposed || !ExternalInterface.available || raiCallback.length == 0) return;
         try { ExternalInterface.call(raiCallback,kind,payload); }
         catch(error:Error) { trace("RAI bridge callback: " + error.message); }
      }

      public function raiStart(config:Object) : void
      {
         if(raiConfig != null || config == null || raiDisposed) return;
         try
         {
            raiConfig = config;
            raiFinished = false;
            raiPeriod = "regular";
            raiDuration = Math.max(10,Math.min(600,int(config.duration || 60)));
            raiExtraDuration = 20;
            TwoPlayers = config.mode == "versus";
            raiRightSide = TwoPlayers ? "away" : String(config.controlledSide || "home");
            raiLeftSide = raiRightSide == "home" ? "away" : "home";
            round = 1;
            faceNum = 1;
            nextOpponent = 2;
            tpskin1 = 2;
            tpskin2 = 1;
            homeADV = false;
            tpGameType = 0;
            tpSpecials = 0;
            upgradeLOCK = false;
            var right:Object = config[raiRightSide];
            var left:Object = config[raiLeftSide];
            var levels:Object = right.levels || {};
            upgradeList[0] = [raiLevel(levels,"jump"),raiLevel(levels,"speed"),raiLevel(levels,"backtrack"),raiLevel(levels,"power"),0,0,0];
            raiItems.home = config.home.items ? Math.max(0,Math.min(5,int(config.home.items.bigHead))) : 0;
            raiItems.away = config.away.items ? Math.max(0,Math.min(5,int(config.away.items.bigHead))) : 0;
            // Original jersey/head frame indexes are only fallbacks while custom art loads.
            teamList[0][0] = String(right.shortName || right.clubName || "LOCAL");
            teamList[1][0] = String(left.shortName || left.clubName || "VISITANTE");
            var arenaLevels:Object = {classic:7,pyramid:16,pivot:8,pillar:1,dome:10,twin:3,arch:14,beams:13,bumpers:6};
            var arenaLevel:int = config.arenaLevel ? int(config.arenaLevel) : int(arenaLevels[String(config.arena)] || 7);
            arenaLevel = Math.max(1,Math.min(20,arenaLevel));
            tpPitch = arenaLevel + 1;
            raiExtrasStart();
            // Timeline changes made inside ExternalInterface can race queued native frame actions.
            raiPendingLevel = arenaLevel;
            raiPendingStart = true;
            raiAudio(config.soundEnabled !== false,config.musicEnabled === true);
         }
         catch(error:Error)
         {
            raiEmit("error",{message:"No se pudo preparar el partido original: " + error.message});
         }
      }

      private function raiLevel(levels:Object, name:String) : int
      {
         return levels && levels[name] != null ? Math.max(0,Math.min(5,int(levels[name]))) : 0;
      }

      private function raiLeftLevel(name:String) : int
      {
         return raiConfig == null ? 0 : raiLevel(raiConfig[raiLeftSide].levels,name);
      }

      private function raiGameFrameReady() : void
      {
         if(raiConfig == null || raiGameReady) return;
         briefer.y = 1000;
         timeMode = true;
         timeLeft = raiDuration;
         timeLeftBitch = 0;
         initLevel();
         if(currentFrame != 23 || ball == null || hero == null || opp == null) throw new Error("No se ha creado el campo original.");
         raiGameReady = true;
         raiLoadHead("home",String(raiConfig.home.headUrl || ""));
         raiLoadHead("away",String(raiConfig.away.headUrl || ""));
         raiLoadVisitorHead();
         raiEmit("started",{bridgeVersion:1,frame:currentFrame,width:800,height:480,timeLeft:timeLeft});
         raiUpdate();
      }

      private function raiBeginPendingMatch() : void
      {
         raiPendingStart = false;
         try
         {
            stop();
            startLevel(raiPendingLevel);
         }
         catch(error:Error)
         {
            raiEmit("error",{message:"No se pudo abrir el campo original: " + error.message});
         }
      }

      private function raiApplyRound() : void
      {
         if(raiConfig == null || raiDisposed) return;
         var difficulty:Number = raiConfig.difficulty == null ? 0.55 : Number(raiConfig.difficulty);
         AI_levelNum = Math.max(1,Math.min(10,Math.round(1 + difficulty * 9)));
         teamLeftName = String(raiConfig[raiLeftSide].shortName || raiConfig[raiLeftSide].clubName);
         teamRightName = String(raiConfig[raiRightSide].shortName || raiConfig[raiRightSide].clubName);
         raiApplyPurchasedGoalBaseline();
         raiSyncRoundScore();
         raiHideHud();
         raiSyncHeads();
         raiExtrasResetRound();
         if(raiPeriod == "golden" && ball != null)
         {
            var goldenBall:DisplayObject = ball.GetUserData() as DisplayObject;
            if(goldenBall != null) goldenBall.transform.colorTransform = new flash.geom.ColorTransform(1,0.70,0.28,1,16,8,2,0);
         }
      }

      private function raiSyncRoundScore() : void
      {
         if(raiConfig == null || scoreMC == null || scoreMC.score_txt == null) return;
         // scoreMC.displaySelf writes native body order. Its text is then kept
         // upright while the field is mirrored, so its digits need rendered order.
         // Only do this at the round reset: writeText also carries pickup feedback.
         var first:int = raiConfig.mirror === true ? scoreRight : scoreLeft;
         var second:int = raiConfig.mirror === true ? scoreLeft : scoreRight;
         scoreMC.score_txt.text = first + " - " + second;
      }

      private function raiHideHud() : void
      {
         // scores.walls is the original obstacle artwork: it must remain visible.
         var names:Array = ["briefer","timeInd","matchPoint","achAward","pauseBtn","soundBtn","musicBtn","goal_txt"];
         for each(var name:String in names)
         {
            if(this[name] is DisplayObject) DisplayObject(this[name]).visible = false;
         }
         if(cover != null) cover.visible = false;
         // Keep native pickup feedback, countdown and goal animation; reflection must not reverse their text.
         for each(name in ["scoreMC","Counter","goalWords"])
         {
            if(this[name] is MovieClip)
            {
               MovieClip(this[name]).visible = true;
               MovieClip(this[name]).scaleX = raiConfig != null && raiConfig.mirror === true ? -1 : 1;
            }
         }
         // Keep the native countdown and goal text clear of the web's top HUD row.
         if(Counter != null && Counter.y >= 0 && Counter.y < 480) Counter.y = 105;
         if(goalWords != null && inGoal && goalWords.y >= 0 && goalWords.y < 480) goalWords.y = 110;
         if(scores != null)
         {
            for(var i:int = 0; i < scores.numChildren; ++i)
            {
               var child:DisplayObject = scores.getChildAt(i);
               if(child != scores.walls) child.visible = false;
            }
         }
      }

      private function raiHeadContentBounds(data:BitmapData) : Rectangle
      {
         // Generated PNGs may contain almost invisible alpha1 pixels far from
         // the face. Crop to alpha>=128 so that noise cannot shrink the art.
         var bounds:Rectangle = data.getColorBoundsRect(0x80000000,0x80000000,true);
         // Preserve intentionally translucent images that have no opaque core.
         if(bounds.width == 0 || bounds.height == 0) bounds = data.getColorBoundsRect(0xFF000000,0,false);
         return bounds;
      }

      private function raiLoadHead(side:String, source:String) : void
      {
         raiCreateFallbackHead(side);
         if(source.length == 0) return;
         var loader:Loader = new Loader();
         raiHeadLoaders.push(loader);
         loader.contentLoaderInfo.addEventListener(Event.COMPLETE,function(event:Event):void
         {
            if(raiDisposed) return;
            var bitmap:Bitmap = loader.content as Bitmap;
            if(bitmap == null) return;
            var bounds:Rectangle = raiHeadContentBounds(bitmap.bitmapData);
            if(bounds.width > 0 && bounds.height > 0)
            {
               var cropped:BitmapData = new BitmapData(int(bounds.width),int(bounds.height),true,0);
               cropped.copyPixels(bitmap.bitmapData,bounds,new Point(0,0));
               bitmap = new Bitmap(cropped);
            }
            bitmap.smoothing = false;
            // Sibling art keeps native YourHead.height/Heads.height and collision sizes unchanged.
            var sprite:Sprite = new Sprite();
            // Native portrait frames occupy roughly 42–45 px, with a round head above the boot.
            // Fill that silhouette instead of making a tall reference portrait a narrow 32 px face.
            bitmap.width = 44;
            bitmap.height = 44;
            bitmap.x = -bitmap.width / 2;
            bitmap.y = -bitmap.height / 2;
            sprite.addChild(bitmap);
            sprite.mouseEnabled = false;
            sprite.mouseChildren = false;
            raiInstallHead(side,sprite);
         });
         loader.contentLoaderInfo.addEventListener(IOErrorEvent.IO_ERROR,function(event:IOErrorEvent):void
         {
            raiEmit("artWarning",{side:side,message:"No se pudo cargar la ilustración del jugador."});
         });
         loader.contentLoaderInfo.addEventListener(SecurityErrorEvent.SECURITY_ERROR,function(event:SecurityErrorEvent):void
         {
            raiEmit("artWarning",{side:side,message:"La ilustración no está disponible desde este origen."});
         });
         loader.load(new URLRequest(source),new LoaderContext(false));
      }

      private function raiInstallHead(side:String, sprite:Sprite) : void
      {
         var old:Sprite = raiHeadSprites[side] as Sprite;
         if(old != null && old.parent != null) old.parent.removeChild(old);
         raiHeadSprites[side] = sprite;
         addChild(sprite);
         raiSyncHeads();
      }

      private function raiLoadVisitorHead() : void
      {
         var source:String = raiConfig.art && raiConfig.art.visitorHead ? String(raiConfig.art.visitorHead) : "";
         if(source.length == 0) return;
         var loader:Loader = new Loader();
         raiHeadLoaders.push(loader);
         loader.contentLoaderInfo.addEventListener(Event.COMPLETE,function(event:Event):void
         {
            if(raiDisposed || !raiGameReady) return;
            var bitmap:Bitmap = loader.content as Bitmap;
            if(bitmap == null) return;
            var bounds:Rectangle = raiHeadContentBounds(bitmap.bitmapData);
            if(bounds.width > 0 && bounds.height > 0)
            {
               var cropped:BitmapData = new BitmapData(int(bounds.width),int(bounds.height),true,0);
               cropped.copyPixels(bitmap.bitmapData,bounds,new Point(0,0));
               bitmap = new Bitmap(cropped);
            }
            bitmap.smoothing = false;
            raiFitVisitorBitmap(bitmap);
            var sprite:Sprite = new Sprite();
            sprite.addChild(bitmap);
            sprite.mouseEnabled = false;
            sprite.mouseChildren = false;
            raiInstallVisitorHead(sprite);
         });
         loader.contentLoaderInfo.addEventListener(IOErrorEvent.IO_ERROR,function(event:IOErrorEvent):void
         {
            raiEmit("artWarning",{side:"visitor",message:"No se pudo cargar la ilustración del espontáneo."});
         });
         loader.contentLoaderInfo.addEventListener(SecurityErrorEvent.SECURITY_ERROR,function(event:SecurityErrorEvent):void
         {
            raiEmit("artWarning",{side:"visitor",message:"La ilustración del espontáneo no está disponible desde este origen."});
         });
         loader.load(new URLRequest(source),new LoaderContext(false));
      }

      private function raiFitVisitorBitmap(bitmap:Bitmap) : void
      {
         // The native artwork is51x48 at(-25,-27); its r20 collider is smaller.
         // Use the actual local visual bounds so the replacement keeps its size.
         var bounds:Rectangle = StreakerHead.getBounds(StreakerHead);
         bitmap.width = bounds.width;
         bitmap.height = bounds.height;
         bitmap.x = bounds.x;
         bitmap.y = bounds.y;
      }

      private function raiInstallVisitorHead(sprite:Sprite) : void
      {
         if(raiDisposed || !raiGameReady || sprite == null) return;
         if(raiVisitorHead != null && raiVisitorHead.parent != null) raiVisitorHead.parent.removeChild(raiVisitorHead);
         raiVisitorHead = sprite;
         addChild(sprite);
         raiSyncVisitorHead();
      }

      private function raiSyncVisitorHead() : void
      {
         if(raiVisitorHead == null || StreakerHead == null) return;
         StreakerHead.visible = false;
         raiVisitorHead.x = StreakerHead.x;
         raiVisitorHead.y = StreakerHead.y;
         raiVisitorHead.scaleX = Math.abs(StreakerHead.scaleX);
         raiVisitorHead.scaleY = Math.abs(StreakerHead.scaleY);
         raiVisitorHead.rotation = 0;
         raiVisitorHead.visible = streakerAlive && !raiDisposed;
         if(raiVisitorHead.parent == this && StreakerHead.parent == this)
         {
            var spriteIndex:int = getChildIndex(raiVisitorHead);
            var headIndex:int = getChildIndex(StreakerHead);
            var target:int = Math.min(numChildren - 1,headIndex + (spriteIndex < headIndex ? 0 : 1));
            if(spriteIndex != target) setChildIndex(raiVisitorHead,target);
         }
      }

      private function raiColor(value:*, fallback:uint) : uint
      {
         var hex:String = value ? String(value).replace("#","") : "";
         return hex.length == 6 ? uint(parseInt(hex,16)) : fallback;
      }

      private function raiCreateFallbackHead(side:String) : void
      {
         var appearance:Object = raiConfig[side].appearance || {};
         var skin:uint = raiColor(appearance.skin,0xe6b78c);
         var hair:uint = raiColor(appearance.hair,0x35271f);
         var style:String = String(appearance.hairStyle || "short");
         var sprite:Sprite = new Sprite();
         sprite.mouseEnabled = false;
         sprite.mouseChildren = false;
         var g:Graphics = sprite.graphics;
         g.lineStyle(1.6,0x18212b);
         g.beginFill(skin);
         g.drawCircle(-16,0,3.5);
         g.drawEllipse(-16.5,-18,33,36);
         g.endFill();
         if(appearance.beard)
         {
            g.lineStyle();
            g.beginFill(hair);
            g.moveTo(-15,2); g.lineTo(-10,11); g.lineTo(1,18); g.lineTo(12,12); g.lineTo(16,4);
            g.lineTo(12,14); g.lineTo(3,19); g.lineTo(-8,17); g.lineTo(-15,8); g.lineTo(-15,2);
            g.endFill();
         }
         g.lineStyle();
         g.beginFill(hair);
         if(style == "curly")
         {
            for(var i:int = 0; i < 6; ++i) g.drawCircle(-13 + i * 5.3,-15 - Math.sin(i / 5 * Math.PI) * 2,4.2);
            g.drawRect(-17,-14,4,9);
         }
         else if(style == "bald")
         {
            g.drawEllipse(-17,-11,4,12);
            g.drawEllipse(12,-11,4,5);
         }
         else
         {
            g.moveTo(-17,-7); g.lineTo(-16,-15); g.lineTo(-10,-20); g.lineTo(-3,-18); g.lineTo(3,-20);
            g.lineTo(13,-17); g.lineTo(17,-10); g.lineTo(8,-12); g.lineTo(1,-10); g.lineTo(-11,-11); g.lineTo(-13,-4); g.lineTo(-17,-7);
         }
         g.endFill();
         g.lineStyle(1.7,hair);
         g.moveTo(-4,-6); g.lineTo(1,-7); g.moveTo(8,-7); g.lineTo(13,-6);
         g.lineStyle(); g.beginFill(0xffffff); g.drawEllipse(-4,-4,6,4); g.drawEllipse(8,-4,5,4); g.endFill();
         g.beginFill(0x172333); g.drawCircle(0,-2,1.3); g.drawCircle(11,-2,1.3); g.endFill();
         g.lineStyle(1,0x9e7357); g.moveTo(8,0); g.lineTo(12,4); g.lineTo(8,5);
         g.lineStyle(1.5,0x6c4036); g.moveTo(0,10); g.curveTo(5,12,11,9);
         raiInstallHead(side,sprite);
      }

      private function raiSyncHeads() : void
      {
         if(raiConfig == null || frameName != "game") return;
         raiSyncHead(raiRightSide,YourHead);
         raiSyncHead(raiLeftSide,Heads);
         raiSyncVisitorHead();
      }

      private function raiSyncHead(side:String, nativeHead:MovieClip) : void
      {
         var sprite:Sprite = raiHeadSprites[side] as Sprite;
         if(sprite == null || nativeHead == null) return;
         nativeHead.visible = false;
         sprite.x = nativeHead.x;
         sprite.y = nativeHead.y;
         // Native mirrored timeline placements may decompose into a 180° rotation.
         // Imported portraits are already upright: copy effect size, not that asset transform.
         sprite.scaleX = Math.abs(nativeHead.scaleX) * (side == raiRightSide ? -1 : 1);
         sprite.scaleY = Math.abs(nativeHead.scaleY);
         sprite.rotation = 0;
         sprite.visible = !raiDisposed;
         if(sprite.parent == this && nativeHead.parent == this)
         {
            // Original effect/body layers and the articulated boot must stay above the face.
            var spriteIndex:int = getChildIndex(sprite);
            var headIndex:int = getChildIndex(nativeHead);
            var target:int = Math.min(numChildren - 1,headIndex + (spriteIndex < headIndex ? 0 : 1));
            if(spriteIndex != target) setChildIndex(sprite,target);
         }
      }

      public function raiInput(side:String, mask:int) : void
      {
         if(raiDisposed || raiFinished || raiConfig == null || (side != "home" && side != "away")) return;
         if(!TwoPlayers && side != raiRightSide) return;
         var previous:int = int(raiMasks[side]);
         raiMasks[side] = mask;
         var left:Boolean = Boolean(mask & 1);
         var right:Boolean = Boolean(mask & 2);
         if(raiConfig.mirror === true)
         {
            var swap:Boolean = left;
            left = right;
            right = swap;
         }
         var heroSide:Boolean = side == raiRightSide;
         raiSetKey(heroSide ? 37 : 65,left);
         raiSetKey(heroSide ? 39 : 68,right);
         raiSetKey(heroSide ? 38 : 87,Boolean(mask & 4));
         raiSetKey(heroSide ? (TwoPlayers ? 80 : 32) : 32,Boolean(mask & 8));
         if((mask & 32) && !(previous & 32) && !pauseGame && !inGoal && int(raiItems[side]) > 0)
         {
            --raiItems[side];
            if(heroSide) PUHandler.bonusIsGo();
            else
            {
               makeOppBig();
               PUHandler.oppPUSizeTimer = 0;
            }
            raiEmit("event",{type:"item",side:side,id:"bigHead"});
         }
         raiExtrasInput(side,mask);
      }

      private function raiIsDown(code:int) : Boolean
      {
         // The bridge is the sole input source; focused Ruffle keyboard events cannot double/invert it.
         return raiConfig != null ? Boolean(raiKeyStates[code]) : key.isDown(code);
      }

      private function raiSetKey(code:int, down:Boolean) : void
      {
         if(Boolean(raiKeyStates[code]) == down) return;
         raiKeyStates[code] = down;
         stage.dispatchEvent(new KeyboardEvent(down ? KeyboardEvent.KEY_DOWN : KeyboardEvent.KEY_UP,true,false,0,code));
      }

      private function raiReleaseKeys() : void
      {
         for each(var code:int in [37,38,39,65,68,87,32,80,66]) raiSetKey(code,false);
         raiMasks.home = 0;
         raiMasks.away = 0;
      }

      public function raiPause(paused:Boolean) : void
      {
         if(raiConfig == null || raiFinished || raiDisposed || raiUserPaused == paused) return;
         raiUserPaused = paused;
         if(paused)
         {
            raiNativePaused = pauseGame;
            pauseGame = true;
            raiReleaseKeys();
         }
         else pauseGame = raiNativePaused;
         raiUpdate();
      }

      public function raiAudio(soundEnabled:Boolean, musicEnabled:Boolean) : void
      {
         muteSound = !soundEnabled;
         muteMusic = !musicEnabled;
         if(loopChannel != null && loopChannel2 != null) SetMusicVolume(musicEnabled ? 0.7 : 0);
      }

      private function raiGoals() : Object
      {
         return raiRightSide == "home" ? {homeGoals:scoreRight,awayGoals:scoreLeft} : {homeGoals:scoreLeft,awayGoals:scoreRight};
      }

      private function raiUpdate() : void
      {
         if(raiConfig == null || raiDisposed || !raiGameReady) return;
         raiMaintainGoalItems();
         raiHideHud();
         raiSyncHeads();
         var newGoal:Boolean = scoreRight > raiPreviousRight || scoreLeft > raiPreviousLeft;
         if(scoreRight > raiPreviousRight) raiGoalEvent(raiRightSide);
         if(scoreLeft > raiPreviousLeft) raiGoalEvent(raiLeftSide);
         raiPreviousRight = scoreRight;
         raiPreviousLeft = scoreLeft;
         if(raiPeriod == "golden" && !raiFinished && newGoal && !raiExtrasReviewActive())
         {
            raiFinish();
            return;
         }
         var snapshot:Object = raiGoals();
         snapshot.timeLeft = Math.max(0,timeLeft);
         snapshot.phase = raiFinished ? "finished" : (inGoal ? "goal" : (pauseGame && !raiUserPaused ? "countdown" : "playing"));
         snapshot.announcement = raiFinished ? "FINAL DEL PARTIDO" : (raiAnnouncementFrames > 0 ? raiAnnouncement : (snapshot.phase == "countdown" ? String(Math.max(1,Math.ceil((90 - Counter.currentFrame) / 30))) : ""));
         snapshot.homeEffect = raiEffect("home");
         snapshot.awayEffect = raiEffect("away");
         snapshot.paused = raiUserPaused;
         snapshot.period = raiPeriod == "extra" ? "PRÓRROGA" : raiPeriod == "golden" ? "GOL DE ORO" : "";
         snapshot.minute = raiPeriod == "regular" ? Math.min(90,Math.floor((raiDuration - Math.max(0,timeLeft)) / raiDuration * 90)) : raiPeriod == "extra" ? 90 + Math.min(30,Math.floor((raiExtraDuration - Math.max(0,timeLeft)) / raiExtraDuration * 30)) : 120;
         snapshot.homePower = 0;
         snapshot.awayPower = 0;
         raiExtrasSnapshot(snapshot);
         if(raiAnnouncementFrames > 0 && !raiUserPaused) --raiAnnouncementFrames;
         raiEmit("update",snapshot);
      }

      private function raiMaintainGoalItems() : void
      {
         if(frameName != "game" || raiFinished || hero == null || opp == null) return;
         // A native goal-size pickup overrides the purchased baseline for its original 600 frames.
         // PUHandler resets both goals when either goal timer expires; do not fight that timeline.
         if(PUHandler.heroPUBombsTimer < 600 || PUHandler.oppPUBombsTimer < 600) return;
         raiApplyPurchasedGoalBaseline();
      }

      private function raiApplyPurchasedGoalBaseline() : void
      {
         var rightItems:Object = raiConfig[raiRightSide].items;
         var leftItems:Object = raiConfig[raiLeftSide].items;
         // Apply only the original small-goal geometry, without starting/resetting a pickup timer.
         if(rightItems && rightItems.smallGoal && goalmc2.currentFrame != 3)
         {
            top2Hit.y = 370;
            goalmc2.gotoAndStop(3);
            goal2Hit.y = 400;
            goal2Hit.height = 60;
            rightGoalPost.SetXForm(new b2Vec2(760,385),0);
         }
         if(leftItems && leftItems.smallGoal && goalmc1.currentFrame != 3)
         {
            top1Hit.y = 370;
            goalmc1.gotoAndStop(3);
            goal1Hit.y = 400;
            goal1Hit.height = 60;
            leftGoalPost.SetXForm(new b2Vec2(40,385),0);
         }
      }

      private function raiWriteGoalLabel(value:String) : void
      {
         if(goalWords == null) return;
         var field:TextField = goalWords.goalText as TextField;
         if(field == null) return;
         // The original embedded Caps font omits Spanish accents and ñ.
         // A device font renders the full name while retaining the native layout and filters.
         var format:TextFormat = field.getTextFormat();
         format.font = "_sans";
         format.align = TextFormatAlign.CENTER;
         field.embedFonts = false;
         field.defaultTextFormat = format;
         field.text = value;
         field.setTextFormat(format);
      }

      private function raiGoalEvent(side:String) : void
      {
         if(side == raiRightSide) raiLeftSaveTimer = 1000;
         else ach4_saveTimer = 1000;
         raiAnnouncement = "¡Goooooool!";
         raiAnnouncementFrames = 45;
         var touchSide:String = ballSender == "hero" ? raiRightSide : raiLeftSide;
         raiEmit("event",{type:"goal",side:side,method:touchSide == side ? raiLastTouchMethod : "own",period:raiPeriod});
      }

      private function raiContact(first:b2Body, second:b2Body) : void
      {
         if(raiConfig == null || (first != ball && second != ball)) return;
         var other:b2Body = first == ball ? second : first;
         if((other == opp || other == oppracket) && opp.GetPosition().x < 200 && ball.GetLinearVelocity().x < -200) raiLeftSaveTimer = 0;
         if(other == hero || other == opp) raiLastTouchMethod = "header";
         else if(other == racket || other == oppracket) raiLastTouchMethod = "kick";
         else if(other == leftGoalPost || other == rightGoalPost) raiEmit("event",{type:"post"});
         raiExtrasContact(first,second);
      }

      private function raiCheckClearances() : void
      {
         if(raiConfig == null || pauseGame || inGoal) return;
         // Mirror the original 100-frame save detector for the left participant.
         ++raiLeftSaveTimer;
         if(raiLeftSaveTimer == 100) raiEmit("event",{type:"clearance",side:raiLeftSide});
         // Native Award(4) covers the right human only in CPU mode.
         if(TwoPlayers && ach4_saveTimer == 100) raiEmit("event",{type:"clearance",side:raiRightSide});
      }

      private function raiEffect(side:String) : String
      {
         var heroSide:Boolean = side == raiRightSide;
         var labels:Array = [];
         if(heroSide ? heroPUFreeze : oppPUFreeze) labels.push("CONGELADO");
         if(heroSide ? heroBombed : oppBombed) labels.push("ATURDIDO");
         if(heroSide ? heroLegBroken : oppLegBroken) labels.push("BOTA ROTA");
         var speed:int = heroSide ? heroPUSpeed : oppPUSpeed;
         var jump:int = heroSide ? heroPUJump : oppPUJump;
         if(speed > 1) labels.push("VELOCIDAD");
         else if(speed < 1) labels.push("LENTO");
         if(jump > 1) labels.push("SUPER SALTO");
         else if(jump < 1) labels.push("SALTO BAJO");
         var head:MovieClip = heroSide ? YourHead : Heads;
         if(head != null && Math.abs(head.scaleX) > 1.1) labels.push("CABEZÓN");
         else if(head != null && Math.abs(head.scaleX) < 0.9) labels.push("PEQUEÑO");
         var goal:MovieClip = heroSide ? goalmc2 : goalmc1;
         if(goal != null && goal.currentFrame == 3) labels.push("PORTERÍA PEQUEÑA");
         else if(goal != null && goal.currentFrame == 2) labels.push("PORTERÍA GRANDE");
         return labels.join(" · ");
      }

      private function raiEndPeriod() : void
      {
         if(raiFinished || raiDisposed) return;
         var result:Object = raiGoals();
         var ko:Object = raiConfig.knockout;
         var tied:Boolean = ko != null && result.homeGoals - result.awayGoals + Number(ko.aggregateLead || 0) == 0;
         if(tied && (raiPeriod == "regular" || (raiPeriod == "extra" && !ko.tieBreakSide)))
         {
            raiPeriod = raiPeriod == "regular" ? "extra" : "golden";
            timeLeft = raiPeriod == "extra" ? raiExtraDuration : 600;
            timeLeftBitch = 0;
            raiAnnouncement = raiPeriod == "extra" ? "¡PRÓRROGA!" : "¡GOL DE ORO!";
            raiAnnouncementFrames = 60;
            inGoal = false;
            resetPUVars();
            clearGameAssets();
            initLevel();
            raiUpdate();
            return;
         }
         raiFinish();
      }

      private function raiFinish() : void
      {
         if(raiFinished || raiDisposed) return;
         raiFinished = true;
         ++raiRoundGeneration;
         pauseGame = true;
         raiReleaseKeys();
         raiUpdate();
         raiEmit("finish",raiGoals());
      }

      private function raiPickup(sender:String, pickup:Object) : void
      {
         if(raiConfig == null) return;
         var name:String = getQualifiedClassName(pickup);
         var effect:String = "speed";
         if(name.indexOf("Speed_Bad") >= 0) effect = "slow";
         else if(name.indexOf("Jump_Good") >= 0) effect = "jump";
         else if(name.indexOf("Jump_Bad") >= 0) effect = "lowjump";
         else if(name.indexOf("Ice_Good") >= 0) effect = "freeze";
         else if(name.indexOf("Ice_Bad") >= 0) effect = "iceself";
         else if(name.indexOf("Size_Good") >= 0) effect = "grow";
         else if(name.indexOf("Size_Bad") >= 0) effect = "shrink";
         else if(name.indexOf("Break_Good") >= 0) effect = "legbreak";
         else if(name.indexOf("Break_Bad") >= 0) effect = "broken";
         else if(name.indexOf("Bombs_Good") >= 0) effect = "biggoal";
         else if(name.indexOf("Bombs_Bad") >= 0) effect = "smallgoal";
         else if(name.indexOf("Streaker") >= 0) effect = "streaker";
         else if(name.indexOf("Bouncyball") >= 0) effect = "bounce";
         else if(name.indexOf("Bigball") >= 0) effect = "bigball";
         else if(name.indexOf("Smallball") >= 0) effect = "smallball";
         else if(name.indexOf("Deadball") >= 0) effect = "deadball";
         else if(name.indexOf("Fireground") >= 0) effect = "bomb";
         raiEmit("event",{type:"pickup",side:sender == "hero" ? raiRightSide : raiLeftSide,id:effect});
      }

      public function raiDispose() : void
      {
         if(raiDisposed) return;
         pauseGame = true;
         raiReleaseKeys();
         raiExtrasDispose();
         raiDisposed = true;
         if(raiVisitorHead != null) raiVisitorHead.visible = false;
         removeEventListener(Event.ENTER_FRAME,onFrame);
         for each(var loader:Loader in raiHeadLoaders)
         {
            try { loader.close(); } catch(error:Error) {}
         }
         if(loopChannel != null) loopChannel.stop();
         if(loopChannel2 != null) loopChannel2.stop();
      }
