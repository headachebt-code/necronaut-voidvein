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
   small.width=key==='boss'?300:105;small.height=Math.round(sh*small.width/sw);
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
function lamp(x,y,r,alpha){
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha;
 const glow=ctx.createRadialGradient(x,y,0,x,y,r);
 glow.addColorStop(0,'#ffbc62');glow.addColorStop(.3,'#a56829');glow.addColorStop(1,'#61250000');
 ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore()
}
function inkTitle(t){
 ctx.save();ctx.fillStyle='#030805';ctx.fillRect(0,0,vw,vh);
 const bg=inkArt.title;
 if(bg){
  const portrait=vw/vh<1.08,r=Math.max(vw/bg.width,vh*(portrait?.62:1)/bg.height);
  const w=r*bg.width,h=r*bg.height;
  const left=portrait?Math.min(0,Math.max(vw-w,vw*.50-w*.713)):(vw-w)*.6;
  const top=portrait?-h*.04:(vh-h)*.42;
  ctx.drawImage(bg,left,top,w,h);
  inkGlow(left+w*.715,top+h*.236,w*.076,.17+.08*Math.sin(t*1.6));
  lamp(left+w*.411,top+h*.608,w*.029,.47+.07*Math.sin(t*7));
  mist(t,vw,vh,.21);
  if(settings.quality!=='low'){
   for(let i=0;i<80;i++){
    const x=((i*.618+t*.009)%1)*vw,y=((i*.39+t*(.009+i%4*.004))%1)*vh;
    ctx.globalAlpha=.3+.22*Math.sin(i+t);rect(x,y,i%2+1,1.5,'#f8e4b6')
   }
  }
 }
 ctx.restore()
}
function inkArena(){
 const t=game.t,stress=1-sanityPct(game)/100,boss=game.boss;
 ctx.drawImage(inkArt.deck,0,0,W,H);
 const phase=boss?.hp>0?1:!boss&&t>=240?(t-240)/10:0;
 const beat=.5+.5*Math.sin(t*(1.5+stress+phase*2));
 if(!boss||boss.hp>0){
  inkGlow(reactor.x,reactor.y,130+phase*150,.15+beat*.14+phase*.23);
  if(phase>0){
   ctx.save();ctx.translate(reactor.x,reactor.y);ctx.scale(.25+.25*beat,1);
   ctx.fillStyle='rgba(210,255,223,'+phase*.75+')';ctx.beginPath();ctx.ellipse(0,0,16,53,0,0,7);ctx.fill();ctx.restore()
  }
 }
 if(settings.quality!=='low'){
  const blink=(Math.sin(t*1.6)+Math.sin(t*5.1)*.15>.71);
  if(blink||phase)for(const q of gates)lamp(q.x,q.y,84,.24+.22*beat);
  mist(t,W,H,.18+stress*.30);
  if(stress>.5&&inkArt.boss){
   ctx.save();ctx.globalAlpha=(stress-.5)*.45;
   ctx.translate(W*.86,H*.74+40*Math.sin(t*.56));ctx.rotate(t*.12);
   stamp('boss',0,0,520,520);ctx.restore()
  }
 }
 lamp(game.p.x,game.p.y+16,106,.24+.03*Math.sin(t*8))
}
function inkGlow(x,y,r,alpha){
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha;
 const grad=ctx.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'#abeada');grad.addColorStop(1,'#93dbbd00');
 ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore()
}
function inkActor(o,hero){
 ctx.save();ctx.translate(Math.round(o.x),Math.round(o.y));
 const s=hero?66:o.special==='charger'?62:o.special?48:o.fast?52:64;
 ctx.fillStyle='#08070aca';ctx.beginPath();ctx.ellipse(0,s*(hero||o.special==='charger'?.37:.26),s*.42,5,0,0,7);ctx.fill();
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
 const heavy=o.special==='charger';stamp(hero?'hero':heavy?'charger':'hound',0,0,s,s*(hero||heavy?.93:.64));
 if(hero)lamp(-2,4,17,.70);if(o.hit>0)inkGlow(0,0,s*.65,.75);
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
const inkRects={hero:[30,30,456,427],hound:[510,106,480,307],boss:[14,507,465,471],charger:[511,520,470,433]};
if(typeof Image!=='undefined'){
 loadInk('deck','nave.webp');loadInk('title','cathedral.webp');loadInk('atlas','crew.webp')
}
