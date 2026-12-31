"""Inject the RAI one-match bridge into JPEXS' export of the supplied original SWF.

This does not alter the native Box2D engine, geometry, pickup or animation code.
Usage: python patch-main.py <exported-MainTimeline.as> <patched-MainTimeline.as>
"""
from pathlib import Path
import re
import sys


def method_span(source: str, name: str) -> tuple[int, int]:
    match = re.search(r"\bfunction\s+" + re.escape(name) + r"\s*\([^)]*\)\s*:\s*[^\{]+\{", source)
    if not match:
        raise ValueError(f"Expected original method {name} was not found")
    opening = source.index("{", match.start())
    depth = 1
    quote = ""
    escaped = False
    i = opening + 1
    while i < len(source):
        char = source[i]
        if quote:
            if escaped:
                escaped = False
            elif char == "\\":
                escaped = True
            elif char == quote:
                quote = ""
        elif char in "\"'":
            quote = char
        elif source.startswith("//", i):
            i = source.find("\n", i)
            if i < 0:
                break
            continue
        elif source.startswith("/*", i):
            i = source.index("*/", i) + 2
            continue
        elif char == "{":
            depth += 1
        elif char == "}":
            depth -= 1
            if depth == 0:
                return opening + 1, i
        i += 1
    raise ValueError(f"Unbalanced source in method {name}")


