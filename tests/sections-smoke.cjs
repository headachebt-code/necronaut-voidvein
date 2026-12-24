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
const crossGate=index=>run(`game.t=Math.max(game.t,game.deckReady||0);game.moving=true;Object.assign(game.p,gates[${index}]);shipStep(game,0);game.moving=false`);
for(const takeSamples of [false,true]){
 run('startExpedition();ranking.result={previous:true}');
 assert.equal(run('deckUnlocked(game,1)&&deckUnlocked(game,3)&&!deckUnlocked(game,2)'),true);
 run('Object.assign(game.p,expeditionSites.exit);stepExpedition(game,2)');
 assert.equal(run('mode'),'playing');
 crossGate(1);
 assert.equal(run('layoutIndex'),3);
 assert.ok(run('!blocked(expeditionSites.log.x,expeditionSites.log.y,R)&&nearestCell(expeditionSites.log,R,navField(game.p).d)>=0'));
 run('Object.assign(game.p,expeditionSites.log);stepExpedition(game,1);game.moving=true;stepExpedition(game,1)');
 assert.equal(run('game.expedition.hold'),0);
 run('game.moving=false;stepExpedition(game,1)');
 assert.equal(run('game.expedition.log'),false);
 run('stepExpedition(game,1)');
 crossGate(3);
 assert.equal(run('layoutIndex'),0);
 assert.ok(run('!blocked(expeditionSites.exit.x,expeditionSites.exit.y,R)&&nearestCell(expeditionSites.exit,R,navField(game.p).d)>=0'));
 if(takeSamples){
  crossGate(3);
  assert.equal(run('layoutIndex'),1);
  assert.ok(run('!blocked(expeditionSites.samples.x,expeditionSites.samples.y,R)&&nearestCell(expeditionSites.samples,R,navField(game.p).d)>=0'));
  run('Object.assign(game.p,expeditionSites.samples);stepExpedition(game,2)');
  crossGate(1);
  assert.equal(run('layoutIndex'),0);
 }
 assert.equal(run('game.expedition.samples'),takeSamples);
 run('Object.assign(game.p,expeditionSites.exit);stepExpedition(game,2)');
 assert.equal(run('mode'),'result');
 assert.equal(run('game.resultRecord.won'),true);
 assert.equal(run('ranking.result.previous'),true);
}
run('startExpedition();game.t=249.99;step(.02)');
assert.equal(run('Boolean(game.boss)'),false);
run('game.t=299.99;step(.02)');
assert.equal(run('mode'),'result');
assert.equal(run('game.resultRecord.won'),false);
run('start();game.t=249.99;step(.02)');
assert.equal(run('Boolean(game.boss)'),true);
assert.equal(run('game.expedition'),null);
run('start();globalThis.a=enemy("shellback");a.x=880;a.y=570;a.dir=Math.PI;a.cd=0;shellbackStep(a,game.p,.025)');
assert.equal(run('a.state'),'windup');
run('globalThis.locked=a.dir;game.p.x=980;game.p.y=650;shellbackStep(a,game.p,.83);for(let i=0;i<20;i++)shellbackStep(a,game.p,.025)');
assert.equal(run('a.state'),'recover');assert.equal(run('a.dir'),run('locked'));
run('globalThis.prev=a.hp;damageEnemy(a,20,"rifle",locked)');
assert.equal(run('prev-a.hp'),27);
run('globalThis.xy=[a.x,a.y];shellbackStep(a,game.p,.1)');
assert.ok(run('a.x===xy[0]&&a.y===xy[1]&&a.dir===locked'));
for(const [id,entry] of [[1,1],[2,2],[3,3]]){
 run('start();game.defeatedMinis={warden:true,choir:true};game.p.hp=61;game.sanity=70;game.xp=3;game.t=34;globalThis.e=enemy("grunt");e.hp=43;game.pickups=[{x:600,y:570,value:6}];changeDeck(game,'+id+','+entry+')');
 assert.equal(run('layoutIndex'),id);
 assert.equal(run('game.p.hp'),61);assert.equal(run('game.sanity'),70);assert.equal(run('game.xp'),3);assert.equal(run('e.hp'),43);
 assert.ok(run('!blocked(game.p.x,game.p.y,R)&&!blocked(e.x,e.y,e.r)&&dist(e,game.p)>185'));
 assert.ok(run('fixtures.every(q=>blocked(q.x,q.y,1))'));
 run('game.nav=navField(game.p)');
 assert.ok(run('Object.keys(decks[layoutIndex].links).every(i=>nearestCell(gates[i],17,game.nav.d)>=0)'));
 run('Object.assign(game.p,decks[layoutIndex].station);shipStep(game,.76)');
 if(id===2){assert.equal(run('mode'),'reactor');assert.ok(run('choosePower(game,"shield")'));run('resume()')}
 assert.ok(run('deckState(game,layoutIndex).used'));
 if(id===1){assert.equal(run('game.p.hp'),100);assert.equal(run('game.sanity'),100)}
 if(id===2)assert.equal(run('deckState(game,layoutIndex).disabledUntil'),Infinity);
 if(id===3){assert.equal(run('game.xp'),88);assert.equal(run('game.damageMult'),1.15)}
 run('globalThis.oldHP=game.p.hp;globalThis.oldXP=game.xp;shipStep(game,.9)');
 assert.equal(run('game.p.hp'),run('oldHP'));assert.equal(run('game.xp'),run('oldXP'));
 run('changeDeck(game,0,'+(id===1?3:id===2?0:1)+')');
 assert.equal(run('game.pickups.length'),1);assert.equal(run('e.hp'),43);
 run('changeDeck(game,'+id+','+entry+')');
 assert.ok(run('deckState(game,layoutIndex).used'));
 run('game.t=250;awaken(game)');
 assert.ok(run('!blocked(game.boss.x,game.boss.y,game.boss.r)'));
 assert.equal(run('changeDeck(game,0,0)'),false);
}
run('start()');
assert.equal(run('changeDeck(game,1,1)'),false);
assert.equal(run('changeDeck(game,2,2)'),false);
assert.equal(run('changeDeck(game,3,3)'),false);
run('globalThis.warden=enemy("warden");warden.hp=1;damageEnemy(warden,20)');
assert.ok(run('deckUnlocked(game,1)&&deckUnlocked(game,3)&&!deckUnlocked(game,2)'));
run('globalThis.choir=enemy("choir");choir.hp=1;damageEnemy(choir,20)');
assert.ok(run('deckUnlocked(game,2)'));
run('start();game.defeatedMinis={warden:true};game.p.x=gates[3].x;game.p.y=gates[3].y;game.moving=true;shipStep(game,.025)');
assert.equal(run('layoutIndex'),1);
run('game.t=20;game.p.x=280;game.p.y=520;game.shipEvent={x:280,y:520,r:100,arm:21,until:24,type:"cryo",tick:0};shipStep(game,.025)');
assert.equal(run('game.p.hp'),100);
run('game.t=21.1;shipStep(game,.025)');assert.equal(run('game.p.hp'),93);assert.equal(run('game.zoneSlow'),.58);
run('game.t=25;shipStep(game,.025)');assert.equal(run('game.shipEvent'),null);
run('start()');assert.equal(run('layoutIndex'),0);assert.equal(run('game.deckStates'),undefined);assert.ok(run('!deckUnlocked(game,1)&&!deckUnlocked(game,2)&&!deckUnlocked(game,3)'));
console.log('Sections: committed shellback ram and rear bonus; all deck gates, safe collision, preserved combat, one-time stations, hazards, boss lock and reset passed');
