// Controlled diagnostic, not a substitute for real player telemetry.
// Run from repository root: node scripts/encounter-balance-probe.cjs <game.js> baseline|skip|accept
const vm=require('node:vm'),fs=require('node:fs');
if(!process.argv[2]||!['baseline','skip','accept'].includes(process.argv[3]))throw Error('Expected game.js path and baseline|skip|accept');
const el=()=>({style:{setProperty(){}},classList:{add(){},remove(){}},setAttribute(){},append(){},insertAdjacentHTML(){},listeners:{},addEventListener(k,fn){this.listeners[k]=fn},getBoundingClientRect(){return {left:0,top:0,width:900,height:700}},setPointerCapture(){},offsetWidth:116,querySelector(){return el()},getContext(){return {setTransform(){}}},clientWidth:900,clientHeight:700});
const els=new Map();
let clock=0;const env={performance:{now:()=>clock},console,Math,Set,Map,Int16Array,Int32Array,devicePixelRatio:1,navigator:{maxTouchPoints:0},matchMedia:()=>({matches:false}),localStorage:{getItem(){return null},setItem(){}},document:{getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id)},createElement(){return el()},addEventListener(){}},addEventListener(){},requestAnimationFrame(){}};
env.window=env;vm.createContext(env);
vm.runInContext(fs.readFileSync('web/audio.js','utf8'),env);
vm.runInContext('const ranking={nick:"Test",playerId:"11111111-1111-1111-1111-111111111111",score:(s,k,w)=>k*100+s+(w?1000:0),submit:async()=>({best:{score:100}})};',env);
vm.runInContext(fs.readFileSync('web/ink.js','utf8'),env);
vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),env);
const run=s=>vm.runInContext(s,env);
for(let seed=1;seed<=3;seed++){
const policy=process.argv[3];
console.log(JSON.stringify(run(`(()=>{
let seed=${seed};Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
start();const g=game,p=g.p;g.t=39.98;g.nextAnomaly=45;Object.assign(g,{rifle:3,shotgun:2,level:5,xpNeed:65,speed:195,sanity:80});g.maxHp=p.hp=120;if(g.encounters)g.encounters.rng=${seed};let buttons=[];panel.append=b=>buttons.push(b);
let dir=0,accepted=[];
for(let j=0;j<2000&&g.t<115&&mode!=='result';j++){
 if(mode==='upgrade'){buttons.at(-1).listeners.click();buttons=[];continue}
 if(mode==='encounter'){const e=g.encounters.history.at(-1);let b=buttons.findLast(x=>x.className==='primary');if('${policy}'==='accept'&&b&&!b.disabled){accepted.push(e.id);b.listeners.click()}else buttons.at(-1).listeners.click();buttons=[];continue}
 if(mode==='reactor'){buttons.at(-1).listeners.click();buttons=[];continue}
 if(mode!=='playing')break;
 keys.clear();const event=g.encounters?.pending;let [x,y]=[[1280,570],[1280,795],[930,795],[930,500],[930,255],[540,255],[540,600]][dir];if(event&&'${policy}'==='accept'&&event.deck===layoutIndex&&encounterDefs[event.id].cost(g)){x=event.x;y=event.y;if(!accepted.includes(event.id))accepted.push(event.id)}
 let dx=x-p.x,dy=y-p.y;if(Math.hypot(dx,dy)<14)dir=(dir+1)%7;
 if(Math.abs(dx)>4)keys.add(dx>0?'KeyD':'KeyA');if(Math.abs(dy)>4)keys.add(dy>0?'KeyS':'KeyW');
 if(g.hostileShots.some(q=>dist(p,q)<42)||g.enemies.some(q=>dist(p,q)<45)||g.visions.some(q=>q.left<.13&&dist(q,p)<90))triggerDash();
 buttons=[];step(.04)
}
return {seed:${seed},t:Number(g.t.toFixed(1)),hp:p.hp,sanity:Math.round(g.sanity),kills:g.kills,damage:g.dealt,accepted,history:g.encounters?.history.map(e=>[e.id,e.status])??[]}
})()`)))
}
