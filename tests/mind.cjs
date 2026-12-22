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
for(const [n,name] of [[100,'РАССУДОК'],[70,'ШЁПОТ'],[50,'ФАНТОМЫ'],[30,'БЕЗУМИЕ'],[10,'РАСПАД'],[0,'ПСИХОЗ']]){
 assert.equal(run('setSanity(game,'+n+');stateName(game)'),name)
}
run('mindStep(game,.02)');assert.ok(run('game.hunter&&game.ghosts.length===1'));
run('setSanity(game,10)');assert.ok(run('!game.hunter&&game.depth===0'));
run('game.ghosts=[{x:768,y:570,until:10}];game.dashActive=true;mindStep(game,.02)');
assert.ok(run('game.p.hp===100&&!game.ghosts.length'));
run('game.depth=59;setSanity(game,10);mindStep(game,.02)');assert.equal(run('game.depth'),0);
run('setSanity(game,0);game.pool={x:768,y:570,left:38,until:20};mindStep(game,.1)');
assert.ok(run('!game.hunter&&game.sanity>0'));
run('game.depth=58;upgrades.find(u=>u.id==="focus").apply(game)');
assert.equal(run('game.depth'),0);
run('start();setSanity(game,0);game.depth=5;pause()');
assert.ok(run('mode==="paused"&&game.depth===5'));
run('resume();game.depth=0;game.ghostAt=Infinity;game.nextPool=Infinity;game.hunter={x:100000,y:100000};for(let i=0;i<2999;i++){game.t+=.02;mindStep(game,.02)}');
assert.equal(run('game.accepted'),false);
run('mindStep(game,.02)');assert.ok(run('game.accepted&&game.p.hp===70&&game.mutations.acceptance===1'));
run('setSanity(game,100);game.enemies=[{x:848,y:570,hp:100,r:14}];mindStep(game,.02)');
assert.ok(run('game.enemies[0].hp===76&&game.p.hp===72&&game.accepted'));
run('start()');assert.ok(run('!game.hunter&&!game.accepted&&!game.depth&&!game.pool'));
run('start();game.maxSanity=50;setSanity(game,50);updateHud()');
assert.equal(run('stateName(game)'),'ФАНТОМЫ');
assert.equal(run('$("sanityValue").textContent'),'50 / 50');
assert.equal(run('$("sanityBar").style.width'),'50%');
run('setSanity(game,9.99)');assert.equal(run('sanityDisplay(game)'),'9.9 / 50');
run('game.ghostAt=Infinity;game.nextPool=Infinity;game.depth=59.99;mindStep(game,.02)');assert.ok(run('game.accepted'));
console.log('Thresholds, dash, hunter, recovery, continuous minute, transformation and reset passed')

// UI previews and actual effects use the same projection, including max sanity cap and fractional values.
for(const id of ['eye','parasite','blackHeart','focus','stabilize'])for(const [n,cap] of [[0,100],[.5,100],[10,100],[20,100],[35,100],[95,100],[55,55],[50,50]]){
 run(`start();game.maxSanity=${cap};setSanity(game,${n});globalThis.preview=sanityAfterChoice(game,"${id}")`);
 const expected=run('JSON.stringify(preview)');
 assert.ok(run('choiceSanityGauge(game).includes("aria-valuenow")'));
 assert.ok(run(`sanityChoicePreview(game,"${id}").includes("→")`));
 assert.equal(run('game.sanity'),n);
 run(`[...mutations,...artifacts,...upgrades,STABILIZATION].find(x=>x.id==="${id}").apply(game)`);
 assert.equal(run('JSON.stringify({maxSanity:game.maxSanity,sanity:game.sanity})'),expected);
}
run('start();setSanity(game,.5)');assert.ok(run('choiceSanityGauge(game).includes("&lt;1 / 100")'));
run('start();setSanity(game,20)');assert.ok(run('sanityChoicePreview(game,"eye").includes("0 / 100")&&sanityChoicePreview(game,"eye").includes("sanityPreviewState")&&sanityChoicePreview(game,"eye").includes("ПСИХОЗ")'));
