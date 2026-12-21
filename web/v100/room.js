'use strict';
const mapPixel=3;
const roomCanvas=document.createElement('canvas');roomCanvas.width=W/mapPixel;roomCanvas.height=H/mapPixel;
const floorCtx=roomCanvas.getContext('2d');
let seed=836;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function px(x,y,w,h,c){floorCtx.fillStyle=c;floorCtx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
const pal=['#1e292b','#202c2e','#233031','#263233','#283435','#2a3634','#222e2d','#293333'];
function makeRoom(){
 const p=floorCtx;
 p.imageSmoothingEnabled=false;
 px(0,0,512,320,'#070d10');
 p.save();p.beginPath();for(const [x,y] of deckOutline)p.lineTo(x/3,y/3);p.closePath();p.clip();
 // Modular 24px steel panels and machinery cutouts, each with original worn edges.
 for(let y=0;y<320;y+=24)for(let x=0;x<512;x+=24){
  const c=(x>184&&x<328&&y>96&&y<264)?['#303831','#2c3631','#303a34','#283632'][Math.floor(rnd()*4)]:pal[Math.floor(rnd()*pal.length)];
  px(x,y,24,24,'#0f191c');px(x+1,y+1,22,22,c);
  px(x+1,y+1,22,1,'#35423b');px(x+1,y+2,1,20,'#303d38');
  px(x+2,y+22,21,1,'#121c1d');px(x+22,y+2,1,20,'#151f20');
  for(let j=0;j<19;j++){
   const u=x+2+Math.floor(rnd()*20),v=y+2+Math.floor(rnd()*20);
   px(u,v,1+Math.floor(rnd()*3),1,rnd()<.5?'#31403b':'#192527');
  }
  for(const [u,v] of [[3,3],[20,3],[3,20],[20,20]]){px(x+u,y+v,2,2,'#10191a');px(x+u,y+v,1,1,'#555d4d')}
 }
 // Central loading bay markings and damaged hazard borders.
 for(let j=0;j<9;j++){
  const x=196+j*14;
  if(j%2===0)px(x,113,10,2,'#8e7042');
  if(j%2===0)px(x,239,10,2,'#8e7042');
 }
 for(const [x,y] of [[120,112],[393,112],[114,236],[396,233]]){
  for(let k=-17;k<18;k+=6){
   px(x+k,y+14,4,2,'#765b38');px(x+k,y-14,4,2,'#765b38')
  }
 }
 // Service tracks, bolts, channels and cable conduits.
 for(const x of [172,340]){
  px(x-9,64,18,216,'#101a1c');px(x-9,64,1,216,'#566057');px(x+8,64,1,216,'#080e11');
  for(let y=64;y<280;y+=4){px(x-6,y,12,2,'#2d3b3b');px(x-6,y,12,1,'#53605a')}
 }
 for(const [x,y] of [[240,176],[112,182],[400,182],[256,255]]){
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
  const x=q.x/3,y=q.y/3;
  if(q.y<300||q.y>800){
   px(x-20,y-12,40,11,'#091316');px(x-22,y-13,5,14,'#3d4c49');px(x+17,y-13,5,14,'#3d4c49');px(x-17,y-13,34,2,'#89907b')
  }else{
   px(x-10,y-20,20,40,'#0b1517');px(x-10,y-20,20,3,'#61716a');px(x-10,y+17,20,3,'#61716a');
  }
 }
 // Heavy braided conduit fixed to the north wall.
 for(let x=50;x<460;x+=2){
  if(x>180&&x<333)continue;
  px(x,45,2,3,'#0b1719');px(x,44,2,1,'#545548');
  if(x%14===0)px(x,43,2,5,'#81755b')
 }
 // Small cables and broken panels near the reactor side.
 for(let i=0;i<34;i++){const x=235+Math.floor(rnd()*42),y=79+Math.floor(rnd()*27);px(x,y,1+rnd()*2,1,'#525b48')}
}
makeRoom();
function tileLight(x,y,r,c,alpha){
 ctx.save();ctx.globalAlpha=alpha;ctx.globalCompositeOperation='screen';
 const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,c+'00');
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore()
}
function room(t){
 ctx.imageSmoothingEnabled=false;ctx.drawImage(roomCanvas,0,0,W,H);
 for(const q of gates){
  const glow=.66+.24*Math.sin(t*2+q.x);
  for(const d of [-1,1]){
   const horiz=q.y<300||q.y>800,x=q.x+(horiz?d*64:0),y=q.y+(horiz?-35:d*64);
   ctx.fillStyle='#442c19';ctx.fillRect(x-7,y-5,14,10);
   ctx.fillStyle=glow>.5?'#f3b76b':'#7a4b2d';ctx.fillRect(x-4,y-2,8,4);
   tileLight(x,y,84,'#a26a2d',glow*.47)
  }
 }
 for(const q of fixtures)if(q.k===0)tileLight(q.x,q.y-38,110,'#28846c',.5+.1*Math.sin(t*3+q.x));
}
function pixelAnomaly(a,t){
 if(!a)return;const age=t-a.arm,u=clamp(1+age/1.15,0,1),rift=a.type==='rift',c=rift?'#75deb1':'#eab36b';
 ctx.save();ctx.translate(a.x,a.y);ctx.globalAlpha=.6;
 ctx.beginPath();ctx.arc(0,0,a.r,0,Math.PI*2);ctx.fillStyle=rift?'#163e36':'#4e301d';ctx.fill();ctx.strokeStyle=c;ctx.lineWidth=3;ctx.stroke();ctx.globalAlpha=1;
 if(rift){
  ctx.strokeStyle='#b2f6cb';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-67*u,30*u);
  for(let j=0;j<11;j++)ctx.lineTo((-60+j*12)*u,(27-j*5+Math.sin(j*9)*16)*u);ctx.stroke();
  for(let j=0;j<23;j++){const f=(t*.9+j*.618)%1;ctx.fillStyle=j%2?c:'#daffe2';ctx.fillRect(Math.sin(j*9)*60*u,-f*65+Math.sin(j*5)*35,3,3)}
 }else{
  ctx.fillStyle='#070b0a';ctx.beginPath();ctx.arc(0,0,20*u,0,7);ctx.fill();
  for(let j=0;j<74;j++){let r=(18+j*1.07)*u,angle=j*.41-t*2.5;ctx.fillStyle=j%3?c:'#fae1a5';ctx.fillRect(Math.cos(angle)*r,Math.sin(angle)*r,4,4)}
 }
 tileLight(0,0,120,rift?'#358e73':'#ae6a31',.5*u);
 ctx.restore()
}
