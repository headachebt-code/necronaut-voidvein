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
vm.runInContext(fs.readFileSync('web/bestiary.js','utf8'),env);
assert.equal(run('fieldGuide.events.map(x=>x.id).join()'),run('Object.keys(encounterDefs).join()'));
for(const kind of ['grunt','fast','charger','spitter','leech','shellback','whisperer','carrier','jammer','brood','warden','choir','elder','phantom','hunter']){
 assert.ok(run(`fieldGuide.enemies.some(entry=>entry.id===${JSON.stringify(kind)})`));
}
run(`
 let paintings=0;
 const paintColors=new Set();
 const pen=new Proxy({createRadialGradient:()=>({addColorStop(){}})}, {
   get:(obj,key)=>obj[key]??(()=>{paintings++}),
   set(obj,key,value){if(key==='fillStyle')paintColors.add(value);obj[key]=value;return true}
 });
 document.createElement=()=>({
   dataset:{},children:[],setAttribute(){},append(...children){this.children.push(...children)},
   addEventListener(){},getContext:()=>pen
 });
 runtime={textures:{exists:()=>true,getFrame:()=>({
   source:{image:{}},cutX:0,cutY:0,cutWidth:32,cutHeight:32
 })},scale:{resize(){}}};
`);
for(const file of ['room.js','fx.js'])vm.runInContext(fs.readFileSync('web/'+file,'utf8'),env);
run(`
 globalThis.guideCards=Object.entries(fieldGuide).flatMap(([section,entries])=>entries.map(entry=>{
   const previous=paintings;
   paintColors.clear();
   const card=fieldGuideCard(entry,section);
   return {id:entry.id,title:card.children[1].textContent,painted:paintings>previous,stroke:pen.strokeStyle,colors:[...paintColors]};
 }));
 for(const section of Object.keys(fieldGuide))openFieldGuide(section);
 runtime=undefined;
`);
assert.equal(run('guideCards.length'),25);
assert.equal(run('guideCards.every(card=>card.title&&card.painted)'),true);
assert.equal(run('guideCards.find(card=>card.id==="phantom").stroke'),'#c7ffe6');
assert.equal(run('guideCards.find(card=>card.id==="hunter").stroke'),'#ffbc7f');
for(const [id,color] of Object.entries({rift:'#75deb1',gravity:'#eab36b',voidMark:'#c5addc',cryo:'#92dceb',steam:'#efb08c',arc:'#f4c478'})){
 assert.ok(run(`guideCards.find(card=>card.id===${JSON.stringify(id)}).colors.includes(${JSON.stringify(color)})`),`Arena palette for ${id}`);
}
assert.equal(run('mode'),'fieldGuide');
for(const filename of ['bestiary.js','bestiary.css']){
 assert.equal(fs.readFileSync('web/'+filename,'utf8'),fs.readFileSync('docs/'+filename,'utf8'));
 for(const directory of ['web','docs']){
  const html=fs.readFileSync(directory+'/index.html','utf8');
  const resource=html.match(/bestiary\.(?:js|css)\?v=[^"]+/g)?.find(url=>url.startsWith(filename+'?'));
  assert.ok(resource);
  assert.ok(fs.readFileSync(directory+'/sw.js','utf8').includes(resource));
 }
}
for(const id of ['leech','shellback','whisperer','carrier']){
 run('start();globalThis.e=enemy('+JSON.stringify(id)+')');
 assert.equal(run('e.kind'),id);assert.ok(run('e.hp>80&&!blocked(e.x,e.y,e.r)'))
}
run('start();globalThis.e=enemy("shellback");e.x=900;e.y=570;e.dir=0;damageEnemy(e,20,"rifle",Math.PI)');
assert.equal(run('e.max-e.hp'),6);
run('damageEnemy(e,20,"rifle",0)');
assert.equal(run('e.max-e.hp'),26);
run('e.stunUntil=game.t+1;damageEnemy(e,20,"rifle",Math.PI)');
assert.equal(run('e.max-e.hp'),46);
run('start();globalThis.e=enemy("shellback");e.x=900;e.y=570;e.dir=0;shellbackStep(e,game.p,.025)');
assert.ok(run('Math.abs(e.dir)<.05'),'shell must turn slowly enough to flank');
run('start();globalThis.e=enemy("leech");e.x=game.p.x+35;e.y=game.p.y;e.cd=0;bestiaryAttack(e,game,.025)');
assert.equal(run('e.state'),'windup');
run('bestiaryAttack(e,game,.7)');
assert.equal(run('game.p.hp'),92);assert.equal(run('game.sanity'),83);
run('start();globalThis.e=enemy("leech");e.x=game.p.x+35;e.y=game.p.y;e.cd=0;bestiaryAttack(e,game,.025);game.dashActive=true;bestiaryAttack(e,game,.7)');
assert.equal(run('game.p.hp'),100);assert.equal(run('game.sanity'),100);
run('start();globalThis.e=enemy("whisperer");e.x=504;e.y=570;e.cd=0;bestiaryAttack(e,game,.025)');
assert.equal(run('e.state'),'windup');assert.equal(run('e.mirages.filter(q=>!q.fake).length'),1);
assert.ok(run('e.mirages.some(q=>q.fake)'));
run('globalThis.fake=e.mirages.find(q=>q.fake);game.p.x=fake.x;game.p.y=fake.y;bestiaryAttack(e,game,1.1)');
assert.equal(run('game.p.hp'),100);assert.equal(run('game.sanity'),100);
run('start();globalThis.e=enemy("whisperer");e.x=504;e.y=570;e.cd=0;bestiaryAttack(e,game,.025);bestiaryAttack(e,game,1.1)');
assert.equal(run('game.p.hp'),88);assert.equal(run('game.sanity'),85);
run('start();globalThis.e=enemy("carrier");e.x=900;e.y=570;damageEnemy(e,9999);game.enemies=game.enemies.filter(e=>e.hp>0);hatchBrood(game)');
assert.equal(run('game.enemies.length'),2);assert.ok(run('game.enemies.every(e=>e.kind==="brood"&&!blocked(e.x,e.y,e.r))'));
run('start();for(let i=0;i<4;i++)enemy("grunt");globalThis.e=enemy("carrier");e.x=900;e.y=570;damageEnemy(e,9999);game.enemies=game.enemies.filter(e=>e.hp>0);hatchBrood(game)');
assert.ok(run('game.enemies.length<=spawnLimit(game)'));assert.equal(run('game.enemies.filter(e=>e.kind==="brood").length'),1);
run('start();game.t=150;game.labBestiary=true;for(let i=0;i<9;i++)spawnWave(game,10)');
assert.equal(run('game.enemies.length'),0);
console.log('Bestiary: distinct types, front/rear armor, stun bypass, leech sanity/dash, true/false visions, capped brood and isolated lab passed');
