// Deterministic diagnostic of the actual step() loop; synthetic player, not human playtesting.
// node scripts/jammer-balance-probe.cjs <game.js>
const vm=require('node:vm'),fs=require('node:fs');
if(!process.argv[2])throw Error('Expected game.js path');
const el=()=>({style:{setProperty(){}},classList:{add(){},remove(){}},setAttribute(){},append(){},insertAdjacentHTML(){},listeners:{},addEventListener(k,fn){this.listeners[k]=fn},getBoundingClientRect(){return {left:0,top:0,width:900,height:700}},setPointerCapture(){},offsetWidth:116,querySelector(){return el()},getContext(){return {setTransform(){}}},clientWidth:900,clientHeight:700});
const els=new Map();
let clock=0;const env={performance:{now:()=>clock},console,Math:Object.create(Math),Set,Map,Int16Array,Int32Array,devicePixelRatio:1,navigator:{maxTouchPoints:0},matchMedia:()=>({matches:false}),localStorage:{getItem(){return null},setItem(){}},document:{getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id)},createElement(){return el()},addEventListener(){}},addEventListener(){},requestAnimationFrame(){}};
env.window=env;vm.createContext(env);
vm.runInContext(fs.readFileSync('web/audio.js','utf8'),env);
vm.runInContext('const ranking={nick:"Test",playerId:"11111111-1111-1111-1111-111111111111",score:(s,k,w)=>k*100+s+(w?1000:0),submit:async()=>({best:{score:100}})};',env);
vm.runInContext(fs.readFileSync('web/ink.js','utf8'),env);
vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),env);
const run=s=>vm.runInContext(s,env);

for(const scenario of ['fresh','mid-control','late-damage','boss-checkpoint'])for(let seed=1;seed<=3;seed++){
 console.log(JSON.stringify(run(`(()=>{
 let rng=${seed};Math.random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
 start();const g=game,p=g.p,scenario='${scenario}';g.encounters.rng=${seed};
 if(scenario==='mid-control'){
  Object.assign(g,{t:90,level:6,rifle:3,shotgun:2,coil:2,speed:195,maxHp:115,sanity:75,xpNeed:75});p.hp=115;
  takeArtifact(g,artifacts.find(a=>a.id==='dashCoil'));
 }else if(scenario==='late-damage'){
  Object.assign(g,{t:185,level:10,rifle:4,disc:3,blades:3,abyss:3,speed:210,maxHp:130,sanity:70,xpNeed:115});p.hp=130;
  for(const id of ['blackHeart','bloodClock'])takeArtifact(g,artifacts.find(a=>a.id===id));
 }
 if(scenario==='boss-checkpoint'){
  Object.assign(g,{t:248,level:14,rifle:5,disc:5,blades:5,abyss:5,speed:210,maxHp:140,sanity:100,xpNeed:155});p.hp=140;
  for(const id of ['resonator','quietSeal'])takeArtifact(g,artifacts.find(a=>a.id===id));
 }
 if(scenario!=='fresh'){g.miniSeen={warden:true,choir:g.t>=150};g.defeatedMinis={warden:true};g.firstCharger=g.firstSpitter=true;g.introduced={leech:true,shellback:true,whisperer:g.t>=105,carrier:g.t>=145};g.nextAnomaly=g.t+5}
 let buttons=[];panel.append=b=>buttons.push(b);
 let jammerSpawns=0,jammerExposure=0,jammerPulses=0,pulseSeen=new Map(),maxCount=0,seen=new Set(),accepted=new Set(),aim={x:0,y:0};
 for(let j=0;j<8500&&g.t<300&&mode!=='result';j++){
  if(mode==='upgrade'||mode==='artifact'||mode==='reactor'){
   const b=buttons.find(x=>String(x.className).startsWith('upgrade'))||buttons.at(-1);if(!b)break;b.listeners.click();buttons=[];continue
  }
  if(mode!=='playing')break;
  for(const e of g.enemies)if(e.jammer&&!seen.has(e)){seen.add(e);jammerSpawns++}
  for(const e of g.enemies)if(e.jammer&&e.pulseFxAt!=null&&pulseSeen.get(e)!==e.pulseFxAt){pulseSeen.set(e,e.pulseFxAt);jammerPulses++}
  if(g.jammedUntil>g.t)jammerExposure+=.04;
  maxCount=Math.max(maxCount,g.enemies.filter(e=>!e.elder&&e.hp>0).length);
  if(j%4===0){
   let best=-Infinity;
   const pickup=g.pickups.filter(q=>dist(p,q)<190&&clearPath(p,q,R)).sort((a,b)=>dist(p,a)-dist(p,b))[0];
   const event=g.encounters.pending,goal=event&&encounterDefs[event.id].cost(g)&&dist(p,event)<180&&g.p.hp>45&&g.sanity>30?event:null;
   for(let i=0;i<=16;i++){
    const a=i*Math.PI/8,x=i===16?0:Math.cos(a),y=i===16?0:Math.sin(a),q={x:p.x+x*48,y:p.y+y*48};
    if(!clearPath(p,q,R))continue;
    let score=0;
    for(const e of g.enemies)if(e.hp>0){
     const d=dist(q,e);score-=Math.max(0,145-d)*1.5;
     if(e.jammer&&(e.pulseAt>g.t))score-=Math.max(0,150-d)*2
    }
    if(g.anomaly)score-=Math.max(0,100-dist(q,g.anomaly))*1.5;
    for(const b of g.hostileShots)score-=Math.max(0,65-dist(q,b))*2;
    if(pickup)score-=dist(q,pickup)*.45;
    if(goal)score-=dist(q,goal)*.75;
    score+=18*(x*aim.x+y*aim.y)+Math.min(65,dist(q,p))*.15;
    score-=Math.hypot(q.x-768,q.y-570)*.015;
    if(score>best){best=score;aim={x,y}}
   }
   if(goal&&dist(p,goal)<=45&&!g.enemies.some(e=>dist(p,e)<100)){aim={x:0,y:0};accepted.add(goal.id)}
  }
  keys.clear();joy={...aim,id:null};if(g.enemies.some(e=>dist(p,e)<43)||g.hostileShots.some(q=>dist(p,q)<32))triggerDash();
  buttons=[];step(.04)
 }
 return {scenario,seed:${seed},seconds:+g.t.toFixed(1),hp:p.hp,sanity:Math.round(g.sanity),kills:g.kills,level:g.level,won:!!g.resultRecord?.won,bossHP:g.boss?.hp??null,jammerSpawns,jammerPulses,jammedSeconds:+jammerExposure.toFixed(1),maxCount,events:g.encounters.history.map(e=>e.status)}
 })()`)))
}
