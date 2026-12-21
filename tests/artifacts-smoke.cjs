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
run('start()');
assert.equal(run('game.p.hp'),100);
const take=id=>run(`takeArtifact(game,artifacts.find(a=>a.id==='${id}'))`);
assert.equal(run('artifacts.length'),8);
assert.equal(run('new Set(artifacts.map(a=>a.id)).size'),8);
assert.equal(run('Object.keys(rarities).every(r=>artifacts.filter(a=>a.rarity===r).length===2)'),true);
assert.equal(run('drawArtifacts(game,()=>0)[0].id'),'navigator');
assert.equal(run('drawArtifacts(game,()=>.99999)[0].id'),'bloodClock');
assert.equal(run('new Set(drawArtifacts(game).map(a=>a.id)).size'),3);
assert.equal(take('navigator'),true);
assert.equal(run('game.speed'),192);
assert.equal(take('navigator'),false);
assert.equal(run('drawArtifacts(game,()=>0).some(a=>a.id==="navigator")'),false);
run('game.p.hp=60');
assert.equal(take('bonePlate'),true);
assert.equal(run('game.maxHp'),115);assert.equal(run('game.p.hp'),75);
assert.equal(take('resonator'),false);
assert.ok(run('equipment(game).includes("Компас навигатора")'));
run('start()');
assert.equal(run('ownedArtifacts(game).length'),0);
assert.equal(run('game.speed'),180);
assert.equal(take('resonator'),true);
assert.equal(run('game.damageMult'),1.15);
assert.equal(take('dashCoil'),true);
run('triggerDash()');assert.equal(run('game.dashCd'),2.5);
run('start();game.maxSanity=55;game.sanity=55');
assert.equal(take('blackHeart'),true);
assert.equal(run('game.maxSanity'),50);assert.equal(run('game.sanity'),50);
assert.equal(run('game.damageMult'),1.25);
run('game.maxHp=45;game.p.hp=45;game.cooldownMult=.55');
assert.equal(take('bloodClock'),true);
assert.equal(run('game.maxHp'),40);assert.equal(run('game.p.hp'),40);
assert.equal(run('game.cooldownMult'),.5);
run('start();updateAnomaly(game,1)');
const loss=100-run('game.sanity');
run('start()');take('quietSeal');run('updateAnomaly(game,1)');
assert.ok(Math.abs((100-run('game.sanity'))-loss*.8)<1e-9);
// Four reachable enemies: normal lightning hits three; the epic relic hits four.
function coilHits(withRelic){
 run('start();game.coil=1;game.spawn=20;game.fire=20;game.enemies=[810,845,880,915].map(x=>({x,y:570,hp:500,max:500,r:12,speed:0,hit:0}))');
 if(withRelic)take('arcRelic');
 run('step(.01)');
 return run('game.arcs.length')
}
assert.equal(coilHits(false),3);
assert.equal(coilHits(true),4);
assert.equal(run('game.damageMult'),1.1);
// Real offer UI, including skip, no rerolls, and a stale callback while XP chains.
run('start();globalThis.buttons=[];panel.append=b=>buttons.push(b);game.level=3;game.xp=game.xpNeed+1000;levelUp()');
assert.ok(run('panel.innerHTML.includes("Выберите артефакт")'));
assert.equal(run('buttons.length'),4);
assert.equal(run('buttons.filter(b=>b.className==="upgrade artifact").length'),3);
run('globalThis.oldChoice=buttons[0];oldChoice.listeners.click()');
assert.equal(run('game.level'),5);assert.equal(run('ownedArtifacts(game).length'),1);
run('oldChoice.listeners.click()');
assert.equal(run('game.level'),5);assert.equal(run('ownedArtifacts(game).length'),1);
for(const [previous,heading] of [[2,'Выберите мутацию'],[5,'Выберите мутацию'],[7,'Выберите артефакт'],[8,'Выберите мутацию']]){
 run(`start();buttons=[];game.level=${previous};game.xp=game.xpNeed;levelUp()`);
 assert.ok(run(`panel.innerHTML.includes('${heading}')`));
 if(previous===7){
  run('buttons.at(-1).listeners.click()');
  assert.equal(run('mode'),'playing');assert.equal(run('ownedArtifacts(game).length'),0);assert.equal(run('game.rolls'),3)
 }
}
run('start();game.level=8;takeArtifact(game,artifacts[0]);buttons=[];offer(game)');
assert.ok(run('buttons.slice(0,3).every(b=>!b.innerHTML.includes("Компас навигатора"))'));
run('start()');
assert.ok(run('equipment(game).includes("Стреляет в ближайшую цель")'));
assert.ok(run('upgrades.find(u=>u.id==="shotgun").desc(game).includes("5 дробин")'));
console.log('Artifact rarity, rewards at 4/8, unique choices, all effects, caps, skip, reset and weapon descriptions passed');
