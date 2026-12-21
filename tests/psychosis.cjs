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
console.log(run(`(()=>{
let seed=1; Math.random=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
start();let g=game,p=g.p;
Object.assign(g,{rifle:3,disc:2,blades:3,abyss:2,sanity:8,speed:195,level:12,damageMult:1.3,mutations:{eye:1}});
g.maxHp=p.hp=120;
let dir=0;
for(let j=0;j<3050&&mode==='playing';j++){
keys.clear();let b=g.boss,dx=1,dy=0;
let [x,y]=[[1280,570],[1280,795],[930,795],[930,500],[930,255],[540,255],[540,600]][dir];dx=x-p.x;dy=y-p.y;if(Math.hypot(dx,dy)<12)dir=(dir+1)%7;
if(Math.abs(dx)>4)keys.add(dx>0?'KeyD':'KeyA');if(Math.abs(dy)>4)keys.add(dy>0?'KeyS':'KeyW');
if((g.hunter&&dist(p,g.hunter)<75)||g.ghosts.some(q=>dist(q,p)<50)||g.hostileShots.some(q=>dist(p,q)<42)||g.enemies.some(q=>dist(p,q)<45)||g.visions.some(q=>q.left<.13&&dist(q,p)<90))triggerDash();
if(g.boss?.marks.some(q=>q.left<.12&&dist(q,p)<q.r+15))triggerDash();
step(.02);if(mode==='upgrade')resume()
}
return [g.accepted,g.t,p.hp,g.depth,g.sanity,g.kills,g.taken]})()`))
