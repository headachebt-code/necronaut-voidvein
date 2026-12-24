'use strict';
const mapPixel=3;
const roomCanvas=document.createElement('canvas');roomCanvas.width=W/mapPixel;roomCanvas.height=H/mapPixel;
const floorCtx=roomCanvas.getContext('2d');
let seed=836,paintedDeck=-1;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function px(x,y,w,h,c){floorCtx.fillStyle=c;floorCtx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
const pal=['#1e292b','#202c2e','#233031','#263233','#283435','#2a3634','#222e2d','#293333'];
function makeRoom(){
 const p=floorCtx;seed=836+layoutIndex*7919;paintedDeck=layoutIndex;
 const tone=[null,['#354747','#3d4d4f','#34464a','#405052'],['#2b2927','#342d27','#2b2928','#3b332b'],['#33312b','#3f3b30','#322e26','#39352a']][layoutIndex];
 p.imageSmoothingEnabled=false;
 px(0,0,512,320,'#070d10');
 p.save();p.beginPath();for(const [x,y] of deckOutline)p.lineTo(x/3,y/3);p.closePath();p.clip();
 // Modular 24px steel panels and machinery cutouts, each with original worn edges.
 const tw=[24,16,36,48][layoutIndex],th=[24,16,18,12][layoutIndex];
 for(let y=0;y<320;y+=th)for(let x=0;x<512;x+=tw){
  const c=tone?tone[Math.floor(rnd()*tone.length)]:(x>184&&x<328&&y>96&&y<264)?['#303831','#2c3631','#303a34','#283632'][Math.floor(rnd()*4)]:pal[Math.floor(rnd()*pal.length)];
  px(x,y,tw,th,'#0f191c');px(x+1,y+1,tw-2,th-2,c);
  px(x+1,y+1,tw-2,1,'#53645e');px(x+1,y+2,1,th-4,'#303d38');
  px(x+2,y+th-2,tw-3,1,'#121c1d');px(x+tw-2,y+2,1,th-4,'#151f20');
  for(let j=0;j<Math.ceil(tw*th/32);j++){
   const u=x+2+Math.floor(rnd()*(tw-4)),v=y+2+Math.floor(rnd()*(th-4));
   px(u,v,1+Math.floor(rnd()*3),1,rnd()<.5?'#52605a':'#202a29')
  }
  for(const [u,v] of [[3,3],[tw-4,3],[3,th-4],[tw-4,th-4]]){px(x+u,y+v,2,2,'#10191a');px(x+u,y+v,1,1,'#687267')}
  if(layoutIndex===3)for(let u=7;u<tw-5;u+=7){px(x+u,y+4,2,th-7,'#555143');px(x+u+2,y+4,1,th-7,'#171d1b')}
 }
 // Central loading bay markings and damaged hazard borders.
 if(layoutIndex===0)for(let j=0;j<9;j++){
  const x=196+j*14;
  if(j%2===0)px(x,113,10,2,'#8e7042');
  if(j%2===0)px(x,239,10,2,'#8e7042');
 }
 if(layoutIndex===0)for(const [x,y] of [[120,112],[393,112],[114,236],[396,233]]){
  for(let k=-17;k<18;k+=6){
   px(x+k,y+14,4,2,'#765b38');px(x+k,y-14,4,2,'#765b38')
  }
 }
 // Service tracks, bolts, channels and cable conduits.
 if(layoutIndex===0)for(const x of [172,340]){
  px(x-9,64,18,216,'#101a1c');px(x-9,64,1,216,'#566057');px(x+8,64,1,216,'#080e11');
  for(let y=64;y<280;y+=4){px(x-6,y,12,2,'#2d3b3b');px(x-6,y,12,1,'#53605a')}
 }
 if(layoutIndex===0)for(const [x,y] of [[240,176],[112,182],[400,182],[256,255]]){
  px(x-13,y-8,26,16,'#0c1517');
  for(let j=0;j<7;j++)px(x-11,y-6+j*2,22,1,'#465350');
  px(x-13,y-8,26,1,'#687064');px(x-13,y+7,26,1,'#080d0f');
 }
 // Corroded puddles and blood rivulets in the shadows.
 for(let i=0;i<52;i++){
  const x=rnd()*512,y=rnd()*320;
  const c=i%3===0?'#392a27':'#162426';
  for(let j=0;j<14;j++){const dx=Math.floor((rnd()-.5)*19),dy=Math.floor((rnd()-.5)*9);px(x+dx,y+dy,2+rnd()*5,1+rnd()*2,c)}
 }
 // Floor markings: two worn amber stripes at each airlock.
 for(const [x,y,side] of [[256,58,0],[256,282,0],[40,160,1],[472,160,1]]){
  for(let j=-15;j<=15;j+=5)if(rnd()>.12){if(side)px(x,y+j,3,3,'#a07b46');else px(x+j,y,3,3,'#a07b46')}
 }
 // Purpose-built compartment markings, not walkability barriers.
 if(layoutIndex===0){
  // Long cathedral/nav-deck brass inlay, symmetrical aisle.
  for(const x of [195,317]){px(x,70,2,209,'#7c7252');px(x+3,70,1,209,'#4c5a4b')}
  for(let i=0;i<96;i++){const a=i*Math.PI/48;px(256+Math.cos(a)*49,128+Math.sin(a)*49,2,2,'#716948')}
 }else if(layoutIndex===1){
  // Port-side treatment row with open triage area and a marked recovery bay.
  px(82,81,3,164,'#81928a');px(144,81,3,164,'#667b76');
  for(const y of [110,173,235]){px(84,y-24,61,2,'#70817b');px(84,y+11,61,2,'#70817b')}
  for(const [x,y] of [[220,118],[383,115],[353,225]]){
   px(x-25,y-19,50,2,'#617b73');px(x-25,y+16,50,2,'#617b73');px(x-25,y-19,2,36,'#617b73');px(x+25,y-19,2,36,'#617b73')
  }
  px(250,202,12,29,'#4b6d64');px(241,211,30,12,'#4b6d64');
 }else if(layoutIndex===2){
  // Offset containment core; cables run to its auxiliary equipment rather than a symmetrical grid.
  const core=fixtures.find(q=>q.k===9),cx=core.x/3,cy=core.y/3;
  for(const r of [36,49,61])for(let i=0;i<112;i++){const a=i*Math.PI/56;px(cx+Math.cos(a)*r,cy+Math.sin(a)*r,3,2,r===61?'#83643c':'#594b38')}
  for(const q of fixtures.filter(o=>o.k!==9)){
   const x=q.x/3,y=q.y/3;
   for(let xx=Math.min(cx,x);xx<Math.max(cx,x);xx+=5){px(xx,y-2,4,5,'#72563b');px(xx,y-2,4,1,'#ac8450')}
   for(let yy=Math.min(y,cy);yy<Math.max(y,cy);yy+=5)px(cx,yy,5,4,'#72563b');
  }
 }else if(layoutIndex===3){
  // Staggered loading bays and a continuous lane for the cargo tug.
  for(const [x,y,w,h] of [[106,96,100,37],[111,188,117,46],[347,207,98,54]]){
   px(x,y,w,2,'#80704e');px(x,y+h,w,2,'#80704e');px(x,y,2,h,'#80704e');px(x+w,y,2,h,'#80704e');
   for(let u=x+5;u<x+w-5;u+=8)px(u,y+4,4,2,'#5b4e38')
  }
  for(let x=48;x<447;x+=12){px(x,153,7,2,'#8b7952');px(x,174,7,2,'#8b7952')}
  for(let y=86;y<163;y+=10){px(301,y,2,6,'#8b7952');px(331,y,2,6,'#8b7952')}
 }
 p.restore();
 // Vertical wall sections as individual bolted plates. The dark backing remains outside the walkable polygon.
 const poly=deckOutline.map(([x,y])=>[x/3,y/3]);
 for(let i=0;i<poly.length;i++){
  const [x,y]=poly[i],[X,Y]=poly[(i+1)%poly.length];
  const horizontal=y===Y;const top=horizontal&&X>x;
  if(horizontal){
   const l=Math.min(x,X),w=Math.abs(X-x);
   if(top){
    px(l,y-24,w,24,'#152225');px(l,y-24,w,3,'#10181a');px(l,y-20,w,1,'#4d5850');
    for(let j=l;j<l+w;j+=15){
     const k=Math.min(14,l+w-j);px(j+1,y-18,k-1,14,'#293639');px(j+1,y-18,k-1,1,'#566459');px(j+1,y-5,k-1,1,'#101a1c');
     px(j+3,y-15,2,2,'#0c1617');px(j+3,y-15,1,1,'#7b7a62');px(j+3,y-8,k-5,2,'#101c1e')
    }
    px(l,y-4,w,4,'#10191a');px(l,y-4,w,1,'#5f6654');
   }else{
    px(l,y,w,8,'#0e1719');px(l,y,w,2,'#45544b');px(l,y+2,w,1,'#263633');
    for(let j=l+3;j<l+w;j+=12)px(j,y+1,2,1,'#7b826a')
   }
  }else{
   const l=Math.min(y,Y),h=Math.abs(Y-y);const left=Y<y?x-7:x;
   px(left,l,7,h,'#122023');px(left,l,2,h,'#45554d');px(left+5,l,2,h,'#091214');
   for(let j=l+5;j<l+h;j+=12)px(left+2,j,3,2,'#585e51')
  }
 }
 // Four airlock mouths and emergency lamps; their coordinates are also enemy spawn gates.
 for(const q of gates){
  if(blocked(q.x,q.y,8))continue;
  const x=q.x/3,y=q.y/3;
  if(q.y<300||q.y>800){
   px(x-20,y-12,40,11,'#091316');px(x-22,y-13,5,14,'#3d4c49');px(x+17,y-13,5,14,'#3d4c49');px(x-17,y-13,34,2,'#89907b')
  }else{
   px(x-10,y-20,20,40,'#0b1517');px(x-10,y-20,20,3,'#61716a');px(x-10,y+17,20,3,'#61716a');
  }
 }
 // Heavy braided conduit fixed to the north wall.
 if(layoutIndex===0)for(let x=50;x<460;x+=2){
  if(x>180&&x<333)continue;
  px(x,45,2,3,'#0b1719');px(x,44,2,1,'#545548');
  if(x%14===0)px(x,43,2,5,'#81755b')
 }
 // Small cables and broken panels near the reactor side.
 if(layoutIndex===0)for(let i=0;i<34;i++){const x=235+Math.floor(rnd()*42),y=79+Math.floor(rnd()*27);px(x,y,1+rnd()*2,1,'#525b48')}
}
makeRoom();
const detailCanvas=document.createElement('canvas');detailCanvas.width=W;detailCanvas.height=H;
const fine=detailCanvas.getContext('2d');
(function detail(){
 fine.save();fine.beginPath();for(const [x,y] of deckOutline)fine.lineTo(x,y);fine.closePath();fine.clip();
 for(let y=0;y<H;y+=72)for(let x=0;x<W;x+=72){
  for(let j=0;j<18;j++){
   const xx=x+8+Math.floor(rnd()*56),yy=y+8+Math.floor(rnd()*56);
   fine.fillStyle=rnd()<.5?'#90a09218':'#07101145';fine.fillRect(xx,yy,2+Math.floor(rnd()*6),1)
  }
  for(const [xx,yy] of [[10,10],[61,10],[10,61],[61,61]]){
   fine.fillStyle='#77847688';fine.fillRect(x+xx,y+yy,2,1);fine.fillStyle='#091011aa';fine.fillRect(x+xx,y+yy+2,3,2)
  }
 }
 fine.restore()
})();
function tileLight(x,y,r,c,alpha,pen=ctx){
 pen.save();pen.globalAlpha=alpha;pen.globalCompositeOperation='screen';
 const g=pen.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,c+'00');
 pen.fillStyle=g;pen.fillRect(x-r,y-r,2*r,2*r);pen.restore()
}
function room(t){
 if(paintedDeck!==layoutIndex)makeRoom();
 ctx.imageSmoothingEnabled=false;ctx.drawImage(roomCanvas,0,0,W,H);if(settings.quality!=='low'){ctx.save();ctx.beginPath();for(const [x,y] of deckOutline)ctx.lineTo(x,y);ctx.closePath();ctx.clip();ctx.drawImage(detailCanvas,0,0);ctx.restore()}
 for(const q of gates){
  if(blocked(q.x,q.y,8))continue;
  const glow=.66+.24*Math.sin(t*2+q.x);
  for(const d of [-1,1]){
   const horiz=q.y<300||q.y>800,x=q.x+(horiz?d*64:0),y=q.y+(horiz?-35:d*64);
   ctx.fillStyle='#442c19';ctx.fillRect(x-7,y-5,14,10);
   ctx.fillStyle=glow>.5?'#f3b76b':'#7a4b2d';ctx.fillRect(x-4,y-2,8,4);
   tileLight(x,y,84,'#a26a2d',glow*.47)
  }
 }
 for(const q of fixtures){
  const hue=({0:'#28846c',4:'#3d9c9f',6:'#aa7137',7:'#337baf',8:'#8ac1b8',9:'#e19a36',10:'#a87b41',11:'#669d73'})[q.k];
  if(hue)tileLight(q.x,q.y-38,110,hue,.5+.1*Math.sin(t*3+q.x))
 }
}
function pixelAnomaly(a,t,pen=ctx){
 if(!a)return;
 const age=t-a.arm,armed=age>=0,u=clamp(1+age/1.15,0,1),rift=a.type==='rift',c=rift?'#75deb1':'#eab36b',fade=clamp((a.until-t)*2,0,1);
 pen.save();pen.translate(a.x,a.y);pen.globalAlpha=fade;
 pen.fillStyle=rift?'#163e363d':'#4e301d44';pen.beginPath();pen.arc(0,0,a.r,0,7);pen.fill();
 pixelRing(0,0,a.r,c,armed?.65:.92,armed?3:4,0,pen);
 if(!armed){
  pixelRing(0,0,a.r*u,c,.75,3,0,pen);
  for(let j=0;j<8;j++){let a=j*Math.PI/4+t*.32;fxSprite('shard',Math.cos(a)*aRadius(u),Math.sin(a)*aRadius(u),1.3,a,'arc',u*.7,pen)}
  pen.restore();return
 }
 const phase=age*2;
 if(rift){
  // A split in the steel floor widens into a layered, jagged fissure.
  const pts=[];for(let j=0;j<=20;j++){const x=-78+j*7.8,y=Math.sin(j*2.1)*9-j*2.1+19;pts.push([x,y])}
  pen.beginPath();pts.forEach(([x,y],j)=>j?pen.lineTo(x,y-5-8*Math.sin(j*Math.PI/20)):pen.moveTo(x,y-5));
  [...pts].reverse().forEach(([x,y],j)=>pen.lineTo(x,y+5+10*Math.sin(j*Math.PI/20)));pen.closePath();pen.fillStyle='#061310';pen.fill();
  for(let j=1;j<pts.length;j++){
   const [x,y]=pts[j];fxSprite('shard',x,y,1.5+Math.sin(j+phase)*.3,-.45,'voidrail',.9,pen);
  }
  for(let j=0;j<25;j++){const f=(age*.9+j*.618)%1,x=Math.sin(j*11)*75,y=Math.cos(j*7)*30-f*47;fxSprite('spark',x,y,1.2+(1-f)*.6,j,'arc',1-f,pen)}
 }else{
  pen.beginPath();pen.arc(0,0,23+Math.sin(phase*2)*3,0,7);pen.fillStyle='#030909';pen.fill();
  pixelRing(0,0,25,'#e7b978',.9,3,0,pen);
  for(let j=0;j<48;j++){const f=(j*.618-age*.56%1+1)%1,r=25+f*70,angle=j*2.39-phase-f*4;fxSprite('shard',Math.cos(angle)*r,Math.sin(angle)*r,1+f*.6,angle+Math.PI/2,'spit',.35+f*.6,pen)}
 }
 tileLight(0,0,115,rift?'#358e73':'#ae6a31',.38+.09*Math.sin(phase*4),pen);pen.restore()
}
function aRadius(u){return 25+70*u}


