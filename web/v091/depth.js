'use strict';
const tau=Math.PI*2;
const sat=x=>clamp(x,0,1);
const deckPath=new Path2D();
for(const [x,y] of deckOutline)deckPath.lineTo(x,y);
deckPath.closePath();
function beam(x,y,X,Y,w,color){
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()
}
function discAt(x,y,r,color){
 ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()
}
// Steel ribs and a rotating impeller sit on different planes under the central grating.
function well(t,mx,my){
 ctx.save();ctx.translate(1096,513);ctx.scale(1,.46);
 ctx.beginPath();ctx.arc(0,0,172,0,tau);ctx.clip();
 discAt(0,0,175,'#070e0e');
 ctx.save();ctx.translate((mx-1096)*.09,25+(my-513)*.13);
 const g=ctx.createRadialGradient(0,0,30,0,0,190);
 g.addColorStop(0,'#b4e4c3');g.addColorStop(.68,'#4a7e68');g.addColorStop(1,'#020707');
 discAt(0,0,190,g);
 ctx.rotate(-t*.55);
 for(let i=0;i<10;i++){
  ctx.rotate(tau/10);ctx.beginPath();ctx.moveTo(18,0);ctx.quadraticCurveTo(106,-56,180,-12);
  ctx.lineTo(176,61);ctx.quadraticCurveTo(107,9,18,14);ctx.closePath();
  ctx.fillStyle='#101919';ctx.fill();ctx.strokeStyle='#51605b';ctx.lineWidth=3;ctx.stroke()
 }
 discAt(0,0,40,'#151d1b');discAt(0,0,28,'#303b34');ctx.restore();
 const shade=ctx.createRadialGradient(0,0,65,0,0,174);
 shade.addColorStop(0,'#02040440');shade.addColorStop(1,'#000405ca');discAt(0,0,173,shade);
 for(let x=-168;x<170;x+=12){
  beam(x,-175,x,175,4,'#101514');beam(x-2,-175,x-2,175,1,'#697369')
 }
 for(let i=0;i<8;i++){
  ctx.rotate(tau/8);beam(0,0,172,0,11,'#121818');beam(0,-4,172,-4,2,'#64655a')
 }
 for(const r of [165,101,46]){
  ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.lineWidth=11;ctx.strokeStyle='#131915';ctx.stroke();
  ctx.lineWidth=2;ctx.strokeStyle='#777362';ctx.stroke()
 }
 discAt(0,0,42,'#252a24');discAt(0,0,28,'#151914');discAt(0,0,18,'#473f31');
 for(let i=0;i<24;i++){ctx.rotate(tau/24);discAt(165,0,4,'#080d0c');discAt(165,-2,2.7,'#928571')}
 // Reintroduce the photographed steel surface and uneven patina over the moving machinery.
 if(inkArt.deck){
  ctx.save();ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=.72;
  ctx.drawImage(inkArt.deck,inkArt.deck.width*.40,inkArt.deck.height*.37,inkArt.deck.width*.25,inkArt.deck.height*.24,-172,-172,344,344);
  ctx.restore()
 }
 const rim=ctx.createRadialGradient(0,0,143,0,0,172);
 rim.addColorStop(0,'#01090800');rim.addColorStop(.65,'#03080555');rim.addColorStop(1,'#1818159c');
 discAt(0,0,172,rim);
 ctx.restore()
}
// A moving inspection light, with the shadow projected away from its source.
function deckLight(t,p){
 const a=game.anomaly,lit=a&&dist(a,p)<325;
 const light=lit?a:{x:900+Math.sin(t*.48)*430,y:205};
 ctx.save();ctx.clip(deckPath);
 if(settings.quality!=='low'){
  ctx.save();ctx.translate(light.x,light.y);ctx.rotate(.38+Math.sin(t*.48)*.33);
  ctx.scale(.39,1);inkGlow(0,310,458,.13);ctx.restore()
 }
 for(const o of [p,...fixtures]){
  const hero=o===p,angle=Math.atan2(o.y-light.y,o.x-light.x);
  const len=(hero?54:o.h*.68)*(lit?1.14:.85),r=hero?13:o.r*.87;
  ctx.save();ctx.translate(o.x,o.y+(hero?23:1));ctx.rotate(angle);
  const g=ctx.createLinearGradient(0,0,len,0);g.addColorStop(0,'#020506ac');g.addColorStop(1,'#00030100');
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(len,-r*1.45);ctx.lineTo(len,r*1.45);ctx.lineTo(0,r);ctx.fill();ctx.restore()
 }
 ctx.restore()
}
function rail(points,mx,my){
 const top=(x,y)=>[x+(x-mx)*.046,y-44+(y-my)*.044];
 let last;
 for(let j=1;j<points.length;j++){
  const [x,y]=points[j-1],[X,Y]=points[j],n=Math.ceil(Math.hypot(X-x,Y-y)/66);
  for(let i=j===1?0:1;i<=n;i++){
   const a=x+(X-x)*i/n,b=y+(Y-y)*i/n,[u,v]=top(a,b);
   const alpha=sat((Math.hypot(a-game.p.x,b-game.p.y)-28)/85);
   ctx.globalAlpha=.24+.76*alpha;
   beam(a,b,u,v,7,'#0b100f');beam(a-2,b,u-2,v,1.7,'#766b51');
   if(last){
    const [l,m,h,k]=last;
    beam(h,k,u,v,6,'#111410');beam(h,k-2,u,v-2,1.8,'#998564');
    beam((l+h)/2,(m+k)/2,(a+u)/2,(b+v)/2,2.5,'#151916')
   }
   if(i===n||!i){discAt(u,v,5,'#3f3019');discAt(u,v,2.7,'#ffcd7d');lamp(u,v,27,.5)}
   last=[a,b,u,v]
  }
 }
 ctx.globalAlpha=1
}
function foreground(mx,my){
 ctx.save();ctx.lineCap='round';
 rail([[300,1122],[614,905],[668,839],[893,918],[942,981],[1092,1035],[1198,1126]],mx,my);
 rail([[1398,1100],[1486,969],[1430,898],[1400,813],[1422,730],[1475,674],[1570,616],[1710,580],[1836,562],[2012,554]],mx,my);
 ctx.restore()
}
function wake(g){
 if(!g.trails.length)return;
 ctx.save();ctx.clip(deckPath);
 const {x:dx,y:dy}=g.dashDir;
 for(let i=0;i<g.trails.length;i++){
  const q=g.trails[i],age=1-q.life/.4;
  for(const side of [-1,1]){
   const d=side*(5+age*(20+12*Math.sin(i*18))),x=q.x-d*dy-age*dx*18,y=q.y+20+d*dx-age*dy*18;
   ctx.globalAlpha=(1-age)*.64;
   beam(x,y,x+dx*14,y+dy*14,1.4,'#c0cdbf');
   discAt(x,y-13*Math.sin(age*Math.PI),1.5,'#fbdfad')
  }
 }
 ctx.restore()
}
function breach(scene,a,t,air){
 if(!a)return;
 const age=t-a.arm,ready=age>=0,charge=sat(1+age/1.15),rift=a.type==='rift';
 const fade=.35+.65*sat((a.until-t)*2.4),impact=ready?Math.exp(-age*5):0;
 const image=scene.textures.get('breach').getSourceImage();
 function plume(id,x,y,s,angle,alpha){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalCompositeOperation='screen';
  ctx.globalAlpha=sat(alpha*fade);
  ctx.drawImage(image,(id%2)*384,id<2?0:384,384,384,-s/2,-s/2,s,s);ctx.restore()
 }
 ctx.save();ctx.translate(a.x,a.y);
 if(!air){
  const rim=rift?'117,255,208':'255,159,65';
  const g=ctx.createRadialGradient(0,0,0,0,0,a.r+12);
  for(const [r,k] of [[0,.03],[.65,.09],[.86,.24],[a.r/(a.r+12),.54],[.92,.18],[1,0]])
   g.addColorStop(r,'rgba('+rim+','+k*(ready?.75:.92+.08*Math.cos(t*18))+')');
  discAt(0,0,a.r+12,g);
  if(!ready){
   ctx.beginPath();ctx.arc(0,0,a.r,-Math.PI/2,-Math.PI/2+tau*charge);
   ctx.strokeStyle='#e6ffe8bd';ctx.lineWidth=1.5;ctx.stroke()
  }
  const size=(ready?1:.2+charge*.73)+impact*.25;
  if(rift){
   plume(0,0,0,202*size,0,.6+.28*charge);
   plume(0,0,0,172*size,0,.18+.12*Math.sin(6*t))
  }else{
   discAt(0,0,32*size,'#030302');plume(1,0,0,215*size,-t*1.9,.92);
   plume(3,0,0,222*size,-t*1.2,.42)
  }
  if(impact)(rift?inkGlow:lamp)(0,0,152,impact*.7)
 }else{
  if(rift)plume(2,5,-20-20*charge,155+24*Math.sin(t*3),.3*Math.sin(t*2),.27*charge);
  const count=settings.quality==='low'?12:42;
  for(let i=0;i<count;i++){
   const f=(t*(.62+.07*(i%6))+i*.618)%1,j=i*2.4;
   const r=185*(1-f),theta=j+f*3.5;
   const x=rift?Math.sin(j)*60+Math.sin(6*f+j)*10:Math.cos(theta)*r;
   const y=rift?-Math.sin(j)*50-f*77:Math.sin(theta)*r;
   ctx.globalAlpha=Math.sin(f*Math.PI)*fade*charge;
   if(rift)beam(x,y,x-1,y+5,1.6,'#b1ffe4');
   else beam(x,y,x+Math.cos(theta-.9)*10,y+Math.sin(theta-.9)*10,1.6,'#ffbb70')
  }
 }
 ctx.restore()
}
