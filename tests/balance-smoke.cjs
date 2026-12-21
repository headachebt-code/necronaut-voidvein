const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const el=()=>({style:{setProperty(){}},classList:{add(){},remove(){}},setAttribute(){},append(){},insertAdjacentHTML(){},listeners:{},addEventListener(k,fn){this.listeners[k]=fn},getBoundingClientRect(){return {left:0,top:0,width:900,height:700}},setPointerCapture(){},offsetWidth:116,querySelector(){return el()},getContext(){return {setTransform(){}}},clientWidth:900,clientHeight:700});
const els=new Map();
let clock=0;const env={performance:{now:()=>clock},console,Math,Set,Map,Int16Array,Int32Array,devicePixelRatio:1,navigator:{maxTouchPoints:0},matchMedia:()=>({matches:false}),localStorage:{getItem(){return null},setItem(){}},document:{getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id)},createElement(){return el()},addEventListener(){}},addEventListener(){},requestAnimationFrame(){}};
env.window=env;vm.createContext(env);
vm.runInContext(fs.readFileSync('web/audio.js','utf8'),env);
vm.runInContext('const ranking={nick:"Test",playerId:"11111111-1111-1111-1111-111111111111",score:(s,k,w)=>k*100+s+(w?1000:0),submit:async()=>({best:{score:100}})};',env);
vm.runInContext(fs.readFileSync('web/ink.js','utf8'),env);
vm.runInContext(fs.readFileSync('web/game.js','utf8'),env);
const run=s=>vm.runInContext(s,env);


for(const [kind,hp,xp] of [['fast',80,18],['grunt',110,24],['spitter',135,32],['charger',175,38]]){
 run('start();globalThis.e=enemy('+JSON.stringify(kind)+')');
 assert.equal(run('e.hp'),hp);assert.equal(run('e.xp'),xp);assert.ok(run('!blocked(e.x,e.y,e.r)'));
 run('damageEnemy(e,20,"rifle",0)');assert.ok(run('e.hp>0'));
 run('for(let i=0;i<5;i++)damageEnemy(e,8,"shotgun",0,1)');assert.ok(run('e.hp>0'),'rifle + complete shotgun blast must not one-shot fresh early enemy');
 assert.ok(run('e.recoilUntil>game.t'));
 run('damageEnemy(e,9999,"coil",0)');assert.equal(run('game.pickups[0].value'),xp);
}
run('start();game.t=240;for(let i=0;i<80;i++)spawnWave(game,10)');
assert.equal(run('game.enemies.length'),10);assert.ok(run('game.enemies.every(e=>e.hp>=150)'));
run('start();for(let i=0;i<100;i++)spawnWave(game,1)');assert.equal(run('game.enemies.length'),5);
run('start();game.t=250;awaken(game);for(let i=0;i<20;i++)spawnWave(game,10)');assert.equal(run('game.enemies.filter(e=>!e.elder).length'),4);assert.equal(run('game.boss.hp'),2300);
run('start();globalThis.e=enemy("grunt");e.x=868;e.y=570;game.enemies=[e];game.spawn=999;game.fire=999;damageEnemy(e,8,"shotgun",0,1);globalThis.x=e.x;for(let i=0;i<7;i++)step(.025)');
assert.ok(run('e.x>x+15'),'AI must not cancel knockback while staggered');
run('start();game.rifle=0;game.shotgun=1;game.enemies=[{x:868,y:570,hp:110,max:110,r:16,speed:0,hit:0}];step(.025)');
assert.ok(run('game.shots.every(s=>s.pellet)'),'isolated weapon practice cannot fire rifle');
console.log('Balance: early enemy HP and XP, combined hit survival, time scaling, spawn caps, boss, real knockback, weapon isolation passed');
