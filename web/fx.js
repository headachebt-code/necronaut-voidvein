'use strict';
// Hand-pixelled combat atlas. No interpolated tracer strokes.
const FX={
 warning:['  +     ','  ##    ','   ##   ','    ##  ','     #@@','    ##  ','   ##   ','  ##    ','  +     '],
 rail:['   ...      ','  .+++..    ','--++++++##. ','--++#####@@#','--++++++##. ','  .+++..    ','   ...      '],
 voidrail:['   ...      ','  .+++..    ','--++++++##. ','--++#####@@#','--++++++##. ','  .+++..    ','   ...      '],
 pellet:[' .++. ','-+##+.','-+#@#+','-+##+.',' .++. '],
 bone:['  ..    ',' .++..  ','-+####. ','-+###@@#',' .++..  ','  ..    '],
 spit:['  .++.  ',' .+##+. ','-+####+.','-+##@@#+','-+####+.',' .+##+. ','  .++.  '],
 blade:['       ..','      .+#','    .+##@','  .+##@# ',' .+##@#  ','-+##+#   ','-++#.    ',' -+.     ',' .       '],
 disc:['   ....   ','  .++++.  ',' .+####+. ',' .##--##+.','.+#-@@-#+.','.+#-@@-#+.','. +#--#+ .',' .+####+. ','  .++++.  ','   ....   '],
 flash:['      .   .  ','    .+  .+   ','  .+##+++.   ','-+##@@@@###. ','-+##@@@@#####','-+##@@@@###. ','  .+##+++.   ','    .+  .+   ','      .   .  '],
 spark:['   +  .  ',' . # +   ','  +#+    ','-##@##+..','  +#+    ',' . # +   ','   +  .  '],
 smoke:['  ....  ',' .++++. ',' .+##++.','.++###+.','.++##++.',' .++++. ','  ....  '],
 flame:['    ..  ','  .+##. ',' .+####.','.++##@@#','.++++###',' .+++++.','  .+++. ','   ..   '],
 shard:['    .   ','   .+   ','  .+#.  ',' .+##.  ','-+##@#  ','-+#@#.  ',' .++.   ','  ..    ']
};
const palettes={
 venom:['#1c473d','#337e69','#69c3ac','#aff4d8','#f3fff1'],
 acid:['#3c3b16','#7c7929','#b7b94d','#e5ed87','#ffffca'],danger:['#49251d','#a34b2e','#e38550','#ffbc82','#fff0bb'],
 rail:['#243a38','#477c83','#83cbd1','#d5ece4','#fffbea'],voidrail:['#203c31','#4e9972','#91e8ab','#d6ffe4','#ffffff'],
 pellet:['#533624','#a36b38','#e7ad63','#f9d898','#fff9d4'],bone:['#583a38','#9b786b','#ddbc9b','#f0ddbc','#fff9df'],
 spit:['#342b20','#79532b','#d17c38','#fbc47a','#fff1b2'],blade:['#243438','#70898a','#aabfb6','#dfe8d8','#ffffe7'],
 disc:['#233e39','#456762','#84b7a8','#c7e6d1','#ffffe4'],flash:['#583722','#b57335','#e4a757','#ffe5a2','#ffffff'],
 spark:['#503e28','#ad7c45','#e3ac6a','#ffe0b0','#fff9db'],smoke:['#222c2a','#37413d','#575746','#8d8261','#c3b38c'],
 flame:['#6a2923','#bf4931','#e8833a','#ffca6c','#fff3bd'],shard:['#352c46','#6f527f','#bc9cd1','#efd0e7','#fff3ef'],
 arc:['#15383e','#35777d','#77cdd6','#c0f3ef','#ffffff']
};
const fxAtlas=new Map();
function fxSprite(key,x,y,size,a=0,pal=key,alpha=1,pen=ctx){
 const id=key+':'+pal;let art=fxAtlas.get(id);
 if(!art){const rows=FX[key],c=document.createElement('canvas');c.width=Math.max(...rows.map(r=>r.length));c.height=rows.length;const p=c.getContext('2d'),colors=palettes[pal]||palettes[key];
  rows.forEach((row,j)=>[...row].forEach((ch,i)=>{const v='-.+#@'.indexOf(ch);if(v!==-1){p.fillStyle=colors[v];p.fillRect(i,j,1,1)}}));art=c;fxAtlas.set(id,c)
 }
 pen.save();pen.imageSmoothingEnabled=false;pen.globalAlpha*=alpha;pen.translate(Math.round(x),Math.round(y));pen.rotate(a);
 const w=art.width*size,h=art.height*size;pen.drawImage(art,-w/2,-h/2,w,h);pen.restore()
}
function pixelRing(x,y,r,c,alpha=1,thick=3,phase=0,pen=ctx){
 if(r<2)return;pen.save();pen.globalAlpha*=alpha;pen.fillStyle=c;
 const n=Math.max(12,Math.ceil(2*Math.PI*r/3.2));for(let i=0;i<n;i++){
  const a=i/n*Math.PI*2+phase;
  pen.fillRect(Math.round((x+Math.cos(a)*r)/2)*2,Math.round((y+Math.sin(a)*r)/2)*2,thick,thick)
 }
 pen.restore()
}
function drawPulseRings(g){
 for(const r of g.rings){
  const f=1-r.life/.45,rad=(r.r||115)*f;
  pixelRing(r.x,r.y,rad,'#529488',1-f,6);
  pixelRing(r.x,r.y,rad-5,'#b5e7d7',1-f,3);
  for(let i=0;i<12;i++){let a=i*Math.PI/6+f*.3;fxSprite('spark',r.x+Math.cos(a)*rad,r.y+Math.sin(a)*rad,1.2,a,'arc',1-f)}
 }
}
function electric(x,y,tx,ty,phase,alpha){
 const dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy),n=Math.max(2,Math.ceil(len/14)),angle=Math.atan2(dy,dx);
 const pts=[];for(let i=0;i<=n;i++){let f=i/n,off=(i===0||i===n)?0:Math.sin(i*19+phase)*9;pts.push([x+dx*f-Math.sin(angle)*off,y+dy*f+Math.cos(angle)*off])}
 ctx.save();ctx.globalAlpha*=alpha;
 for(let j=1;j<pts.length;j++){
  const [a,b]=pts[j-1],[c,d]=pts[j],m=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/2.5));
  for(let i=0;i<=m;i++){const xx=Math.round((a+(c-a)*i/m)/2)*2,yy=Math.round((b+(d-b)*i/m)/2)*2;rect(xx-3,yy-3,7,7,'#21575c');rect(xx-1,yy-1,3,3,'#a7ede6')}
 }ctx.restore()
}
function drawExtras(g){
 for(const q of orbit(g)){fxSprite('blade',q.x,q.y-11,3,q.a+Math.PI/2,evolved(g,'blades')?'voidrail':'blade');
  fxSprite('blade',g.p.x+84*Math.cos(q.a-.23),g.p.y+84*Math.sin(q.a-.23)-11,2,q.a+1.3,'disc',.28)}
 for(const d of g.discs){fxSprite('disc',d.x,d.y-17,3,g.t*14);fxSprite('disc',d.x,d.y-17,1.3,-g.t*12,'voidrail')}
 for(const a of g.arcs){const alpha=a.life/.22;electric(a.x,a.y-20,a.tx,a.ty-15,Math.floor(g.t*28),alpha);fxSprite('spark',a.tx,a.ty-15,2.6,g.t*7,'arc',alpha)}
 for(const f of g.effects){
  if(f.k==='lash'){drawMutantLash(f,g.t);continue}
  if(f.k==='flame'){
   const life=(f.until-g.t)/.23,age=1-life;
   for(let i=0;i<30;i++){
    const j=(i*.618+age*.9)%1,angle=f.a+Math.sin(i*53)*.36*j,r=20+(f.range-20)*j,x=f.x+Math.cos(angle)*r,y=f.y-20+Math.sin(angle)*r;
    if(clearPath(f,{x,y:y+20},2))fxSprite('flame',x,y,1.3+j*2.1,angle+Math.sin(i)*.6,f.evo?'voidrail':'flame',Math.min(1,life*3)*(.9-j*.3))
   }
  }else{
   const life=(f.until-g.t)/.36,u=Math.min(1,(1-life)*4),dx=f.tx-f.x,dy=f.ty-f.y,len=Math.hypot(dx,dy),a=Math.atan2(dy,dx),n=Math.ceil(len/8);
   for(let i=0;i<=n*u;i++){const j=i/n,off=Math.sin(j*8-g.t*18)*14*Math.sin(j*Math.PI),x=f.x+dx*j-Math.sin(a)*off,y=f.y+dy*j+Math.cos(a)*off-15;
    fxSprite('shard',x,y,Math.max(.8,2.5-j*1.35),a+1.4,'shard',Math.min(1,life*3))}
  }
 }
}
function projectiles(){
 const g=game;
 for(const b of g.hostileShots){let a=Math.atan2(b.vy,b.vx);const pal=b.kind==='acid'?'acid':b.kind==='void'?'shard':'spit';fxSprite('spit',b.x,b.y-13,3,a,pal);fxSprite('smoke',b.x-Math.cos(a)*12,b.y-13-Math.sin(a)*12,1.6,a,pal,.55)}
 drawExtras(g);
 for(const b of g.shots){
  const a=Math.atan2(b.vy,b.vx),key=b.pellet?(b.pierce?'bone':'pellet'):(b.pierce?'voidrail':'rail');
  fxSprite(key,b.x,b.y-30,b.pellet?1.65:2.3,a);
  if(!b.pellet){fxSprite(key,b.x-Math.cos(a)*15,b.y-30-Math.sin(a)*15,1.55,a,key,.3)}
 }
 for(const f of g.flashes){
  const u=(g.t-f.at)/f.life,shot=f.kind==='shotgun',pal=f.evo?'voidrail':'flash';
  if(u<.65)fxSprite('flash',f.x,f.y,(shot?4.5:3)*(1-u*.65),f.a,pal,1-u);
  fxSprite('smoke',f.x+Math.cos(f.a)*22*u,f.y+Math.sin(f.a)*22*u,1+u*4,f.a,'smoke',u*(1-u)*1.2);
 }
 for(const f of g.impacts){
  const u=(g.t-f.at)/f.life,pal=f.kind==='coil'?'arc':f.kind==='abyss'?'shard':f.kind==='flame'?'flame':'spark';
  if(u<.8)fxSprite('spark',f.x,f.y,(f.kind==='shotgun'?3:2)*(1+u*.5),f.angle,pal,1-u);
  for(let i=0;i<4;i++){const a=f.angle+(i-1.5)*.55,rad=u*(12+i*4);rect(f.x+Math.cos(a)*rad,f.y+Math.sin(a)*rad,2,2,f.color)}
 }
 for(const e of g.enemies)if(e.stunUntil>g.t){const t=g.t;for(let i=0;i<3;i++){let a=t*11+i*2.1;fxSprite('spark',e.x+Math.cos(a)*14,e.y-25+Math.sin(a)*7,1.4,a,'arc',.85)}}
 for(const a of g.particles){ctx.globalAlpha=Math.min(1,a.life*3);rect(a.x,a.y,3,3,a.color)}ctx.globalAlpha=1;
}