// Gate signage, usable deck stations and local environmental emergencies.
function drawShipFeatures(g){
 const deck=decks[layoutIndex],state=deckState(g,layoutIndex);
 ctx.save();ctx.font='bold 15px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
 for(const [key,target] of Object.entries(deck.links)){
  const idx=+key,q=gates[idx],inward=gateInward[idx],x=q.x+inward.x*68,y=q.y+inward.y*68;
  const locked=g.boss?.hp>0||!deckUnlocked(g,target);
  const label=decks[target].name.toUpperCase(),c=locked?'#c37e6d':decks[target].color;
  ctx.fillStyle='#10191add';ctx.fillRect(x-ctx.measureText(label).width/2-9,y-13,ctx.measureText(label).width+18,26);
  ctx.fillStyle=c;ctx.fillText(label,x,y);
  if(locked){
   const req=g.boss?.hp>0?'БОЕВАЯ БЛОКИРОВКА':deckRequirement(target).toUpperCase();
   ctx.font='bold 12px monospace';ctx.fillStyle='#10191aee';ctx.fillRect(x-ctx.measureText(req).width/2-7,y+15,ctx.measureText(req).width+14,19);ctx.fillStyle=c;ctx.fillText(req,x,y+24);ctx.font='bold 15px monospace';
   for(let j=-3;j<=3;j++){const xx=q.x+inward.y*j*10,yy=q.y+inward.x*j*10;rect(xx-5,yy-5,10,10,j%2?'#743e3a':'#bf7769')}
  }
  for(let j=-2;j<=2;j++){
   const xx=q.x+inward.y*j*13,yy=q.y+inward.x*j*13;
   rect(xx-4,yy-4,8,8,c)
  }
  tileLight(q.x,q.y,75,c,.37);
 }
 if(deck.station){
  const q=deck.station,c=state.used?'#68736a':deck.color;
  ctx.fillStyle='#172025';ctx.fillRect(q.x-32,q.y-26,64,52);
  ctx.strokeStyle=c;ctx.lineWidth=3;ctx.strokeRect(q.x-32,q.y-26,64,52);
  if(q.kind==='med'){rect(q.x-5,q.y-15,10,30,c);rect(q.x-15,q.y-5,30,10,c)}
  else if(q.kind==='power'){rect(q.x-16,q.y-11,32,22,c);rect(q.x-6,q.y-16,12,25,state.used?'#182022':'#e9b969')}
  else{rect(q.x-19,q.y-11,38,22,'#302920');rect(q.x-19,q.y-11,38,5,c);rect(q.x-4,q.y-5,8,10,c)}
  if(!state.used){
   tileLight(q.x,q.y,75,c,.48);
   if(g.stationHold>0){rect(q.x-30,q.y+31,60,5,'#102122');rect(q.x-30,q.y+31,60*Math.min(1,g.stationHold/.75),5,c)}
  }
  const label=state.used?'ИСПОЛЬЗОВАНО':dist(q,g.p)<155?q.label:q.kind==='med'?'МЕДСТАНЦИЯ':q.kind==='power'?'ТЕРМИНАЛ':'ТАЙНИК';
  ctx.fillStyle='#0d1518ee';ctx.fillRect(q.x-ctx.measureText(label).width/2-8,q.y-50,ctx.measureText(label).width+16,22);
  ctx.fillStyle=c;ctx.fillText(label,q.x,q.y-39);
 }
 drawShipHazard(g.shipEvent,g.t);
 ctx.restore()
}
function drawShipHazard(e,t,pen=ctx){
 if(!e)return;
 const active=t>=e.arm;
 const color=e.type==='arc'?'#f4c478':e.type==='cryo'?'#92dceb':'#efb08c';
 pen.save();
 pen.globalAlpha=active?.4:.25;
 pen.fillStyle=color;
 pen.beginPath();
 pen.arc(e.x,e.y,e.r+R,0,Math.PI*2);
 pen.fill();
 pen.restore();
 pixelRing(e.x,e.y,e.r+R,color,.94,4,0,pen);
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6+t*.35,r=active?(i*23+t*36)%e.r:e.r*.72;
  const x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;
  fxSprite(e.type==='arc'?'spark':'smoke',x,y,active?3:1.5,a,e.type==='arc'?'danger':e.type==='cryo'?'arc':'smoke',active?.85:.6,pen);
 }
 if(active)tileLight(e.x,e.y,e.r,color,.45,pen);
}
