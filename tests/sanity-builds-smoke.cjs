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

run('start();updateHud()');
assert.equal(run("$('activeBuild').textContent"),'');
run('game.stabilizations=1;updateHud()');
assert.match(run("$('activeBuild').textContent"),/Некронавт.*\+8%/);
run('game.abyss=1;setSanity(game,50);updateHud()');
assert.match(run("$('activeBuild').textContent"),/Гибрид.*\+8%/);
run('setSanity(game,30);updateHud()');
assert.match(run("$('activeBuild').textContent"),/Мутант.*\+25%/);
run('start();updateHud()');
assert.equal(run("$('activeBuild').textContent"),'');

const factor=(kind,n)=>run(`setSanity(game,${n});sanityDamageFactor(game,'${kind}')`);
run('start()');
assert.equal(factor('rifle',100),1);
assert.equal(factor('rifle',30),1);
assert.equal(factor('abyss',30),1.25);
assert.equal(factor('abyss',0),1.25);
assert.equal(factor('lash',0),1.25);
assert.equal(factor('abyss',30.01),1);
run('start();setSanity(game,55);STABILIZATION.apply(game)');
assert.equal(run('game.sanity'),80);
assert.equal(run('game.stabilizations'),1);
assert.equal(run('backgroundSanityFactor(game)'),.85);
assert.equal(factor('rifle',70.01),1.08);
assert.equal(factor('rifle',70),1);
assert.equal(factor('abyss',90),1);
run('STABILIZATION.apply(game);STABILIZATION.apply(game)');
assert.equal(run('game.stabilizations'),2);
assert.equal(run('backgroundSanityFactor(game)'),.7);
assert.equal(run('Object.keys(game.mutations).length'),0);
run('start();game.abyss=1');
for(const kind of ['rifle','abyss']){
 assert.equal(factor(kind,30.01),1.08);
 assert.equal(factor(kind,70),1.08);
 assert.equal(factor(kind,70.01),1);
}
assert.equal(factor('rifle',30),1);
assert.equal(factor('abyss',30),1.25);
run('start();game.rifle=5;game.mutations.eye=1');
assert.equal(factor('rifle',30),1.25);
assert.equal(factor('rifle',50),1); // all-organic arsenal is not mixed
run('game.coil=1');
assert.equal(factor('rifle',50),1.08);
assert.equal(factor('coil',50),1.08);
run('start();game.blades=5;game.pulse=1');
assert.equal(factor('blades',30),1); // technology-only evolution
run('start();game.abyss=1;game.t=90;globalThis.e={x:840,y:570,hp:1000,r:14};setSanity(game,30);damageEnemy(e,100,"rifle");damageEnemy(e,100,"abyss")');
assert.equal(run('e.hp'),775);
run('start();game.sanity=80;game.stabilizations=2;takeArtifact(game,artifacts.find(a=>a.id==="quietSeal"));updateAnomaly(game,1)');
assert.ok(Math.abs(run('80-game.sanity')-.65*.7*.8)<1e-8);
run('start();game.stabilizations=2;game.sanity=80;hurt(10)');
assert.equal(run('game.sanity'),71); // direct losses unchanged
// Actual level-up alternative and stale click protection.
run('start();globalThis.buttons=[];panel.append=b=>buttons.push(b);game.level=4;setSanity(game,55);game.xp=game.xpNeed;levelUp()');
assert.equal(run('buttons.filter(b=>b.className==="upgrade mutation").length'),3);
assert.equal(run('buttons.filter(b=>b.className==="upgrade stabilization").length'),1);
assert.ok(run('buttons.find(b=>b.className==="upgrade stabilization").innerHTML.includes("Восстановить до 25 рассудка")'));
assert.ok(run('buttons.every(b=>!b.innerHTML?.includes("Рассудок после выбора"))'));
run('globalThis.stable=buttons.find(b=>b.className==="upgrade stabilization");stable.listeners.click();stable.listeners.click()');
assert.equal(run('game.stabilizations'),1);
assert.equal(run('game.sanity'),80);
assert.equal(run('game.level'),5);
assert.equal(run('Object.keys(game.mutations).length'),0);
assert.ok(run('choiceSanityGauge(game).includes("Некронавт")'));
run('setSanity(game,60);game.abyss=1');
assert.ok(run('choiceSanityGauge(game).includes("Гибрид")'));
run('setSanity(game,30)');
assert.ok(run('choiceSanityGauge(game).includes("Мутант")'));
run('start()');assert.equal(run('game.stabilizations'),0);assert.equal(run('activeBuild(game)'),'');
console.log('Build affinities: thresholds, tech/bio classification, real damage, stabilization choice, cap, stacked decay, unchanged direct losses, reset and stale click passed');