def transform(source: str) -> str:
    def edit(name, fn):
        nonlocal source
        start, end = method_span(source, name)
        source = source[:start] + fn(source[start:end]) + source[end:]

    def begin(name, code):
        edit(name, lambda body: "\n" + code + body)

    def end(name, code):
        edit(name, lambda body: body.rstrip() + "\n" + code + "\n      ")

    # Ruffle may start frame 1 before it has decoded frames 3 and 23. An early
    # goto can replay frame 1 in a tight loop or strand the next transition.
    startup = """
         stop();
         if(framesLoaded >= totalFrames) gotoAndStop(3);
         else loaderInfo.addEventListener(Event.COMPLETE,onFrame);"""
    edit("frame1", lambda body: re.sub(r"\s*MochiAd\.showPreGameAd\(\{.*?\}\);", startup, body, flags=re.S))
    end("frame3", '         frameName = "bridge";\n         raiBoot();')
    edit("frame23", lambda body: '\n         try\n         {' + body.rstrip() + '\n         raiGameFrameReady();\n         }\n         catch(raiFrameError:Error)\n         {\n            raiEmit("error",{message:"No se pudo iniciar el campo original (fotograma " + currentFrame + "): " + raiFrameError.message});\n         }\n      ')
    edit("startLevel", lambda body: body.replace('gotoAndStop("game");', 'if(raiConfig != null) gotoAndStop(23);\n         else gotoAndStop("game");'))
    end("initLevel", "         raiApplyRound();")
    begin("initLevel", "         if(raiConfig != null) { ++raiRoundGeneration; raiPropsPending = true; }\n")
    edit("initLevel", lambda body: body.replace("blueprints.addEventListener(Event.RENDER,onRender);", "if(raiConfig == null) blueprints.addEventListener(Event.RENDER,onRender);"))
    begin("pointComp", "         var raiPointGeneration:int = raiRoundGeneration;\n")
    edit("pointComp", lambda body: body.replace('goalWords.goalText.text = String("Goal to " + pointName + " !");', 'raiWriteGoalLabel("¡Goooooool!");'))
    edit("pointComp", lambda body: body.replace("               inGoal = false;", "               if(raiConfig != null && (raiFinished || raiPointGeneration != raiRoundGeneration)) return;\n               inGoal = false;"))
    begin("onFrame", """         if(raiDisposed || raiFinished) return;
         if(currentFrame == 1)
         {
            loaderInfo.removeEventListener(Event.COMPLETE,onFrame);
            gotoAndStop(3);
            return;
         }
         if(raiPendingStart) { raiBeginPendingMatch(); return; }
         if(raiConfig != null && !raiGameReady) return;
         if(raiConfig != null) raiFlushPendingProps();
         if(raiUserPaused) { pauseGame = true; return; }
""")
    end("onFrame", "         if(raiConfig != null) raiUpdate();")
    edit("onFrame", lambda body: body.replace("onFrame_game();", "if(raiConfig != null && raiExtrasFrame()) { raiUpdate(); return; }\n            onFrame_game();"))
    edit("onFrame_game", lambda body: body.replace("m_world.Step(m_timeStep,m_iterations,m_iterations);", "if(raiConfig != null) raiExtrasPhysicsReady();\n            m_world.Step(m_timeStep,m_iterations,m_iterations);", 1))
    begin("checkWinTime", "         if(raiConfig != null) { if(!raiExtrasReviewActive()) raiEndPeriod(); return; }\n")
    begin("checkWin", "         if(raiConfig != null) return false;\n")
    begin("saveGame", "         if(raiConfig != null) return;\n")
    begin("submitScore", "         if(raiConfig != null) return;\n")
    begin("spawnPU", '         if(raiConfig != null && (raiPeriod == "golden" || raiCardsSpawnPickup() || raiExtrasSpawnPickup())) return;\n')
    edit("checkWinPoint", lambda body: body.replace("++scoreRight;", "if(raiConfig != null && !raiExtrasBeforeGoal(raiRightSide)) return;\n               ++scoreRight;").replace("++scoreLeft;", "if(raiConfig != null && !raiExtrasBeforeGoal(raiLeftSide)) return;\n               ++scoreLeft;"))
    end("CollisionHappened", "         raiContact(param2,param3);")
    # The external season owns achievements and saves. Hide native awards without touching contacts.
    source = re.sub(r"achAward\.Award\(([^;]*)\);", r"if(raiConfig == null) achAward.Award(\1);", source)
    source = source.replace('if(raiConfig == null) achAward.Award(4);', 'if(raiConfig != null) raiEmit("event",{type:"clearance",side:raiRightSide}); else achAward.Award(4);')
    end("onFrame_game", "         raiCheckClearances();")
    source = source.replace("PUHandler.gotOne(ballSender,_loc1_);", "PUHandler.gotOne(ballSender,_loc1_);\n               raiPickup(ballSender,_loc1_);")
    # Native golden goal keeps the original ball physics while the clock stops.
    source = source.replace("++timeLeftBitch;", 'if(raiConfig == null || raiPeriod != "golden") ++timeLeftBitch;')
    # Native frame23 selects an arena's original team index. Supply the two chosen names independently.
    source = source.replace("scores.teamLeft_txt.text = teamLeftName;", 'if(raiConfig != null) teamLeftName = String(raiConfig[raiLeftSide].shortName || raiConfig[raiLeftSide].clubName);\n         scores.teamLeft_txt.text = teamLeftName;')
    source = source.replace("scores.teamRight_txt.text = teamRightName;", 'if(raiConfig != null) teamRightName = String(raiConfig[raiRightSide].shortName || raiConfig[raiRightSide].clubName);\n         scores.teamRight_txt.text = teamRightName;')
    # Legacy hard-coded player indexes are only fallbacks, while the physical field index stays original.
    source = source.replace("Heads.gotoAndStop(levelNum);", "Heads.gotoAndStop(raiConfig != null ? 2 : levelNum);")
    # Apply the same native upgrade formulas to the second local participant.
    source = source.replace("oppxspeed -= 50 + oppPUSpeed * 30;", 'oppxspeed -= 50 + raiLeftLevel("backtrack") * 30 + oppPUSpeed * 30;')
    source = source.replace("oppxspeed += 50 + oppPUSpeed * 30;", 'oppxspeed += 50 + raiLeftLevel("speed") * 30 + oppPUSpeed * 30;')
    source = source.replace("-150 + oppPUJump * -50", '-150 + raiLeftLevel("jump") * -30 + oppPUJump * -50')
    source = source.replace("oppJoint.SetMotorSpeed(-12 *", 'oppJoint.SetMotorSpeed((-12 - raiLeftLevel("power") * 2) *')
    source = source.replace("heroJoint.SetMotorSpeed(-12 *", "heroJoint.SetMotorSpeed((-12 - _loc4_ * 2) *")
    source = source.replace("key.isDown(", "raiIsDown(")
    fragment = Path(__file__).with_name("bridge.as.inc").read_text(encoding="utf-8")
    extras = Path(__file__).with_name("extras.as.inc")
    if extras.exists():
        fragment += "\n" + extras.read_text(encoding="utf-8")
    else:
        fragment += """
      private function raiExtrasStart() : void {}
      private function raiExtrasFrame() : Boolean { return false; }
      private function raiExtrasSpawnPickup() : Boolean { return false; }
      private function raiExtrasBeforeGoal(side:String) : Boolean { return true; }
      private function raiExtrasInput(side:String, mask:int) : void {}
      private function raiExtrasSnapshot(snapshot:Object) : void {}
      private function raiExtrasResetRound() : void {}
      private function raiExtrasDispose() : void {}
      private function raiExtrasContact(first:b2Body, second:b2Body) : void {}
      private function raiExtrasReviewActive() : Boolean { return false; }
      private function raiExtrasPhysicsReady() : void {}
"""
    closing = source.rfind("   }")
    if closing < 0:
        raise ValueError("Expected MainTimeline class closing brace")
    return source[:closing] + fragment + "\n" + source[closing:]


if __name__ == "__main__":
    original = Path(sys.argv[1])
    output = Path(sys.argv[2])
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(transform(original.read_text(encoding="utf-8-sig")), encoding="utf-8")
    print(f"Patched original document class: {output}")
