'use strict';
// Phaser owns the camera, time, animation tracks and depth-sorted scene.
// The existing combat simulation uses world units, independently of screen DPI.
// Original pixel art. Four walking poses and a lit resonator pose.
function hornJammer(frame){
 const canvas=document.createElement('canvas');canvas.width=56;canvas.height=56;
 const c=canvas.getContext('2d'),dark='#140f1c',deep='#382535',rust='#905244',skin='#ce8763',bone='#f4ce91',violet='#b05bdc',lit='#ffceff';
 const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 function line(x,y,X,Y,w,col){
  const n=Math.max(1,Math.abs(X-x),Math.abs(Y-y));
  for(let i=0;i<=n;i++)box(Math.round(x+(X-x)*i/n)-Math.floor(w/2),Math.round(y+(Y-y)*i/n)-Math.floor(w/2),w,w,col)
 }
 function limb(points,col){
  for(const [w,hue] of [[5,dark],[3,col],[1,skin]])for(let i=2;i<points.length;i+=2)line(...points.slice(i-2,i+2),w,hue);
 }
 const charge=frame===4,stride=[5,0,-5,0,0][frame],bob=[0,1,0,1,2][frame];
 limb([24,32,31-stride,39,27-stride,48,32-stride,49],deep);
 limb([22,33,16+stride,40,15+stride,50,21+stride,50],rust);
 c.translate(0,bob);
 limb([28,21,37,29,36-stride,37,40-stride,40],deep);
 line(22,31,26,20,12,dark);line(22,31,26,20,9,rust);
 line(20,31,24,19,5,deep);
 for(let i=0;i<4;i++){line(24-i,20+i*3,31-i,22+i*3,2,bone);box(22-i,20+i*3,2,2,violet)}
 for(let i=0;i<3;i++){line(23-i*3,20+i*3,18-i*3,14+i*3,4,deep);line(23-i*3,20+i*3,18-i*3,14+i*3,2,charge?lit:violet)}
 limb([20,22,12+stride,31,9+stride,41],rust);
 for(let i=0;i<3;i++)line(8+stride+i*2,41,6+stride+i*3,46-i,1,bone);
 // Neck bracket, tapered brass horn and flared, hollow mouth.
 line(27,19,30,12,6,dark);line(27,19,30,12,3,skin);
 box(22,9,9,8,dark);box(23,10,8,5,rust);box(24,10,4,2,bone);
 for(let x=29;x<=43;x++){
  const r=3+Math.floor((x-29)*.48),y=13-Math.floor((x-29)/5);
  box(x,y-r,1,2*r+1,dark);box(x,y-r+1,1,2*r-1,rust);box(x,y-r+2,1,2,skin);box(x,y+1,1,r-1,deep)
 }
 function oval(x,y,rx,ry,hue){
  for(let i=-ry;i<=ry;i++){const w=Math.round(rx*Math.sqrt(1-i*i/(ry*ry)));box(x-w,y+i,2*w+1,1,hue)}
 }
 oval(44,11,7,11,dark);oval(44,11,6,10,skin);oval(44,11,5,9,bone);oval(45,11,5,8,deep);oval(45,11,4,7,dark);
 oval(43,11,charge?4:2,charge?6:4,charge?violet:'#66367d');oval(43,11,charge?2:1,charge?4:2,charge?lit:'#d488f4');
 box(39,5,2,3,bone);box(39,16,2,2,rust);
 return canvas
}
class Ship extends Phaser.Scene {
 preload(){

  this.load.image('walk','walk.webp');
  this.load.image('mutant','mutant.webp');
  this.load.image('motion','motion.webp');
  this.load.image('bestiary','bestiary.webp');
  this.load.image('machinery','machinery.webp');
  this.load.image('sections','sections.webp');
  this.load.image('miniboss','miniboss.webp');
  this.load.image('centerpieces','centerpieces.webp');
 }
 cut(sheet,key,x,y,w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const pen=c.getContext('2d');pen.drawImage(this.textures.get(sheet).getSourceImage(),x,y,w,h,0,0,w,h);
  const pixels=pen.getImageData(0,0,w,h),a=pixels.data;
  for(let i=0;i<a.length;i+=4){
   const gap=Math.min(a[i],a[i+2])-a[i+1];
   if(sheet==='mutant'||sheet==='bestiary'||sheet==='miniboss'||sheet==='centerpieces'||sheet==='sections'){
    if(Math.min(a[i],a[i+2])>120&&gap>95)a[i+3]=0;
    continue
   }
   if(gap>54)a[i+3]=0;
   else if(gap>6){a[i]=Math.min(a[i],a[i+1]+7);a[i+2]=Math.min(a[i+2],a[i+1]+6);a[i+3]=Math.max(0,255-4*gap)}
  }
  pen.putImageData(pixels,0,0);
  const small=document.createElement('canvas'),factor=sheet==='centerpieces'||sheet==='sections'?.25:key.startsWith('part')?.36:key.startsWith('run3')?.48:key.startsWith('mut')?.40:key.startsWith('walk')?.36:.32;
  let sx=0,sy=0,sw=w,sh=h;
  if(sheet==='centerpieces'||sheet==='sections'){
   let minX=w,minY=h,maxX=-1,maxY=-1;
   for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)if(a[(yy*w+xx)*4+3]>120){minX=Math.min(minX,xx);maxX=Math.max(maxX,xx);minY=Math.min(minY,yy);maxY=Math.max(maxY,yy)}
   if(maxX>=minX){sx=minX;sy=minY;sw=maxX-minX+1;sh=maxY-minY+1}
  }
  small.width=Math.max(1,Math.round(sw*factor));small.height=Math.max(1,Math.round(sh*factor));
  const sc=small.getContext('2d');sc.imageSmoothingEnabled=false;sc.imageSmoothingQuality='high';
  sc.drawImage(c,sx,sy,sw,sh,0,0,small.width,small.height);
  if(key.startsWith('mini'))this.textures.addCanvas(key,this.enemyContrast(small,key[4]==='0'?'charge':'elder'));
  else if(key.startsWith('beast'))this.textures.addCanvas(key,this.enemyContrast(small,['leech','shell','elder','charge'][+key[5]]));
  else if(/^run[123]/.test(key)){
   if(key.startsWith('run1'))this.textures.addCanvas('spit'+key.at(-1),this.enemyContrast(small,'acid'));
   this.textures.addCanvas(key,this.enemyContrast(small,key.startsWith('run2')?'charge':key.startsWith('run3')?'elder':'common'));
  }else this.textures.addCanvas(key,small);
  if(key.startsWith('walk')||key.startsWith('mut')){
   const a=sc.getImageData(0,0,small.width,small.height).data;
   let foot=small.height-1;
   scan:for(;foot>0;foot--)for(let xx=0;xx<small.width;xx++)if(a[(foot*small.width+xx)*4+3]>120)break scan;
   this.feet[key]=(foot+.5)/small.height
  }
 }
 enemyContrast(source,kind){
  const c=document.createElement('canvas');c.width=source.width;c.height=source.height;
  const p=c.getContext('2d'),w=c.width,h=c.height;
  p.drawImage(source,0,0);
  const img=p.getImageData(0,0,w,h),d=img.data,old=new Uint8ClampedArray(d);
  const ink=kind==='leech'?[122,188,164]:kind==='shell'?[150,177,194]:kind==='acid'?[157,163,83]:kind==='charge'?[184,120,85]:kind==='elder'?[160,134,186]:[136,153,149];
  const opaque=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&old[(y*w+x)*4+3]>96;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*4,alpha=old[i+3],edge=!opaque(x-1,y)||!opaque(x+1,y)||!opaque(x,y-1)||!opaque(x,y+1);
   if(alpha>96){
    const l=(old[i]+old[i+1]+old[i+2])/3;
    for(let k=0;k<3;k++){
     const lifted=old[i+k]*1.23+14;
     d[i+k]=kind==='acid'?lifted*.65+(l*.85+ink[k]*.35)*.35:lifted;
     if(edge)d[i+k]=d[i+k]*.46+ink[k]*.54;
    }
    if(edge)d[i+3]=Math.max(alpha,215);
   }else if(opaque(x-1,y)||opaque(x+1,y)||opaque(x,y-1)||opaque(x,y+1)){
    d[i]=19;d[i+1]=20;d[i+2]=22;d[i+3]=240;
   }
  }
  p.putImageData(img,0,0);return c
 }
 layer(z,paint,screen=false){
  const node=this.add.zone(0,0,W,H).setDepth(z);
  node.renderCanvas=(renderer,obj,camera)=>{
   ctx.save();
   if(screen)ctx.setTransform(canvas.width/vw,0,0,canvas.height/vh,0,0);
   else {ctx.setTransform(1,0,0,1,0,0);camera.matrix.copyToContext(ctx);ctx.translate(-camera.scrollX,-camera.scrollY)}
   paint();ctx.restore()
  };
 }
 create(){
  this.units=new Map();this.steps=[];this.lastStep=0;this.clock=0;this.feet={};
  for(let row=0;row<4;row++)for(let col=0;col<4;col++)
   this.cut('walk','walk'+row+col,col*250,row*250,250,250);
  const mut=this.textures.get('mutant').getSourceImage(),mw=Math.floor(mut.width/4),mh=Math.floor(mut.height/4);
  for(let row=0;row<4;row++)for(let col=0;col<4;col++)this.cut('mutant','mut'+row+col,col*mw,row*mh,mw,mh);

  const parts=[[55,3,395,484],[513,30,478,450],[26,524,427,441],[514,501,476,480]];
  parts.forEach((box,i)=>this.cut('machinery','part'+i,...box));
  const section=this.textures.get('sections').getSourceImage(),sw=Math.floor(section.width/2),sh=Math.floor(section.height/2);
  for(let row=0;row<2;row++)for(let col=0;col<2;col++)this.cut('sections','part'+(4+row*2+col),col*sw,row*sh,sw,sh);
  for(const [i,x,y,w,h] of [[8,0,0,570,610],[9,590,0,664,610],[10,0,630,560,624],[11,570,630,684,624]])this.cut('centerpieces','part'+i,x,y,w,h);
  const mb=this.textures.get('miniboss').getSourceImage(),mw2=Math.floor(mb.width/4),mh2=Math.floor(mb.height/2);
  for(let row=0;row<2;row++){const frames=[];for(let col=0;col<4;col++){const key='mini'+row+col;this.cut('miniboss',key,col*mw2,row*mh2,mw2,mh2);frames.push({key})}this.anims.create({key:'miniCycle'+row,frames,frameRate:row?6:8,repeat:-1})}
  for(let row=0;row<4;row++){
   const frames=[];
   for(let col=0;col<4;col++){
    const key='run'+row+col;
    this.cut('motion',key,col*250,row*250,250,250);
    frames.push({key})
   }
   this.anims.create({key:'cycle'+row,frames,frameRate:[11,12,10,5][row],repeat:-1})
  }
  this.anims.create({key:'cycle4',frames:[0,1,2,3].map(i=>({key:'spit'+i})),frameRate:10,repeat:-1});
  const b=this.textures.get('bestiary').getSourceImage(),bw=Math.floor(b.width/4),bh=Math.floor(b.height/4);
  for(let row=0;row<4;row++){
   const frames=[];
   for(let col=0;col<4;col++){const key='beast'+row+col;this.cut('bestiary',key,col*bw,row*bh,bw,bh);frames.push({key})}
   this.anims.create({key:'beastCycle'+row,frames,frameRate:[12,7,6,8][row],repeat:-1})
  }
  for(let f=0;f<5;f++)this.textures.addCanvas("horn"+f,hornJammer(f));
  this.props=[];this.refreshProps();
  inkArt.atlas=true;
  inkArt.hero=this.textures.get('walk30').getSourceImage();
  inkArt.boss=this.textures.get('run32').getSourceImage();
  this.layer(-10,()=>{this.floor()});
  this.layer(-5,()=>{if(game)drawGround()});
  this.layer(H+20,()=>{if(game)this.air()});
  this.layer(H+30,()=>{if(game)screenEffects();else {ctx.fillStyle='#03090786';ctx.fillRect(0,0,vw,vh)}},true);
  fit()
 }
 refreshProps(){
  if(this.propLayout===layoutIndex)return;
  this.propLayout=layoutIndex;
  this.props.forEach(s=>s.destroy());
  this.props=fixtures.map(o=>this.add.image(o.x,o.y+o.r*.48,'part'+o.k).setOrigin(.5,1)
    .setDisplaySize(o.w??o.r*2.22,o.h).setDepth(o.y+1));
 }
 update(time,delta){
  if(vw!==canvas.clientWidth||vh!==canvas.clientHeight)fit();
  this.clock=time/1000;
  if(mode==='playing'&&game){
   let dt=Math.min(delta/1000,.1);
   while(dt>0&&mode==='playing'){const part=Math.min(dt,1/40);step(part);dt-=part}
  }
  gameAudio.tick(mode,!!game?.moving,!!(game?.boss?.hp>0));
  if(this.current!==game){
   this.current=game;this.steps.length=0;this.lastStep=0;
   for(const s of this.units.values())s.destroy();
   this.units.clear();this.heroTrack=null
  }
  this.refreshProps();this.props.forEach(s=>s.setVisible(true));
  if(!game){this.cameras.main.setZoom(scale*canvas.width/vw).centerOn(W/2,H/2);return}
  const p=game.p,cam=this.cameras.main,worldw=vw/scale,worldh=vh/scale;
  const tx=worldw>=W?(W-worldw)/2:clamp(p.x-worldw/2,0,W-worldw);
  const ty=worldh>=H?(H-worldh)/2:clamp(p.y-worldh/2,0,H-worldh);
  const ease=this.follow===p?1-Math.exp(-delta*.013):1;
  this.follow=p;cx+=(tx-cx)*ease;cy+=(ty-cy)*ease;
  const kick=settings.shake&&mode==='playing'?game.shake*12:0;
  cam.setZoom(scale*canvas.width/vw).centerOn(cx+worldw/2+kick*(Math.random()-.5),cy+worldh/2+kick*(Math.random()-.5));
  const all=new Set([p,...game.enemies]);
  for(const [o,s] of this.units)if(!all.has(o)){s.destroy();this.units.delete(o)}
  for(const o of all)this.pose(o,o===p);
  // Props remain opaque. Display-list depth uses their footprint coordinate.
  this.props.forEach(s=>s.setAlpha(1));
  if(game.moving&&!game.dashActive&&game.t>this.lastStep+.165){
   this.steps.push({x:p.x+7*Math.sin(game.t*19),y:p.y+23,t:game.t});this.lastStep=game.t
  }
  this.steps=this.steps.filter(q=>game.t-q.t<1.1)
 }
 heroPose(o,s){
  let walk=this.heroTrack;
  if(!walk)walk=this.heroTrack={x:o.x,y:o.y,distance:0,face:'down',t:game.t};
  const elapsed=game.t-walk.t,travel=Math.hypot(o.x-walk.x,o.y-walk.y);
  const dash=game.t<game.dashEnd+.08;
  const moving=mode==='playing'&&game.moving&&(elapsed>0?travel>.08:!!walk.moving);
  walk.moving=moving;
  if(dash){walk.face=heroFacing(game.dashDir.x,game.dashDir.y,walk.face)}
  else if(game.moving){walk.face=heroFacing(game.moveDir.x,game.moveDir.y,walk.face)}
  else if(game.t-(o.fired??-10)<.12){walk.face=heroFacing(Math.cos(o.aim),Math.sin(o.aim),walk.face)}
  if(moving||dash)walk.distance+=Math.min(30,travel);
  walk.x=o.x;walk.y=o.y;walk.t=game.t;
  const mutant=game.accepted,lash=mutant&&game.lashPose&&game.t-game.lashPose.at<.38;
  if(lash&&!moving&&!dash)walk.face=heroFacing(Math.cos(game.lashPose.angle),Math.sin(game.lashPose.angle),walk.face);
  const pose=mutant?mutantFrame(walk.face,moving||dash,walk.distance,dash,lash):heroFrame(walk.face,moving||dash,walk.distance,dash);
  if(s.texture.key!==pose.key||s.anims.isPlaying)s.stop().setTexture(pose.key);
  // A planted foot is the collision and depth reference, including when standing behind a prop.
  const recoil=Math.max(0,1-(game.t-(o.fired??-10))/.115)*(o.weaponKick||0),hurt=o.hit>.54;
  const formSize=mutant?146:110,change=mutant?clamp((game.t-(game.changedAt??-10))/.7,0,1):1;
  const lunge=lash?Math.sin(clamp((game.t-game.lashPose.at)/.38,0,1)*Math.PI):0;
  s.setOrigin(.5,this.feet[pose.key]??.88).setDisplaySize(formSize*(hurt?1.035:1)*(mutant?.87+.13*change+.06*lunge:1),formSize*(hurt?.96:1)*(mutant?.87+.13*change-.04*lunge:1)).setFlipX(pose.flip)
   .setPosition(o.x-Math.cos(o.aim||0)*recoil*5,o.y+8-Math.sin(o.aim||0)*recoil*5).setDepth(o.y).setRotation(0);
 }
 pose(o,hero){
  const row=hero?0:o.elder?3:o.special==='charger'?2:1,acid=!hero&&o.special==='spitter',beast=({leech:0,shellback:1,whisperer:2,carrier:3,brood:0})[o.kind],mini=o.kind==='warden'?0:o.kind==='choir'?1:null,cycle=mini!=null?'miniCycle'+mini:beast!=null?'beastCycle'+beast:'cycle'+(acid?4:row);
  let s=this.units.get(o);
  if(!s){
   s=this.add.sprite(o.x,o.y,hero?'walk30':mini!=null?'mini'+mini+'0':beast!=null?'beast'+beast+'0':acid?'spit0':'run'+row+'0');
   if(!hero)s.play(cycle);
   this.units.set(o,s)
  }
  if(hero){this.heroPose(o,s);return}
  if(o.jammer){
   const charging=!game.boss&&o.pulseAt-game.t<=1.25&&!(o.stunUntil>game.t);
   const frame=charging?4:o.stunUntil>game.t?1:Math.floor(game.t*7)%4;
   s.stop().setTexture('horn'+frame).setDisplaySize(84,84).setOrigin(.5,.72)
    .setFlipX(o.x>game.p.x).setPosition(o.x,o.y).setDepth(o.y).setRotation(0);
   return
  }
  const size=({leech:92,shellback:123,whisperer:122,carrier:117,brood:48,warden:165,choir:156})[o.kind]??[105,o.fast?76:85,105,206][row],dir=o.dir||0;
  const wind=o.state==='windup'||!!(o.elder||o.mini)&&(o.marks?.length>0||o.lanes?.length>0||!!o.volley),stunned=o.stunUntil>game.t,stagger=o.recoilUntil>game.t,facing=Math.cos(dir)<0?-1:1;
  if(!s.anims.isPlaying)s.play(cycle);
  s.anims.timeScale=mode!=='playing'||wind||stunned||stagger||o.state==='recover'||o.recoverUntil>game.t?0:o.state==='charge'?1.9:o.fast?1.3:1;
  const recoil=Math.max(0,(o.hit||0)/.14);
  const bob=o.elder?Math.sin(game.t*2)*7:o.kind==='whisperer'?-12+Math.sin(game.t*3)*6:0;
  const phase=wind?clamp(1-(o.wind??.45)/(o.windTotal||.7),0,1):0,charging=o.state==='charge',spit=o.special==='spitter'&&game.t-(o.attackAt??-10)<.22;
  const w=size*(1+recoil*.08+(charging?.22:wind?.13*phase:0)),h=size*(1-recoil*.07+(charging?-.16:wind?-.22*phase:o.state==='recover'?-.12:spit?.13:0));
  s.setDisplaySize(w,h).setFlipX(facing<0).setPosition(o.x-(wind?Math.cos(o.attackDir??dir)*8*phase:0),o.y+bob+(wind?6*phase:0))
    .setDepth(o.y).setRotation(wind?-facing*.14:stunned?Math.sin(game.t*43)*.045:stagger?-facing*.12:0)
 }
 floor(){
  room(game?.t??this.clock);
  if(!game)return;
  const p=game.p,t=game.t;
  pixelAnomaly(game.anomaly,t);
  ctx.imageSmoothingEnabled=false;
  for(const o of fixtures){
   ctx.fillStyle='#070c0dab';ctx.beginPath();ctx.ellipse(o.x+9,o.y+o.r*.35,o.r*1.21,o.r*.5,0,0,7);ctx.fill();
   if(o.k===0)tileLight(o.x,o.y+6,90,'#406f51',.35)
  }
  for(const [o,s] of this.units){
   const hero=o===p,r=o.elder?58:hero?22:19,y=o.y+(o.elder?70:hero?7:25);
   ctx.fillStyle='#080d0dbb';ctx.beginPath();ctx.ellipse(o.x+3,y,r,r*.29,0,0,7);ctx.fill();
   if(hero){tileLight(p.x,p.y-13,154,game.accepted?'#82609b':'#b88c44',.43);if(game.accepted)mutantEmergence(game)}

  }
  for(const q of game.trails){
   const f=q.life/.22;fxSprite('smoke',q.x,q.y+6,1.8+(1-f)*2.2,q.a,'smoke',f*.45);fxSprite('shard',q.x-Math.cos(q.a)*7,q.y+5-Math.sin(q.a)*7,1.2,q.a+1.4,'blade',f*.45)
  }
  ctx.globalAlpha=1;
 }
 air(){
  const p=game.p,t=game.t;
  for(const [o] of this.units)if(o.hit>0)tileLight(o.x,o.y,39,'#cfa76a',.36);
  for(const f of game.flashes){const u=1-(t-f.at)/f.life;tileLight(f.x,f.y,f.kind==='shotgun'?94:64,f.evo?'#91e3c3':'#ffb460',u*.45)}
  projectiles();
  drawEncounterObject(game);jammerArt(game);
  for(const e of game.enemies){
   if(e.mini||e.elder){if(!fixtures.some(o=>e.y<o.y&&Math.abs(e.x-o.x)<o.r&&e.y>o.y-o.h))bossBodyFx(e,t);}
   else enemyChargeBody(e,t)
  }
  for(const e of game.enemies){
   if(e.elder||e.mini||e.hp<=0||e.hp>=e.max||!(e.healthUntil>t)||fixtures.some(o=>e.y<o.y&&Math.abs(e.x-o.x)<o.r&&e.y>o.y-o.h))continue;
   const w=e.special||e.kind==='shellback'||e.kind==='carrier'?40:29,y=e.y-({leech:32,shellback:48,whisperer:70,carrier:46,brood:20}[e.kind]??(e.special?44:34)),ratio=e.hp/e.max;
   ctx.save();ctx.globalAlpha=Math.min(1,(e.healthUntil-t)*3);
   rect(e.x-w/2-1,y-1,w+2,5,'#08100f');rect(e.x-w/2,y,w,3,'#3b2f2b');rect(e.x-w/2,y,w*ratio,3,e.stunUntil>t?'#8fe5df':'#c6a775');ctx.restore()
  }
  if(settings.quality==='low')return;
  for(let i=0;i<55;i++){
   const x=(i*733+t*8)%W,y=(i*127+H-t*(3+i%5)%H)%H;
   if(!blocked(x,y,1)){ctx.fillStyle='rgba(190,204,170,'+(.2+.16*Math.sin(i+t))+')';ctx.fillRect(x,y,3,3)}
  }
 }

}
runtime=new Phaser.Game({type:Phaser.CANVAS,pixelArt:true,antialias:false,canvas,parent:null,width:canvas.width,height:canvas.height,
 backgroundColor:'#030807',banner:false,scene:Ship,audio:{noAudio:true},
 input:{mouse:false,touch:false,keyboard:false,gamepad:false},scale:{mode:Phaser.Scale.NONE},fps:{smoothStep:false}});
