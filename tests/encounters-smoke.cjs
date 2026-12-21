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
run('start();game.t=39.98');
assert.equal(run('offerEncounter(game,()=>0)'),false);
run('step(.025)');assert.equal(run('mode'),'playing');
assert.equal(run('game.encounters.history.length'),1);
assert.ok(run('!blocked(game.encounters.pending.x,game.encounters.pending.y,55)'));
assert.ok(run('dist(game.p,game.encounters.pending)>=140'));
assert.ok(run('clearPath(game.p,game.encounters.pending,R)||navField(game.p).d[cellAt(game.encounters.pending)]>=0'));
const offer=(id,t=40)=>run(`start();game.t=${t};offerEncounter(game,()=>${({distress:0,altar:.26,cache:.51,reactor:.8})[id]});globalThis.q=game.encounters.pending`);
const stand=()=>run('game.p.x=q.x;game.p.y=q.y;game.moving=false;game.dashActive=false');
const hold=()=>run('tickEncounter(game,1.5)');
offer('distress');assert.equal(run('acceptEncounter(game,q)'),false);
stand();run('tickEncounter(game,.75)');assert.equal(run('q.hold'),.75);
run('game.moving=true;tickEncounter(game,.75)');assert.equal(run('q.hold'),0);
run('game.moving=false;game.dashActive=true;tickEncounter(game,1.5)');assert.equal(run('q.hold'),0);
run('game.dashActive=false;game.p.x+=80;tickEncounter(game,1.5)');assert.equal(run('q.hold'),0);
stand();run('game.p.hp=70;game.kills=10');hold();
assert.equal(run('mode'),'playing');assert.equal(run('game.sanity'),88);
assert.equal(run('game.encounters.active.goal'),5);assert.equal(run('game.encounters.pending'),null);
assert.equal(run('acceptEncounter(game,q)'),false);
run('game.kills=15;game.t=60;tickEncounter(game,0)');
assert.equal(run('game.xp'),35);assert.equal(run('game.p.hp'),80);assert.equal(run('game.encounters.history[0].status'),'complete');
offer('distress',110);stand();hold();assert.equal(run('game.encounters.active.goal'),7);
run('game.t=130.1;game.kills=10;tickEncounter(game,0)');assert.equal(run('game.xp'),0);assert.equal(run('game.encounters.history[0].status'),'failed');
assert.equal(run('distressTarget({t:185})'),8);
offer('altar');stand();run('game.sanity=24');hold();assert.equal(run('q.hold'),0);
run('game.sanity=25');hold();assert.equal(run('game.sanity'),0);assert.equal(run('game.damageMult'),1.1);
offer('cache');stand();run('game.p.hp=12');hold();assert.equal(run('game.p.hp'),12);
run('game.p.hp=13;q.hold=1.5;acceptEncounter(game,q,()=>0)');
assert.equal(run('game.p.hp'),1);assert.equal(run('game.xp'),30);assert.equal(run('game.taken'),12);
offer('cache');stand();run('game.p.hp=95;q.hold=1.5;acceptEncounter(game,q,()=>.9)');assert.equal(run('game.p.hp'),100);
offer('cache');stand();run('game.sanity=90;q.hold=1.5;acceptEncounter(game,q,()=>.9)');assert.equal(run('game.sanity'),100);
offer('reactor');stand();run('game.sanity=11');hold();assert.equal(run('q.hold'),0);
run('game.sanity=100;game.nextAnomaly=Infinity');hold();assert.equal(run('game.sanity'),88);assert.equal(run('attackCooldown(game)'),.85);
run('updateAnomaly(game,1)');assert.ok(run('Math.abs((88-game.sanity)-.65*1.5)<1e-9'));
run('game.t=55;tickEncounter(game,0)');assert.equal(run('attackCooldown(game)'),1);assert.equal(run('game.encounters.history[0].status'),'complete');
// No repeated event, no forced menu, expiry and previous deck.
run('start()');for(const t of [40,110,185]){
 run(`game.t=${t};offerEncounter(game,()=>0);game.t=game.encounters.pending.until;tickEncounter(game,0)`)
}
assert.equal(run('new Set(game.encounters.seen).size'),3);assert.equal(run('game.encounters.history.filter(e=>e.status==="skipped").length'),3);
run('game.t=220');assert.equal(run('offerEncounter(game)'),false);
run('start();game.t=235');assert.equal(run('offerEncounter(game)'),false);
offer('altar');stand();run('game.defeatedMinis={warden:true};changeDeck(game,1,1);tickEncounter(game,1.5)');assert.equal(run('q.hold'),0);
assert.match(run('encounterStatus(game)'),/Центральный отсек/);
run('game.t=q.until;tickEncounter(game,0)');assert.equal(run('game.encounters.pending'),null);
for(const flag of ['labShip','labAttack','labBoss','labBestiary','labWeapon']){
 run(`start();game.t=40;game.${flag}=true`);assert.equal(run('offerEncounter(game,()=>0)'),false)
}
offer('reactor');stand();hold();run('finish(false)');assert.equal(run('game.encounters.history[0].status'),'failed');
offer('altar');run('finish(false)');assert.equal(run('game.encounters.history[0].status'),'skipped');
run('start()');assert.equal(run('game.encounters.history.length'),0);assert.equal(run('game.encounters.active'),null);
run('start();game.t=40;game.encounters.rng=42;globalThis.calls=0;globalThis.savedRng=Math.random;Math.random=()=>{calls++;return .5};offerEncounter(game)');
assert.equal(run('calls'),0);run('Math.random=savedRng');
// Render every physical object in a Canvas API fixture, distinct silhouettes and text.
run('globalThis.drawCalls=[];Object.assign(ctx,{save(){},restore(){},translate(){},beginPath(){},closePath(){},arc(){},ellipse(){},stroke(){},fill(){},setLineDash(){},moveTo(){},lineTo(){},fillRect(...a){drawCalls.push(a)},fillText(t){drawCalls.push(t)},measureText(t){return {width:t.length*10}}})');
const fingerprints=[];
for(const id of ['distress','altar','cache','reactor']){
 offer(id);stand();run('drawCalls=[];q.hold=.75;drawEncounterGround(game);drawEncounterObject(game)');
 assert.ok(run('drawCalls.some(x=>x===encounterDefs[q.id].price)'));
 fingerprints.push(run('JSON.stringify(drawCalls.filter(Array.isArray))'))
}
assert.equal(new Set(fingerprints).size,4);
assert.match(fs.readFileSync('web/ship.js','utf8'),/drawEncounterObject\(game\)/);
assert.equal(run('enemyStats("grunt",60).hp'),129);
assert.equal(run('enemyStats("grunt",120).hp'),154);
assert.equal(run('enemyStats("grunt",180).hp'),180);
assert.equal(run('enemyStats("warden",180).hp'),817);
console.log('World encounters: reachable spawn, distinct render paths, no pause, hold/movement/dash, price, rewards, expiry, deck, seeded RNG and difficulty ramp passed')
