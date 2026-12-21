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
   const r=a[i],g=a[i+1],b=a[i+2],gap=Math.min(r,b)-g;
   if(gap>62)a[i+3]=0;
   else if(gap>8){a[i]=Math.min(r,g+4);a[i+2]=Math.min(b,g+8);a[i+3]=Math.max(0,255-4*gap)}
  }
  x.putImageData(pixels,0,0);
  for(const [key,[sx,sy,sw,sh]] of Object.entries(inkRects)){
   const small=document.createElement('canvas');
   small.width=key==='wall'?248:key==='boss'?300:105;small.height=Math.round(sh*small.width/sw);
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
function mist(t,w,h,intensity){
 if(settings.quality==='low')return;
 ctx.save();ctx.globalCompositeOperation='screen';
 if(!inkArt.cloud){
  const cloud=document.createElement('canvas');cloud.width=384;cloud.height=96;
  const c=cloud.getContext('2d');c.scale(4,1);
  for(let i=0;i<30;i++){
   const x=21+i*1.9,y=45+10*Math.sin(i*.44)+8*Math.cos(i*3);
   const gradient=c.createRadialGradient(x,y,0,x,y,16+i%9);
   gradient.addColorStop(0,'#aecfbe29');gradient.addColorStop(1,'#7aa09800');
   c.fillStyle=gradient;c.fillRect(0,0,96,96)
  }
  inkArt.cloud=cloud
 }
 const count=settings.quality==='high'?12:7;
 for(let i=0;i<count;i++){
  const speed=.013+.004*(i%4),x=w*((t*speed+i*.618)%2-1);
  const y=h*(.04+(.13*i)%1+.045*Math.sin(t*.22+i));
  ctx.globalAlpha=intensity*(.55+.2*Math.sin(t*.25+i));
  ctx.drawImage(inkArt.cloud,x,y-h*.12,w,h*.24)
 }
 ctx.restore()
}
function beacon(x,y,w,t){
 const theta=Math.sin(.32*t);
 ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='screen';
 const len=w*.61;
 ctx.rotate(Math.PI+theta*.32);
 const light=ctx.createLinearGradient(0,0,len,0);
 light.addColorStop(0,'#fffde2a6');light.addColorStop(.22,'#cfffe531');light.addColorStop(1,'#bae4d000');
 ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(0,-1);ctx.lineTo(len,-len*.10);ctx.lineTo(len,len*.1);ctx.lineTo(0,1);ctx.fill();
 ctx.restore();inkGlow(x,y,w*.052,.32+.16*theta)
}
function inkTitle(t){
 ctx.save();ctx.fillStyle='#030e0e';ctx.fillRect(0,0,vw,vh);
 const bg=inkArt.title;
 if(bg){
  const portrait=vw/vh<1.08,r=Math.max(vw/bg.width,vh*(portrait?.65:1)/bg.height);
  const w=r*bg.width,h=r*bg.height;
  const left=portrait?Math.min(0,Math.max(vw-w,vw*.5-w*.708)):(vw-w)*.66;
  const top=portrait?-h*.05:(vh-h)*.44;
  ctx.drawImage(bg,left,top,w,h);
  beacon(left+w*.708,top+h*.213,w,t);
  mist(t,vw,vh,.31);
  if(settings.quality!=='low'){
   ctx.strokeStyle='#cde9d523';ctx.lineWidth=1;ctx.beginPath();
   for(let i=0;i<146;i++){
    const x=((i*.618-t*.08)%1+1)%1*vw,y=((i*.39+t*(.38+i%4*.06))%1)*vh;
    ctx.moveTo(x,y);ctx.lineTo(x-3,y+8+i%7)
   }
   ctx.stroke()
  }
 }
 ctx.restore()
}
function inkArena(){
 const t=game.t,stress=1-sanityPct(game)/100;
 ctx.drawImage(inkArt.deck,0,0,W,H);
 ctx.save();
 if(stress>.32&&inkArt.boss){
  ctx.globalAlpha=(stress-.32)*.37;
  for(let i=0;i<4;i++){
   const x=i%2?W-10:10,y=220+430*Math.floor(i/2)+Math.sin(t*.26+i)*44;
   ctx.save();ctx.translate(x,y);ctx.rotate(t*.07+i);stamp('boss',0,0,390,390);ctx.restore()
  }
 }
 ctx.restore();
 mist(t,W,H,.18+.36*stress);
 for(const [i,b] of walls.entries()){
  ctx.save();ctx.translate(b.x+b.w/2,b.y+b.h/2);
  if(b.h>b.w)ctx.rotate(Math.PI/2);
  const w=Math.max(b.w,b.h),h=Math.min(b.w,b.h);
  ctx.shadowColor='#010807bc';ctx.shadowBlur=7;ctx.shadowOffsetY=6;
  if(i%2)ctx.scale(-1,1);
  stamp('wall',0,0,w+5,h+14);ctx.restore()
 }
 const p=game.p;
 if(settings.quality!=='low'){
  ctx.save();
  for(let i=0;i<3;i++){
   const f=(t*.85+i/3)%1;
   ctx.strokeStyle='rgba(181,230,209,'+(.39*(1-f))+')';
   ctx.beginPath();ctx.ellipse(p.x,p.y+18,9+f*(game.moving?44:25),5+f*13,0,0,Math.PI*2);ctx.stroke()
  }
  ctx.restore()
 }
}
function inkGlow(x,y,r,alpha){
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha;
 const grad=ctx.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'#abeada');grad.addColorStop(1,'#93dbbd00');
 ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore()
}
function inkActor(o,hero){
 ctx.save();ctx.translate(Math.round(o.x),Math.round(o.y));
 const s=hero?66:o.special==='charger'?62:o.special?48:o.fast?48:58;
 ctx.fillStyle='#08070aca';ctx.beginPath();ctx.ellipse(0,s*.34,s*.42,5,0,0,7);ctx.fill();
 if(hero){
  inkGlow(0,0,56,.44);
  ctx.strokeStyle='#f6e3abbb';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.ellipse(0,19,18,6,0,0,Math.PI*2);ctx.stroke()
 }
 if(o.special){
  const charge=o.special==='charger';
  ctx.strokeStyle=charge?'#feb471':'#a4eebb';ctx.lineWidth=2;
  ctx.beginPath();ctx.ellipse(0,12,s*.43,s*.2,0,0,7);ctx.stroke();
  ctx.fillStyle=ctx.strokeStyle;ctx.font='bold 18px monospace';ctx.textAlign='center';ctx.fillText(charge?'»':'✦',0,-s*.42)
 }
 if(hero&&game?.accepted){
  inkGlow(0,0,45,.85);stamp('boss',0,0,70,68)
 }
 if(Math.cos(o.dir||0)<0)ctx.scale(-1,1);
 const motion=game&&(!hero||game.moving)?Math.sin(game.t*14+o.x*.02)*1.6:0;
 ctx.translate(0,motion);
 if(hero)ctx.rotate(Math.sin(o.dir||0)*.32);
 stamp(hero?'hero':'hound',0,0,s,hero?s*.96:s*.67);
 if(hero)inkGlow(-14,2,16,.62);if(o.hit>0)inkGlow(0,0,s*.65,.75);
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
const inkRects={hero:[12,15,482,468],hound:[505,69,490,370],boss:[2,500,493,494],wall:[503,643,494,233]};
if(typeof Image!=='undefined'){
 loadInk('deck','tide.webp');loadInk('title','lighthouse.webp');loadInk('atlas','drowned.webp')
}
