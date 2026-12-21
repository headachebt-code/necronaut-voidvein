'use strict';
const inkArt={};
function loadInk(id,url){
 const img=new Image();
 img.onload=()=>{
  if(id!=='atlas'){inkArt[id]=img;return}
  const c=document.createElement('canvas'),w=c.width=img.width,h=c.height=img.height;
  const x=c.getContext('2d');x.drawImage(img,0,0);
  const pixels=x.getImageData(0,0,w,h),a=pixels.data;
  for(let i=0;i<a.length;i+=4){
   const r=a[i],g=a[i+1],b=a[i+2],gap=g-Math.max(r,b);
   if(gap>45&&g>90)a[i+3]=0;
   else if(gap>20)a[i+1]=Math.max(r,b)
  }
  x.putImageData(pixels,0,0);
  for(const [key,[sx,sy,sw,sh]] of Object.entries(inkRects)){
   const small=document.createElement('canvas');
   small.width=key==='wall'?90:key==='boss'?108:34;small.height=Math.round(sh*small.width/sw);
   const sc=small.getContext('2d');sc.imageSmoothingQuality='high';if(key==='hero')sc.filter='brightness(1.3)';else if(key==='hound')sc.filter='brightness(1.17)';sc.drawImage(c,sx,sy,sw,sh,0,0,small.width,small.height);
   inkArt[key]=small
  }
  inkArt.atlas=true
 };
 img.src=url
}
function stamp(key,x,y,w,h){
 ctx.drawImage(inkArt[key],Math.round(x-w/2),Math.round(y-h/2),Math.round(w),Math.round(h))
}
function inkTitle(t){
 ctx.save();ctx.fillStyle='#070e13';ctx.fillRect(0,0,vw,vh);
 const bg=inkArt.title;
 if(bg){
  const portrait=vw/vh<1.08,ratio=Math.max(vw/bg.width,vh*(portrait?.67:1)/bg.height);
  const w=ratio*bg.width,h=ratio*bg.height;
  const left=portrait?Math.min(0,Math.max(vw-w,vw*.5-w*.782)):(vw-w)*.7;
  const top=portrait?-h*.08:(vh-h)*.5;
  ctx.drawImage(bg,left,top,w,h);
  const x=left+w*.782,y=top+h*.435;
  inkGlow(x,y,w*.14,.19+.09*Math.sin(t*1.75));
  for(let i=0;i<65;i++){
   const px=vw*((i*.618+t*.002)%1),py=vh*(1-((t*.033+i*.746)%1));
   ctx.globalAlpha=.42+.35*Math.sin(t*1.5+i);
   rect(Math.floor(px),Math.floor(py),i%3+1,2,i%3?'#ffa95d':'#ff40a0')
  }
 }
 ctx.restore()
}
function growth(){
 const stress=1-sanityPct(game)/100,t=game.t;
 if(stress<.18)return;
 ctx.save();ctx.globalAlpha=Math.min(.86,stress);
 for(let j=0;j<28;j++){
  ctx.save();const side=j%4;
  ctx.translate([0,W,0,W][side],[0,H,H,0][side]);ctx.rotate([0,Math.PI,-Math.PI/2,Math.PI/2][side]);
  ctx.translate((.07+.142*Math.floor(j/4))*(side<2?W:H),18);
  const n=Math.floor((stress-.18)*(24+11*Math.cos(j*13)));
  for(let i=0;i<n;i++){
   const v=i/n,x=2*Math.round((Math.sin(v*6+j*5+t*.35)*8+Math.cos(j)*26)*v),y=i*5,r=1+Math.round((1-v)*6);
   rect(x-r-2,y,r*2+4,8,'#190f1c');rect(x-r,y+1,r*2,6,'#5a1a3a');
   rect(x-r,y,2,4,i%3?'#b73563':'#ed67aa')
  }
  ctx.restore()
 }
 ctx.restore()
}
function inkArena(){
 ctx.drawImage(inkArt.deck,0,0,W,H);
 growth();
 for(const [i,b] of walls.entries()){
  ctx.save();ctx.translate(b.x+b.w/2,b.y+b.h/2);
  if(b.h>b.w)ctx.rotate(Math.PI/2);
  const w=Math.max(b.w,b.h),h=Math.min(b.w,b.h);
  ctx.fillStyle='#010508b8';ctx.beginPath();ctx.ellipse(3,h*.34,w*.49,h*.37,0,0,7);ctx.fill();
  if(i%2)ctx.scale(-1,1);
  stamp('wall',0,0,w+4,h+7);
  if(settings.quality!=='low'){
   const glow=.25+.11*Math.sin(game.t*3+i);
   ctx.globalAlpha=glow;ctx.fillStyle='#ffaa43';
   rect(-w*.34,h*.45,10,3,'#ffa249');rect(-w*.34+2,h*.45+6,5,2,'#ffb14f')
  }
  ctx.restore()
 }
}
function stationLogo(){
 const font={V:[99,99,99,99,99,54,54,28,8],O:[62,99,99,99,99,99,99,99,62],I:[63,12,12,12,12,12,12,12,63],D:[126,99,99,99,99,99,99,99,126],E:[127,96,96,96,126,96,96,96,127],N:[99,99,115,123,127,111,103,99,99]};
 let svg='<svg aria-hidden="true" viewBox="0 0 252 40" shape-rendering="crispEdges">';
 for(const [i,c] of [...'VOIDVEIN'].entries()){
  const color=i<4?'#ffedcc':'#ff457e';
  for(const [y,row] of font[c].entries())for(let x=0;x<7;x++)if(row&(64>>x)){
   const X=i*32+x*4,Y=y*4;
   svg+='<path fill="'+color+'" d="M'+X+' '+Y+'h4v4h-4Z"/>';
   if((x*3+y*13+i*7)%11===0)svg+='<path fill="#100c17" d="M'+X+' '+Y+'h2v1h-2Z"/>'
  }
 }
 return svg+'</svg>'
}
function inkGlow(x,y,r,alpha){
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha;
 const grad=ctx.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'#ff4291');grad.addColorStop(1,'#ff205600');
 ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore()
}
function inkActor(o,hero){
 ctx.save();ctx.translate(Math.round(o.x),Math.round(o.y));
 const s=hero?56:o.special==='charger'?62:o.special?48:o.fast?48:57;
 ctx.fillStyle='#08070aca';ctx.beginPath();ctx.ellipse(0,s*.34,s*.42,5,0,0,7);ctx.fill();
 if(o.special){
  const charge=o.special==='charger';
  ctx.strokeStyle=charge?'#4d240b':'#fbffd2';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,6,s*.51,s*.37,0,0,7);ctx.stroke();
  ctx.fillStyle=charge?'#e96121':'#e2f838';ctx.fill();
  ctx.fillStyle=charge?'#fff':'#1a0b23';ctx.font='bold 16px monospace';ctx.textAlign='center';ctx.fillText(charge?'»':'✦',0,-s*.42)
 }
 if(hero&&game?.accepted){
  inkGlow(0,0,45,.85);stamp('boss',0,0,70,68)
 }
 if(Math.cos(o.dir||0)<0)ctx.scale(-1,1);
 const motion=game&&(!hero||game.moving)?Math.sin(game.t*14+o.x*.02)*1.6:0;
 ctx.translate(0,motion);
 if(hero)ctx.rotate(Math.sin(o.dir||0)*.32);
 stamp(hero?'hero':'hound',0,0,s,hero?s*.96:s*.67);
 if(o.hit>0)inkGlow(0,0,s*.65,.75);
 ctx.restore()
}
const glyphs={rifle:'M2 15L14 3L18 7L6 19ZM16 5L21 1M9 16L13 21',shotgun:'M2 17L8 10L11 13L5 20ZM9 10L19 1M12 12L22 3',disc:'M2 16C-2 11 19 0 22 6S4 22 2 16ZM7 14Q9 9 17 8Q14 13 7 14',blades:'M2 22Q2 4 22 2Q9 6 2 22ZM22 5Q22 22 5 22Q17 18 22 5',abyss:'M3 22C22 17 3 4 15 3C21 2 22 9 17 10C22 2 10 7 16 13Q21 22 3 22Z',flame:'M13 2Q22 12 19 18Q12 25 5 18Q2 14 6 9L9 13Z',pulse:'M1 12H7L10 3L14 21L17 12H23',coil:'M14 1L4 14H11L9 23L20 9H13Z'};
function inkSlots(g){
 const box=$('slots'),items=arsenal(g),key=items.map(k=>k+g[k]+evolved(g,k)).join('.');
 if(box.inkKey===key)return;
 box.inkKey=key;
 box.innerHTML=Array.from({length:4},(_,i)=>{
  const k=items[i];
  return k?'<div class="'+(evolved(g,k)?'awakened':'')+'" title="'+gear[k][1]+'"><svg viewBox="0 0 24 24"><path d="'+glyphs[k]+'"/></svg><b>'+g[k]+'</b></div>':'<div class="empty">+</div>'
 }).join('')
}
if(typeof Image!=='undefined'){loadInk('deck','sector.webp');loadInk('title','signal.webp')}
const inkRects={hero:[46,48,310,288],hound:[394,77,386,231],boss:[12,372,382,382],wall:[402,468,391,188]};
if(typeof Image!=='undefined')loadInk('atlas','brood.webp')