// Filled, textured collision footprints: the entire marked area is unsafe.
function drawEnemyWarning(e,g){
 const f=clamp(1-e.wind/(e.windTotal|| (e.special==='charger'?.75:.68)),0,1),charge=e.special==='charger'||e.kind==='shellback';
 const pal=charge?'danger':'acid',edge=charge?'#ee9862':'#d8df79',base=charge?'#93452d':'#7d842d';
 for(const {a,dx,dy,start,length,r} of enemyAttackPaths(e,g)){
  if(length<=start)continue;
  const reach=length-start,radius=r+R;
  ctx.save();ctx.translate(e.x+dx*start,e.y+dy*start);ctx.rotate(a);
  // Flat-ended warning lane stops at obstructions rather than painting through machinery.
  ctx.beginPath();ctx.rect(0,-radius,reach,radius*2);ctx.clip();
  ctx.globalAlpha=.30+f*.20;ctx.fillStyle=base;ctx.fillRect(0,-radius,reach,radius*2);
  ctx.globalAlpha=.9;ctx.fillStyle='#241e1b';ctx.fillRect(0,-radius,reach,5);ctx.fillRect(0,radius-5,reach,5);
  ctx.globalAlpha=.85+f*.15;ctx.fillStyle=edge;ctx.fillRect(0,-radius+2,reach,2);ctx.fillRect(0,radius-4,reach,2);ctx.fillRect(reach-3,-radius,3,radius*2);
  for(let d=10;d<reach;d+=charge?45:55){
   if(charge){fxSprite('warning',d,0,3.2,0,pal,.72+f*.28);
    for(const side of [-1,1])fxSprite('shard',d-8,side*(radius-8),1.5,.95,pal,.8)
   }else{fxSprite('spit',d,0,1.55+f*.45,0,pal,.85+f*.15);fxSprite('spark',d-7,radius*.36,1.1,0,pal,.75)}
  }
  ctx.restore()
 }
}
// The true attack is solid and bright; the decoy is translucent and lacks a boundary.
function drawBestiaryWarning(e,g){
 const f=clamp(1-e.wind/(e.windTotal||1),0,1),leech=e.kind==='leech';
 const marks=leech?[{x:e.x,y:e.y,r:e.attackRadius,fake:false}]:e.mirages??[];
 for(const q of marks){
  const r=q.r+R,pal=leech?'venom':'shard',color=leech?'#9aead0':'#d7a6ef';
  if(q.fake){
   for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9+f*.5;
    fxSprite('smoke',q.x+Math.cos(a)*r*.72,q.y+Math.sin(a)*r*.72,3,a,'shard',.38);
   }
   fxSprite('shard',q.x,q.y,3,0,'shard',.4);
   continue;
  }
  ctx.save();ctx.globalAlpha=.28+f*.19;ctx.fillStyle=leech?'#287c66':'#77519c';
  ctx.beginPath();ctx.arc(q.x,q.y,r,0,Math.PI*2);ctx.fill();ctx.restore();
  pixelRing(q.x,q.y,r-2,'#18252a',.95,6);
  pixelRing(q.x,q.y,r-2,color,.95,3);
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5;
   fxSprite('shard',q.x+Math.cos(a)*r*.79,q.y+Math.sin(a)*r*.79,2,a+Math.PI/2,pal,.65+f*.35);
  }
  fxSprite('spark',q.x,q.y,2.7+f*2,0,pal,.9);
 }
}
function drawShellGuard(e,g){
 if(e.stunUntil>g.t)return;
 const r=e.r+R+5,dir=e.dir||0,hit=e.guardUntil>g.t;
 ctx.save();ctx.globalAlpha=hit?1:.72;
 for(let i=0;i<=26;i++){
  const a=dir-1.22+i*2.44/26,x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;
  rect(x-2,y-2,5,5,'#1f2c33');rect(x-1,y-1,3,3,hit?'#e2fbff':'#89aebd')
 }
 if(e.state==='recover'){
  const x=e.x-Math.cos(dir)*r,y=e.y-Math.sin(dir)*r;
  fxSprite('spark',x,y,2.5,dir,'danger',.95);
  for(let i=-2;i<=2;i++){const a=dir+Math.PI+i*.23;fxSprite('shard',e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,1.4,a,'danger',.9)}
 }
 ctx.restore();
}
function enemyChargeBody(e,t){
 const wind=e.state==='windup',charge=e.state==='charge',recent=t-(e.attackAt??-10)<.23;
 if(e.elder||!e.special||(!wind&&!charge&&!recent))return;
 if(e.kind==='leech'||e.kind==='whisperer'){
  if(wind){
   const f=clamp(1-e.wind/(e.windTotal||1),0,1),leech=e.kind==='leech',pal=leech?'venom':'shard',y=e.y-(leech?19:34);
   fxSprite('spark',e.x,y,2.4+f*2,0,pal,1);
   tileLight(e.x,y,40+f*15,leech?'#80d9bb':'#c48bea',.4+f*.25);
  }
  return;
 }
 const a=e.attackDir||0,dx=Math.cos(a),dy=Math.sin(a);
 const x=e.x+dx*(e.special==='charger'?14:18),y=e.y+dy*14-15;
 if(wind){
  const f=clamp(1-e.wind/(e.windTotal||.7),0,1);
  const palette=e.special==='charger'?'danger':'acid';
  fxSprite('spark',e.x,e.y-(e.special==='charger'?52:40),2.5+f*.6,0,palette,1);
  if(e.special==='spitter')fxSprite('spit',x,y,2.4+f*1.7,a,'acid',1);
  else for(let k=0;k<3;k++)fxSprite('spark',x-dy*(k-1)*15,y+dx*(k-1)*15,1.7+f*1.9,a+Math.sin(k)*.4,palette,.85+f*.15);
  tileLight(x,y,45+f*19,e.special==='charger'?'#ce8150':'#c7cf63',.35+f*.38)
 }else if(charge){
  for(let k=0;k<4;k++)fxSprite('smoke',e.x-dx*(24+k*12),e.y-dy*(24+k*12)+7,2.4+k*.3,a,'smoke',.64-k*.12)
 }else{
  const f=1-(t-e.attackAt)/.23;fxSprite('flash',x,y,2.1,a,e.special==='spitter'?'acid':'danger',f)
 }
}
function drawBossCast(b,t){
 for(const q of b.marks??[])drawVoidMark({...q,r:q.r+R},t,true);
 for(const q of b.lanes??[]){
  const f=clamp(1-q.left/q.total,0,1),r=q.r+R;
  ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a);
  ctx.fillStyle='#7b4b9e';ctx.globalAlpha=.36+f*.24;ctx.fillRect(0,-r,q.length,r*2);
  ctx.globalAlpha=.95;ctx.fillStyle='#d9aeef';ctx.fillRect(0,-r,q.length,3);ctx.fillRect(0,r-3,q.length,3);ctx.fillRect(q.length-3,-r,3,r*2);
  for(let d=20;d<q.length;d+=45)fxSprite('warning',d,0,3.5,0,'shard',.7+f*.3);
  ctx.restore()
 }
 for(const q of b.beamFx??[]){
  const u=clamp(1-(t-q.at)/.23,0,1);
  ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a);ctx.globalAlpha=u*.52;
  ctx.fillStyle='#c084e3';ctx.fillRect(0,-q.r*u,q.length,2*q.r*u);ctx.restore();
  electric(q.x,q.y,q.x+q.dx*q.length,q.y+q.dy*q.length,Math.floor(t*32),u)
 }
 if(b.volley){
  const v=b.volley,f=clamp(1-v.left/v.total,0,1);
  pixelRing(b.x,b.y,65+18*f,'#dcb9f2',.65+f*.3,4);
  for(let j=0;j<v.count;j++){
   if(v.gaps&&j%4===2)continue;
   const a=v.a+(v.fan?(j-(v.count-1)/2)*.23:j*2*Math.PI/v.count);
   fxSprite('spit',b.x+Math.cos(a)*(65+18*f),b.y+Math.sin(a)*(65+18*f),2,a,'shard',.85)
  }
 }
}
function bossBodyFx(b,t){
 const y=b.y-(b.elder?33:25),recover=b.recoverUntil>t,cast=b.marks?.length||b.lanes?.length||b.volley;
 if(recover){fxSprite('spark',b.x,y,3.8,0,'venom',.93);tileLight(b.x,y,91,'#86dabb',.40)}
 else if(cast){fxSprite('spark',b.x,y,3.5,t,'shard',.9);tileLight(b.x,y,92,'#b67adb',.35)}
 if(b.mini){
  const w=92,by=b.y-85;
  rect(b.x-w/2-2,by-2,w+4,10,'#0b0e12');rect(b.x-w/2,by,w,6,'#37263c');
  rect(b.x-w/2,by,w*b.hp/b.max,6,recover?'#9ce5cf':'#d0a4e4');
 }
}
function drawVoidMark(q,t,elder,pen=ctx){
 const total=q.total??(elder?.95:1),f=clamp(1-q.left/total,0,1),r=q.r,pal=elder?'spit':'shard',color=elder?'#e9a369':'#c5addc';
 pen.save();pen.translate(q.x,q.y);
 pen.fillStyle=elder?'#9a482b75':'#744a9175';pen.beginPath();pen.arc(0,0,r,0,7);pen.fill();
 // Solid pixel rim, then broken chitin texture. Exact attack radius.
 pixelRing(0,0,r-2,'#211b23',.95,6,0,pen);pixelRing(0,0,r-2,color,.9,3,0,pen);
 const count=Math.ceil(r*.58);
 for(let i=0;i<count;i++){
  const a=i/count*Math.PI*2,s=1.2+Math.sin(i*47)*.38;
  fxSprite('shard',Math.cos(a)*r,Math.sin(a)*r,s,a+Math.PI/2,pal,.68+f*.32,pen)
 }
 for(let i=0;i<7;i++){
  const a=i*Math.PI*2/7+.3*Math.sin(i*23),len=r*(.36+f*.62);
  for(let j=1;j<=7;j++){
   const u=j/7,off=Math.sin(j*2+i*12)*9*u,x=Math.cos(a)*len*u-Math.sin(a)*off,y=Math.sin(a)*len*u+Math.cos(a)*off;
   fxSprite('shard',x,y,1.1+f*.7,a+.3,pal,.6+f*.4,pen)
  }
 }
 fxSprite('spark',0,0,2+f*3.6,t*1.5,pal,.45+f*.55,pen);
 if(f>.67)tileLight(0,0,r, color, .32*(f-.67)/.33,pen);
 pen.restore()
}
// Separate organic tentacle from the normal weapon: thick roots, visible segments,
// hook-shaped tip, a rapid extension and retraction.
function drawMutantLash(f,t){
 const u=clamp((t-f.at)/.38,0,1);
 const reach=u<.30?u/.30:u>.63?(1-u)/.37:1;
 const dx=f.tx-f.x,dy=f.ty-f.y,len=Math.hypot(dx,dy),a=Math.atan2(dy,dx),n=Math.max(6,Math.ceil(len*reach/5));
 for(let j=0;j<=n;j++){
  const p=j/n*reach,off=Math.sin(p*Math.PI)*Math.sin(p*5.4-u*7)*20,x=f.x+dx*p-Math.sin(a)*off,y=f.y-24+dy*p+Math.cos(a)*off;
  const width=3.8-p*2.4;
  fxSprite('shard',x,y,width,a+Math.PI/2,'shard',.98);
  if(j%3===0)fxSprite('shard',x,y-2,width*.49,a+Math.PI/2,'voidrail',.8)
 }
 if(reach>.05)fxSprite('blade',f.x+dx*reach,f.y+dy*reach-24,2.7,a+Math.PI*.8,'shard');
}
function mutantEmergence(g){
 const f=(g.t-(g.changedAt??-10))/1.05;if(f<0||f>1)return;
 const p=g.p;pixelRing(p.x,p.y,25+65*f,'#d090d5',(1-f)*.8,3);
 for(let i=0;i<18;i++){const a=i*2.39+f*3,d=12+f*52;fxSprite('shard',p.x+Math.cos(a)*d,p.y+Math.sin(a)*d-16,1.5+f,a,'shard',1-f)}
 tileLight(p.x,p.y-18,100,'#b968a3',(1-f)*.65)
}
