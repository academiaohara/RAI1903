      // RAI additions around the original match. Ordinary Box2D steps and the 18 native objects are unchanged.
      private var raiExtrasLayer:Sprite;
      private var raiExtraPickup:Sprite;
      private var raiExtraPickupId:String = "";
      private var raiExtraPickupAge:int = 0;
      private var raiExtraClock:int = 0;
      private var raiExtraPower:Object = {home:0,away:0};
      private var raiExtraPowerHeld:Object = {home:false,away:false};
      private var raiExtraTouchAt:Object = {home:-99,away:-99};
      private var raiExtraFoulAt:Object = {home:-999,away:-999};
      private var raiExtraVarFrames:int = 0;
      private var raiExtraReview:Object;
      private var raiExtraReviewPanel:Sprite;
      private var raiExtraReviewTitle:TextField;
      private var raiExtraReviewText:TextField;
      private var raiExtraGravityFrames:int = 0;
      private var raiExtraGhostFrames:int = 0;
      private var raiExtraGhostWorld:b2World;
      private var raiExtraGhostBall:b2Body;
      private var raiExtraGhostFilters:Array = [];
      private var raiExtraShot:Object;
      private var raiExtraStun:Object = {home:0,away:0};

      private function raiExtrasStart() : void
      {
         if(raiConfig == null || raiConfig.rules != "extended") return;
         raiExtrasLayer = new Sprite();
         raiExtrasLayer.mouseEnabled = false;
         raiExtrasLayer.mouseChildren = false;
         addChild(raiExtrasLayer);
      }

      /** Called before the native frame. Only an active VAR review suspends that frame. */
      private function raiExtrasFrame() : Boolean
      {
         if(raiConfig == null || raiConfig.rules != "extended" || raiDisposed || frameName != "game") return false;
         if(raiExtrasLayer != null && raiExtrasLayer.parent == this) setChildIndex(raiExtrasLayer,numChildren - 1);
         if(raiExtraReview != null)
         {
            pauseGame = true;
            raiExtrasReviewFrame();
            return true;
         }
         if(pauseGame || inGoal || ball == null || hero == null || opp == null) return false;
         ++raiExtraClock;
         if(raiExtraVarFrames > 0) --raiExtraVarFrames;
         raiExtrasDetectFouls();
         if(raiConfig.rules == "extended")
         {
            raiExtraPower.home = Math.min(1,Number(raiExtraPower.home) + 0.022 / 30);
            raiExtraPower.away = Math.min(1,Number(raiExtraPower.away) + 0.022 / 30);
            if(Boolean(int(raiMasks[raiRightSide]) & 16)) raiExtrasTrySuper(raiRightSide);
            if(TwoPlayers && Boolean(int(raiMasks[raiLeftSide]) & 16)) raiExtrasTrySuper(raiLeftSide);
            if(!TwoPlayers && Number(raiExtraPower[raiLeftSide]) >= 1 && Math.random() < 0.04) raiExtrasTrySuper(raiLeftSide);
         }
         if(raiExtraGravityFrames > 0 && --raiExtraGravityFrames == 0) m_world.SetGravity(new b2Vec2(0,300));
         if(raiExtraGhostFrames > 0 && --raiExtraGhostFrames == 0) raiExtrasGhostEnd();
         var view:DisplayObject = ball.GetUserData() as DisplayObject;
         if(view != null) view.alpha = raiExtraGhostFrames > 0 ? 0.42 : 1;
         if(raiExtraShot != null)
         {
            if(--raiExtraShot.frames <= 0) raiExtraShot = null;
            else
            {
               var velocity:b2Vec2 = ball.GetLinearVelocity();
               var compensation:Number = raiExtraShot.style == "power" ? -9.375 : raiExtraShot.style == "balanced" ? -6.5625 : 4.21875;
               ball.SetLinearVelocity(new b2Vec2(velocity.x,velocity.y + compensation));
            }
         }
         for each(var side:String in ["home","away"])
         {
            if(int(raiExtraStun[side]) > 0)
            {
               --raiExtraStun[side];
               if(side == raiRightSide) heroBombed = true;
               else oppBombed = true;
               if(int(raiExtraStun[side]) == 0)
               {
                  if(side == raiRightSide) heroBombed = false;
                  else oppBombed = false;
               }
            }
         }
         raiExtrasPickupFrame();
         raiExtrasDrawShot();
         return false;
      }

      /** Classic always passes through to the original 18 objects; extended adds four slots. */
      private function raiExtrasSpawnPickup() : Boolean
      {
         if(raiConfig == null || raiConfig.rules != "extended" || raiExtrasLayer == null) return false;
         var count:int = 22;
         var choice:int = int(Math.random() * count);
         if(choice < 18) return false;
         raiExtrasRemovePickup();
         raiExtraPickupId = ["var","gravity","charge","ghost"][choice - 18];
         raiExtraPickupAge = 0;
         raiExtraPickup = new Sprite();
         raiExtraPickup.x = 200 + Math.random() * 400;
         raiExtraPickup.y = 180 + Math.random() * 110;
         var color:uint = raiExtraPickupId == "charge" ? 0x43d779 : 0xffd34e;
         raiExtraPickup.graphics.lineStyle(3,0x152539);
         raiExtraPickup.graphics.beginFill(color);
         raiExtraPickup.graphics.drawCircle(0,0,22);
         raiExtraPickup.graphics.endFill();
         var label:String = raiExtraPickupId == "var" ? "VAR" : raiExtraPickupId == "gravity" ? "LUNA" : raiExtraPickupId == "charge" ? "SUPER" : "BOO";
         raiExtrasText(raiExtraPickup,label,70,11,-10,0x10202d);
         raiExtrasLayer.addChild(raiExtraPickup);
         return true;
      }

      private function raiExtrasPickupFrame() : void
      {
         if(raiExtraPickup == null) return;
         ++raiExtraPickupAge;
         raiExtraPickup.alpha = 0.8 + Math.sin(raiExtraPickupAge * 0.15) * 0.2;
         var position:b2Vec2 = ball.GetPosition();
         var dx:Number = position.x - raiExtraPickup.x;
         var dy:Number = position.y - raiExtraPickup.y;
         var view:DisplayObject = ball.GetUserData() as DisplayObject;
         var radius:Number = view == null ? 10 : view.width / 2;
         if(dx * dx + dy * dy < (radius + 22) * (radius + 22))
         {
            var side:String = ballSender == "hero" ? raiRightSide : raiLeftSide;
            var id:String = raiExtraPickupId;
            if(id == "var") raiExtraVarFrames = 750;
            else if(id == "charge") raiExtraPower[side] = 1;
            else if(id == "gravity") { raiExtraGravityFrames = 240; m_world.SetGravity(new b2Vec2(0,100)); }
            else if(id == "ghost") { raiExtrasGhostStart(); raiExtraGhostFrames = 240; }
            raiAnnouncement = id == "var" ? "¡VAR ACTIVADO!" : id == "gravity" ? "¡GRAVEDAD LUNAR!" : id == "charge" ? "¡SUPERCARGA!" : "¡BALÓN FANTASMA!";
            raiAnnouncementFrames = 50;
            raiEmit("event",{type:"pickup",side:side,id:id});
            Utils.playSound("coinSound");
            raiExtrasRemovePickup();
         }
         else if(raiExtraPickupAge > 330) raiExtrasRemovePickup();
      }

      private function raiExtrasInput(side:String, mask:int) : void
      {
         if(raiConfig == null || raiConfig.rules != "extended") return;
         var down:Boolean = Boolean(mask & 16);
         if(down && !Boolean(raiExtraPowerHeld[side]) && !raiUserPaused && !pauseGame && !inGoal) raiExtrasTrySuper(side);
         raiExtraPowerHeld[side] = down;
      }

      private function raiExtrasTrySuper(side:String) : void
      {
         if(raiConfig.rules != "extended" || Number(raiExtraPower[side]) < 1 || ball == null || raiExtraReview != null) return;
         var body:b2Body = side == raiRightSide ? hero : opp;
         if(body == null || (side == raiRightSide ? heroBombed : oppBombed)) return;
         var p:b2Vec2 = body.GetPosition();
         var b:b2Vec2 = ball.GetPosition();
         var dx:Number = b.x - p.x;
         var dy:Number = b.y - p.y;
         var direction:Number = side == raiRightSide ? -1 : 1;
         if(dx * dx + dy * dy > 85 * 85 || dx * direction < -36) return;
         var style:String = String(raiConfig[side].style || "balanced");
         raiExtraPower[side] = 0;
         if(style == "power") ball.SetLinearVelocity(new b2Vec2(direction * 840,b.y < p.y - 16 ? 48 : -56));
         else if(style == "agile") ball.SetLinearVelocity(new b2Vec2(direction * 608,-608));
         else ball.SetLinearVelocity(new b2Vec2(direction * 768,-96));
         ballSender = side == raiRightSide ? "hero" : "opp";
         raiLastTouchMethod = "super";
         raiExtraShot = {side:side,style:style,frames:style == "agile" ? 39 : 27,hit:false};
         raiAnnouncement = style == "power" ? "¡CAÑONAZO!" : style == "agile" ? "¡VASELINA ELÉCTRICA!" : "¡BOLA DE FUEGO!";
         raiAnnouncementFrames = 40;
         Utils.playSound("kickSound");
      }

      private function raiExtrasContact(first:b2Body, second:b2Body) : void
      {
         if(raiConfig == null || raiConfig.rules != "extended" || (first != ball && second != ball)) return;
         var other:b2Body = first == ball ? second : first;
         var side:String = other == hero || other == racket ? raiRightSide : other == opp || other == oppracket ? raiLeftSide : "";
         if(side == "") return;
         if(raiExtraShot != null && side != raiExtraShot.side)
         {
            raiLastTouchMethod = "super";
            if(!raiExtraShot.hit)
            {
               raiExtraShot.hit = true;
               raiExtraStun[side] = 27;
               raiEmit("event",{type:"ko",side:raiExtraShot.side});
            }
            return;
         }
         if(raiExtraShot != null && side == raiExtraShot.side) raiLastTouchMethod = "super";
         if(raiExtraClock - int(raiExtraTouchAt[side]) >= 6)
         {
            raiExtraPower[side] = Math.min(1,Number(raiExtraPower[side]) + (other == racket || other == oppracket ? 0.09 : 0.06));
            raiExtraTouchAt[side] = raiExtraClock;
         }
      }

      private function raiExtrasDetectFouls() : void
      {
         var hp:b2Vec2 = hero.GetPosition();
         var op:b2Vec2 = opp.GetPosition();
         var hv:b2Vec2 = hero.GetLinearVelocity();
         var ov:b2Vec2 = opp.GetLinearVelocity();
         var dx:Number = op.x - hp.x;
         var dy:Number = op.y - hp.y;
         // Catch the incoming collision before Box2D resolves and reduces its velocity.
         var nextDx:Number = dx + (ov.x - hv.x) / 32;
         var nextDy:Number = dy + (ov.y - hv.y) / 32;
         if(dx * dx + dy * dy > 48 * 48 && nextDx * nextDx + nextDy * nextDy > 44 * 44) return;
         var direction:Number = dx >= 0 ? 1 : -1;
         if((hv.x - ov.x) * direction > 210) raiExtraFoulAt[Math.abs(hv.x) >= Math.abs(ov.x) ? raiRightSide : raiLeftSide] = raiExtraClock;
         if(hv.y > 176 && hp.y < op.y - 20) raiExtraFoulAt[raiRightSide] = raiExtraClock;
         if(ov.y > 176 && op.y < hp.y - 20) raiExtraFoulAt[raiLeftSide] = raiExtraClock;
      }

      private function raiExtrasBeforeGoal(side:String) : Boolean
      {
         if(raiConfig == null || raiConfig.rules != "extended") return true;
         if(raiExtraReview != null) return false;
         if(raiExtraVarFrames <= 0) return true;
         raiExtraVarFrames = 0;
         raiExtraReview = {side:side,valid:raiExtraClock - int(raiExtraFoulAt[side]) > 75,frames:0,decision:false};
         pauseGame = true;
         inGoal = true;
         raiExtraShot = null;
         ball.SetLinearVelocity(new b2Vec2(0,0));
         raiExtraReviewPanel = new Sprite();
         raiExtraReviewPanel.x = 400;
         raiExtraReviewPanel.y = 195;
         raiExtraReviewPanel.graphics.lineStyle(1,0x292929);
         raiExtraReviewPanel.graphics.beginFill(0x191919);
         raiExtraReviewPanel.graphics.drawRect(-175,-80,350,180);
         raiExtraReviewPanel.graphics.endFill();
         raiExtraReviewPanel.graphics.lineStyle(1.5,0xffffff);
         raiExtraReviewPanel.graphics.drawRect(-24,-49,48,24);
         var badge:TextField = raiExtrasText(raiExtraReviewPanel,"VAR",48,13,-50,0xffffff);
         badge.height = 24;
         raiExtraReviewTitle = raiExtrasText(raiExtraReviewPanel,"REVISIÓN",330,12,-12,0xffffff);
         raiExtraReviewTitle.height = 22;
         raiExtraReviewText = raiExtrasText(raiExtraReviewPanel,"COMPROBANDO EL GOL",330,25,10,0xffd32b);
         raiExtraReviewText.height = 48;
         raiExtrasLayer.addChild(raiExtraReviewPanel);
         raiAnnouncement = "REVISIÓN VAR";
         raiAnnouncementFrames = 150;
         Utils.playSound("whistleSound");
         return false;
      }

      private function raiExtrasReviewActive() : Boolean { return raiConfig != null && raiConfig.rules == "extended" && raiExtraReview != null; }

      private function raiExtrasReviewFrame() : void
      {
         ++raiExtraReview.frames;
         if(raiExtraReview.frames >= 78 && !raiExtraReview.decision)
         {
            raiExtraReview.decision = true;
            raiEmit("event",{type:"var",side:raiExtraReview.side,valid:raiExtraReview.valid});
            raiExtraReviewTitle.text = "DECISIÓN";
            raiExtraReviewText.text = raiExtraReview.valid ? "GOL VÁLIDO" : "GOL ANULADO";
            raiAnnouncement = raiExtraReview.valid ? "¡GOL VÁLIDO!" : "GOL ANULADO";
            Utils.playSound("whistleSound");
         }
         if(raiExtraReview.frames < 126) return;
         var review:Object = raiExtraReview;
         raiExtraReview = null;
         if(raiExtraReviewPanel != null && raiExtraReviewPanel.parent != null) raiExtraReviewPanel.parent.removeChild(raiExtraReviewPanel);
         raiExtraReviewPanel = null;
         raiExtraReviewTitle = null;
         raiExtraReviewText = null;
         inGoal = false;
         if(review.valid)
         {
            if(review.side == raiRightSide) { ++scoreRight; lastWonPoint = "hero"; }
            else { ++scoreLeft; lastWonPoint = "opp"; }
            Utils.playSound("cheerSound");
            pointComp(review.side == raiRightSide ? faceNum : nextOpponent);
            pauseGame = false;
         }
         else
         {
            resetPUVars();
            clearGameAssets();
            initLevel();
         }
      }

      private function raiExtrasSnapshot(snapshot:Object) : void
      {
         if(raiConfig == null || raiConfig.rules != "extended") return;
         snapshot.homePower = Number(raiExtraPower.home);
         snapshot.awayPower = Number(raiExtraPower.away);
         if(raiExtraReview != null) { snapshot.phase = "var"; snapshot.announcement = raiExtraReview.decision ? (raiExtraReview.valid ? "¡GOL VÁLIDO!" : "GOL ANULADO") : "REVISANDO VAR…"; }
         var labels:Array = [];
         if(raiExtraVarFrames > 0) labels.push("VAR " + Math.ceil(raiExtraVarFrames / 30) + "s");
         if(raiExtraGravityFrames > 0) labels.push("GRAVEDAD LUNAR");
         if(raiExtraGhostFrames > 0) labels.push("BALÓN FANTASMA");
         if(labels.length > 0)
         {
            var label:String = labels.join(" · ");
            snapshot.homeEffect = snapshot.homeEffect ? snapshot.homeEffect + " · " + label : label;
            snapshot.awayEffect = snapshot.awayEffect ? snapshot.awayEffect + " · " + label : label;
         }
      }

      private function raiExtrasGhostStart() : void
      {
         raiExtrasGhostEnd();
         raiExtraGhostWorld = m_world;
         var current:b2Body = m_world.GetBodyList();
         while(current != null)
         {
            var p:b2Vec2 = current.GetPosition();
            if(current.GetMass() == 0 && p.x > 100 && p.x < 700 && p.y >= 0 && p.y < 330)
            {
               var shape:b2Shape = current.GetShapeList();
               while(shape != null)
               {
                  var filter:b2FilterData = shape.GetFilterData();
                  raiExtraGhostFilters.push({shape:shape,filter:filter});
                  var changed:b2FilterData = filter.Copy();
                  changed.categoryBits = 2;
                  shape.SetFilterData(changed);
                  m_world.Refilter(shape);
                  shape = shape.GetNext();
               }
            }
            current = current.GetNext();
         }
         raiExtrasGhostBall();
      }

      /** Native XL/XS objects rebuild the ball. Reapply only its temporary ghost mask. */
      private function raiExtrasPhysicsReady() : void
      {
         if(raiConfig == null || raiConfig.rules != "extended") return;
         if(raiExtraGhostFrames > 0) raiExtrasGhostBall();
      }

      private function raiExtrasGhostBall() : void
      {
         if(ball == null || ball == raiExtraGhostBall) return;
         raiExtraGhostBall = ball;
         var shape:b2Shape = ball.GetShapeList();
         while(shape != null)
         {
            var filter:b2FilterData = shape.GetFilterData();
            raiExtraGhostFilters.push({shape:shape,filter:filter});
            var changed:b2FilterData = filter.Copy();
            changed.maskBits = changed.maskBits & ~2;
            shape.SetFilterData(changed);
            m_world.Refilter(shape);
            shape = shape.GetNext();
         }
      }

      private function raiExtrasGhostEnd() : void
      {
         if(raiExtraGhostWorld == m_world)
         {
            for each(var entry:Object in raiExtraGhostFilters)
            {
               var shape:b2Shape = entry.shape as b2Shape;
               if(shape != null && raiExtrasBodyExists(shape.GetBody())) { shape.SetFilterData(entry.filter as b2FilterData); m_world.Refilter(shape); }
            }
         }
         raiExtraGhostFilters = [];
         raiExtraGhostWorld = null;
         raiExtraGhostBall = null;
         raiExtraGhostFrames = 0;
      }

      private function raiExtrasBodyExists(body:b2Body) : Boolean
      {
         var current:b2Body = m_world.GetBodyList();
         while(current != null)
         {
            if(current == body) return true;
            current = current.GetNext();
         }
         return false;
      }

      private function raiExtrasDrawShot() : void
      {
         if(raiExtrasLayer == null) return;
         raiExtrasLayer.graphics.clear();
         if(raiExtraShot == null || ball == null) return;
         var p:b2Vec2 = ball.GetPosition();
         var color:uint = raiExtraShot.style == "agile" ? 0x7fd8ff : raiExtraShot.style == "power" ? 0xffa544 : 0xff593c;
         raiExtrasLayer.graphics.lineStyle(4,color,0.8);
         raiExtrasLayer.graphics.drawCircle(p.x,p.y,18 + Math.sin(raiExtraClock) * 2);
      }

      private function raiExtrasRemovePickup() : void
      {
         if(raiExtraPickup != null && raiExtraPickup.parent != null) raiExtraPickup.parent.removeChild(raiExtraPickup);
         raiExtraPickup = null;
      }

      private function raiExtrasText(parent:Sprite, value:String, width:Number, size:int, y:Number, color:uint) : TextField
      {
         var text:TextField = new TextField();
         var format:TextFormat = new TextFormat("_sans",size,color,true);
         format.align = "center";
         text.defaultTextFormat = format;
         text.embedFonts = false;
         text.width = width;
         text.height = size * 3.2;
         text.y = y;
         text.selectable = false;
         text.mouseEnabled = false;
         text.multiline = true;
         text.text = value;
         text.x = raiConfig.mirror === true ? width / 2 : -width / 2;
         if(raiConfig.mirror === true) text.scaleX = -1;
         parent.addChild(text);
         return text;
      }

      private function raiExtrasResetRound() : void
      {
         if(raiConfig == null || raiConfig.rules != "extended") return;
         raiExtrasRemovePickup();
         raiExtrasGhostEnd();
         raiExtraGravityFrames = 0;
         raiExtraShot = null;
         raiExtraStun.home = 0;
         raiExtraStun.away = 0;
         if(m_world != null) m_world.SetGravity(new b2Vec2(0,300));
         if(raiExtrasLayer != null) raiExtrasLayer.graphics.clear();
      }

      private function raiExtrasDispose() : void
      {
         raiExtrasRemovePickup();
         raiExtrasGhostEnd();
         if(raiExtraReviewPanel != null && raiExtraReviewPanel.parent != null) raiExtraReviewPanel.parent.removeChild(raiExtraReviewPanel);
         raiExtraReview = null;
         raiExtraReviewPanel = null;
         raiExtraReviewTitle = null;
         raiExtraReviewText = null;
         if(raiExtrasLayer != null && raiExtrasLayer.parent != null) raiExtrasLayer.parent.removeChild(raiExtrasLayer);
         raiExtrasLayer = null;
      }
