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
run('start();globalThis.buttons=[];panel.append=b=>buttons.push(b);game.t=39.98');
assert.equal(run('offerEncounter(game,()=>0)'),false);
run('step(.025)');assert.equal(run('mode'),'encounter');
assert.equal(run('game.encounters.history.length'),1);
assert.equal(run('triggerDash()'),false);
run('globalThis.old=buttons.at(-1);old.listeners.click()');
assert.equal(run('mode'),'playing');assert.equal(run('game.encounters.history[0].status'),'skipped');
assert.equal(run('offerEncounter(game,()=>0)'),false);

// Each offer unique, no fourth event even after the third.
run('start();buttons=[]');
for(const t of [40,110,185]){
 run(`game.t=${t};offerEncounter(game,()=>0)`);
 assert.equal(run('mode'),'encounter');
 run('old.listeners.click()');assert.equal(run('mode'),'encounter');
 run('buttons.at(-1).listeners.click()');assert.equal(run('mode'),'playing')
}
assert.equal(run('new Set(game.encounters.seen).size'),3);
run('game.t=220');assert.equal(run('offerEncounter(game,()=>0)'),false);
run('start();game.t=235');assert.equal(run('offerEncounter(game,()=>0)'),false);
for(const flag of ['labShip','labAttack','labBoss','labBestiary','labWeapon']){
 run(`start();game.t=40;game.${flag}=true`);assert.equal(run('offerEncounter(game,()=>0)'),false)
}
run('start();game.t=40;game.p.hp=0');assert.equal(run('offerEncounter(game,()=>0)'),false);

// Distress costs sanity immediately and later pays only on a genuine success.
run('start();buttons=[];game.t=40;game.p.hp=70;game.kills=10;offerEncounter(game,()=>0);globalThis.distressButton=buttons[0];distressButton.listeners.click()');
assert.equal(run('game.sanity'),88);assert.equal(run('game.encounters.active.goal'),5);
assert.equal(run('game.xp'),0);
assert.match(run('encounterStatus(game)'),/0\/5/);
run('distressButton.listeners.click()');assert.equal(run('game.sanity'),88);
run('game.kills=14;game.t=59;tickEncounter(game)');assert.equal(run('game.xp'),0);
run('game.kills=15;game.t=60;tickEncounter(game)');
assert.equal(run('game.xp'),45);assert.equal(run('game.p.hp'),85);
assert.equal(run('game.encounters.history[0].status'),'complete');
run('tickEncounter(game)');assert.equal(run('game.xp'),45);
run('start();buttons=[];game.t=110;offerEncounter(game,()=>0);buttons[0].listeners.click()');
assert.equal(run('game.encounters.active.goal'),7);
run('game.t=130.01;game.kills=7;tickEncounter(game)');assert.equal(run('game.xp'),0);
assert.equal(run('game.encounters.history[0].status'),'failed');
assert.equal(run('distressTarget({t:185})'),8);

// Altar: permanent damage bonus is modest and paid in sanity. Refuse insufficient funds.
run('start();buttons=[];game.t=40;game.sanity=24;offerEncounter(game,()=>.26)');
assert.equal(run('buttons[0].disabled'),true);
run('buttons[0].listeners.click()');assert.equal(run('game.damageMult'),1);
run('buttons.at(-1).listeners.click()');assert.equal(run('game.sanity'),24);
run('start();buttons=[];game.t=40;offerEncounter(game,()=>.26);buttons[0].listeners.click()');
assert.equal(run('game.sanity'),75);assert.equal(run('game.damageMult'),1.15);
run('globalThis.target={x:800,y:570,hp:110,r:16};damageEnemy(target,20)');
assert.equal(run('target.hp'),87);

// Cache requires >10 HP, has no free reward, never kills, and cannot duplicate.
run('start();buttons=[];game.t=40;game.p.hp=10;offerEncounter(game,()=>.51)');
assert.equal(run('buttons[0].disabled'),true);
run('buttons[0].listeners.click()');assert.equal(run('game.p.hp'),10);
run('start();game.t=40;game.p.hp=11;game.sanity=60;offerEncounter(game,()=>.51);globalThis.entry=game.encounters.history[0]');
assert.ok(run('acceptEncounter(game,"cache",entry,()=>0)'));
assert.equal(run('game.p.hp'),1);assert.equal(run('game.xp'),40);assert.equal(run('game.taken'),10);
assert.equal(run('acceptEncounter(game,"cache",entry,()=>0)'),false);
run('start();game.t=40;game.p.hp=95;offerEncounter(game,()=>.51);acceptEncounter(game,"cache",game.encounters.history[0],()=>.9)');
assert.equal(run('game.p.hp'),100); // heal caps, even after paying
run('start();game.t=40;game.sanity=90;offerEncounter(game,()=>.51);acceptEncounter(game,"cache",game.encounters.history[0],()=>.9)');
assert.equal(run('game.sanity'),100);assert.equal(run('game.p.hp'),90);

// Reactor is temporary and costs sanity; compare exact baseline and boosted values.
run('start();game.t=40;game.nextAnomaly=Infinity;globalThis.baseCd=attackCooldown(game);updateAnomaly(game,1);globalThis.baseDrain=100-game.sanity');
run('start();game.t=40;game.nextAnomaly=Infinity;buttons=[];offerEncounter(game,()=>.8);buttons[0].listeners.click()');
assert.equal(run('game.sanity'),90);
assert.equal(run('attackCooldown(game)'),.8);
run('updateAnomaly(game,1)');
assert.ok(run('Math.abs((90-game.sanity)-baseDrain*1.5)<1e-9'));
run('game.t=55;tickEncounter(game)');assert.equal(run('attackCooldown(game)'),1);
assert.equal(run('game.encounters.history[0].status'),'complete');
run('start();game.t=40;game.sanity=9;buttons=[];offerEncounter(game,()=>.8)');
assert.equal(run('buttons[0].disabled'),true);
run('start();game.t=40;buttons=[];offerEncounter(game,()=>.8);buttons[0].listeners.click();finish(false)');
assert.equal(run('game.encounters.history[0].status'),'failed');assert.equal(run('game.encounters.active'),null);
run('start()');assert.equal(run('game.encounters.history.length'),0);assert.equal(run('game.encounters.active'),null);assert.equal(run('game.damageMult'),1);
// Event draws use their own stream and don't consume seeded combat RNG.
run('start();game.t=40;game.encounters.rng=42;globalThis.calls=0;globalThis.savedRng=Math.random;Math.random=()=>{calls++;return .5};offerEncounter(game)');
assert.equal(run('calls'),0);
run('Math.random=savedRng;start()');
console.log('Encounters: scheduling, four choices, risk/cost, scaling, reward caps, expiry, no repeats, skip, death and reset passed')
