'use strict';
// Hand-pixelled combat atlas. No interpolated tracer strokes.
const FX={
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
 rail:['#243a38','#477c83','#83cbd1','#d5ece4','#fffbea'],voidrail:['#203c31','#4e9972','#91e8ab','#d6ffe4','#ffffff'],
 pellet:['#533624','#a36b38','#e7ad63','#f9d898','#fff9d4'],bone:['#583a38','#9b786b','#ddbc9b','#f0ddbc','#fff9df'],
 spit:['#342b20','#79532b','#d17c38','#fbc47a','#fff1b2'],blade:['#243438','#70898a','#aabfb6','#dfe8d8','#ffffe7'],
 disc:['#233e39','#456762','#84b7a8','#c7e6d1','#ffffe4'],flash:['#583722','#b57335','#e4a757','#ffe5a2','#ffffff'],
 spark:['#503e28','#ad7c45','#e3ac6a','#ffe0b0','#fff9db'],smoke:['#222c2a','#37413d','#575746','#8d8261','#c3b38c'],
 flame:['#6a2923','#bf4931','#e8833a','#ffca6c','#fff3bd'],shard:['#352c46','#6f527f','#bc9cd1','#efd0e7','#fff3ef'],
 arc:['#15383e','#35777d','#77cdd6','#c0f3ef','#ffffff']
};
const fxAtlas=new Map();
function fxSprite(key,x,y,size,a=0,pal=key,alpha=1){
 const id=key+':'+pal;let art=fxAtlas.get(id);
 if(!art){const rows=FX[key],c=document.createElement('canvas');c.width=Math.max(...rows.map(r=>r.length));c.height=rows.length;const p=c.getContext('2d'),colors=palettes[pal]||palettes[key];
  rows.forEach((row,j)=>[...row].forEach((ch,i)=>{const v='-.+#@'.indexOf(ch);if(v!==-1){p.fillStyle=colors[v];p.fillRect(i,j,1,1)}}));art=c;fxAtlas.set(id,c)
 }
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=alpha;ctx.translate(Math.round(x),Math.round(y));ctx.rotate(a);
 const w=art.width*size,h=art.height*size;ctx.drawImage(art,-w/2,-h/2,w,h);ctx.restore()
}
function pixelRing(x,y,r,c,alpha=1,thick=3,phase=0){
 if(r<2)return;ctx.save();ctx.globalAlpha*=alpha;ctx.fillStyle=c;
 const n=Math.max(12,Math.ceil(2*Math.PI*r/3.2));for(let i=0;i<n;i++){
  const a=i/n*Math.PI*2+phase;
  ctx.fillRect(Math.round((x+Math.cos(a)*r)/2)*2,Math.round((y+Math.sin(a)*r)/2)*2,thick,thick)
 }
 ctx.restore()
}
function drawPulseRings(g){
 for(const r of g.rings){
  const f=1-r.life/.45,rad=115*f;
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
 for(const b of g.hostileShots){let a=Math.atan2(b.vy,b.vx);fxSprite('spit',b.x,b.y-13,2.5,a);fxSprite('smoke',b.x-Math.cos(a)*12,b.y-13-Math.sin(a)*12,1.4,a,'spit',.4)}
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
