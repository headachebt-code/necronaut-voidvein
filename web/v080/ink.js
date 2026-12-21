'use strict';
const inkArt={};
function loadInk(id,url){
 const img=new Image();
 img.onload=()=>{
  const c=document.createElement('canvas'),w=c.width=img.width,h=c.height=img.height;
  const x=c.getContext('2d');x.drawImage(img,0,0);
  const pixels=x.getImageData(0,0,w,h),a=pixels.data;
  for(let i=0;i<a.length;i+=4){
   const r=a[i],g=a[i+1],b=a[i+2],red=Math.max(0,r-Math.max(g,b));
   if(id==='atlas'){
    const key=Math.max(0,g-Math.max(r,b));
    a[i+3]=255-Math.min(255,key*1.22);
   }
   const l=id==='atlas'?(Math.min(r,b)+Math.min(g,b))/2:(r*.24+g*.52+b*.24)*.84;
   a[i]=l+red*.52;a[i+1]=l+red*.20;a[i+2]=l+red*1.32
  }
  x.putImageData(pixels,0,0);
  inkArt[id]=c;
  if(id==='atlas'){
   for(const [key,[sx,sy,sw,sh]] of Object.entries(inkRects)){
    const small=document.createElement('canvas');
    small.width=key==='wall'?280:key==='boss'?260:100;small.height=Math.round(sh*small.width/sw);
    const sc=small.getContext('2d');sc.imageSmoothingQuality='high';sc.drawImage(c,sx,sy,sw,sh,0,0,small.width,small.height);
    inkArt[key]=small
   }
  }
 };
 img.src=url
}
if(typeof Image!=='undefined'){loadInk('atlas','ink.webp');loadInk('deck','deck.webp')}
const inkRects={hero:[129,96,414,410],hound:[677,98,525,401],boss:[15,640,603,584],wall:[645,823,580,223]};
function stamp(key,x,y,w,h){
 if(inkArt[key]&&w<=inkArt[key].width)ctx.drawImage(inkArt[key],x-w/2,y-h/2,w,h);
 else ctx.drawImage(inkArt.atlas,...inkRects[key],x-w/2,y-h/2,w,h)
}
function inkTitle(t){
 ctx.save();
 ctx.fillStyle='#0b0a10';ctx.fillRect(0,0,vw,vh);
 const narrow=vw<790,X=narrow?vw*.52:vw*.737,Y=narrow?vh*.23:vh*.5,S=Math.min(vh*.91,vw*(narrow?1.23:.56));
 if(inkArt.deck){
  ctx.globalAlpha=.32;ctx.drawImage(inkArt.deck,-vw*.09,-vh*.1,vw*1.18,vh*1.2);ctx.globalAlpha=1
 }
 ctx.translate(X,Y);
 const glow=ctx.createRadialGradient(0,0,0,0,0,S*.65);
 glow.addColorStop(0,'#f2edf9');glow.addColorStop(.52,'#a9a2b4');glow.addColorStop(1,'#1a122500');
 ctx.fillStyle=glow;ctx.fillRect(-S,-S,S*2,S*2);
 ctx.strokeStyle='#a37aff';ctx.lineWidth=1.5;
 for(const r of [.32,.385,.401]){
  ctx.beginPath();ctx.arc(0,0,S*r,0,Math.PI*2);ctx.stroke()
 }
 for(let i=0;i<135;i++){
  const a=i*2.4,d=S*(.26+.4*((i*373)%101)/101);
  const x=Math.cos(a)*d,y=Math.sin(a)*d;
  ctx.fillStyle=i%4?'#ece8ff':'#8545fb';ctx.fillRect(x,y,i%5+1,1.6)
 }
 if(inkArt.atlas){
  ctx.rotate(.022*Math.sin(t*.54));stamp('boss',0,0,S,S*.97);
  inkGlow(0,.017*S,.15*S,.42+Math.sin(t*2)*.14)
 }
 ctx.restore()
}
function inkGlow(x,y,r,alpha){
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha;
 const grad=ctx.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'#b074ff');grad.addColorStop(1,'#7434ff00');
 ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore()
}
function inkActor(o,hero){
 ctx.save();ctx.translate(Math.round(o.x),Math.round(o.y));
 const s=hero?49:o.special==='charger'?62:o.special?48:o.fast?41:50;
 ctx.fillStyle='#08070aca';ctx.beginPath();ctx.ellipse(0,s*.34,s*.42,5,0,0,7);ctx.fill();
 if(o.special){
  const charge=o.special==='charger';
  ctx.strokeStyle=charge?'#26093b':'#f8eeff';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,6,s*.51,s*.37,0,0,7);ctx.stroke();
  ctx.fillStyle=charge?'#6012ce':'#c3a7ff';ctx.fill();
  ctx.fillStyle=charge?'#fff':'#1a0b23';ctx.font='bold 16px monospace';ctx.textAlign='center';ctx.fillText(charge?'»':'✦',0,-s*.42)
 }
 if(hero&&game?.accepted){
  inkGlow(0,0,45,.85);stamp('boss',0,0,70,68)
 }
 if(Math.cos(o.dir||0)<0)ctx.scale(-1,1);
 const motion=game&&(!hero||game.moving)?Math.sin(game.t*14+o.x*.02)*1.6:0;
 ctx.translate(0,motion);
 if(hero)ctx.rotate(Math.sin(o.dir||0)*.32);
 stamp(hero?'hero':'hound',0,0,s,hero?s:s*.76);
 if(o.hit>0)inkGlow(0,0,s*.65,.75);
 ctx.restore()
}
function inkArena(){
 ctx.drawImage(inkArt.deck,0,0,W,H);
 ctx.save();ctx.font='italic 900 58px sans-serif';ctx.fillStyle='#15121972';ctx.fillText('07',52,465);
 for(const b of walls){
  ctx.save();ctx.translate(b.x+b.w/2,b.y+b.h/2);
  if(b.h>b.w)ctx.rotate(Math.PI/2);
  const w=Math.max(b.w,b.h),h=Math.min(b.w,b.h);
  ctx.fillStyle='#090810ac';ctx.beginPath();ctx.ellipse(3,h*.34,w*.49,h*.29,0,0,7);ctx.fill();stamp('wall',0,0,w+4,h+7);ctx.restore()
 }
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
