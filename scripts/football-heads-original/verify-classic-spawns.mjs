import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source = fs.readFileSync('scripts/football-heads-original/extras.as.inc', 'utf8');
const start = source.indexOf('{', source.indexOf('function raiExtrasSpawnPickup'));
let depth=1,end=start+1;
for(;depth;end++){if(source[end]==='{')depth++;if(source[end]==='}')depth--;}
const body=source.slice(start+1,end-1).replace(/:\s*(?:int|uint|String|Number|Boolean)\b/g,'').replace(/\bint\(/g,'Math.trunc(');
function probe(rules,random){
 let removed=0,added=0;
 class Sprite {constructor(){this.graphics={lineStyle(){},beginFill(){},drawCircle(){},endFill(){}}}}
 const context={raiConfig:{rules},raiExtrasLayer:{addChild(){added++}},Math:Object.assign(Object.create(Math),{random:()=>random}),Sprite,raiExtrasRemovePickup(){removed++},raiExtrasText(){},raiExtraPickupId:'',raiExtraPickupAge:0,raiExtraPickup:null};
 const result=vm.runInNewContext(`(function(){${body}})()`,context);
 return {result,removed,added,id:context.raiExtraPickupId};
}
const classic=probe('classic',0.999);
assert.deepEqual(classic,{result:false,removed:0,added:0,id:''},'Classic must preserve every original native spawn slot without adding VAR or altering existing pickups');
const nativeSlot=probe('extended',0.1);
assert.equal(nativeSlot.result,false);
const extra=probe('extended',0.999);
assert.deepEqual(extra,{result:true,removed:1,added:1,id:'ghost'});
const patch = fs.readFileSync('scripts/football-heads-original/patch-main.py', 'utf8');
assert.match(patch, /begin\("spawnPU", '.*raiPeriod == "golden" \|\| (?:raiCardsSpawnPickup\(\) \|\| )?raiExtrasSpawnPickup\(\)/);
const bridge = fs.readFileSync('scripts/football-heads-original/bridge.as.inc', 'utf8');
assert.match(bridge, /if\(raiPeriod == "golden" && ball != null\)[\s\S]*?goldenBall\.transform\.colorTransform = new flash\.geom\.ColorTransform/);
console.log('Native spawns and the golden-goal pickup guard and ball tint verified');

