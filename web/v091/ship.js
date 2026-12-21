'use strict';
// Phaser owns the camera, time, animation tracks and depth-sorted scene.
// The existing combat simulation uses world units, independently of screen DPI.
class Ship extends Phaser.Scene {
 preload(){
  this.load.image('slide','slide.webp');this.load.image('breach','breach.webp');
  this.load.image('motion','motion.webp');
  this.load.image('machinery','machinery.webp');
 }
 cut(sheet,key,x,y,w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const pen=c.getContext('2d');pen.drawImage(this.textures.get(sheet).getSourceImage(),x,y,w,h,0,0,w,h);
  const pixels=pen.getImageData(0,0,w,h),a=pixels.data;
  for(let i=0;i<a.length;i+=4){
   const gap=Math.min(a[i],a[i+2])-a[i+1];
   if(gap>54)a[i+3]=0;
   else if(gap>6){a[i]=Math.min(a[i],a[i+1]+7);a[i+2]=Math.min(a[i+2],a[i+1]+6);a[i+3]=Math.max(0,255-4*gap)}
  }
  pen.putImageData(pixels,0,0);
  const small=document.createElement('canvas'),factor=key==='part3'||key.startsWith('run3')?1:.5;
  small.width=w*factor;small.height=h*factor;
  const sc=small.getContext('2d');sc.imageSmoothingQuality='high';
  sc.drawImage(c,0,0,small.width,small.height);this.textures.addCanvas(key,small);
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
  this.units=new Map();this.steps=[];this.lastStep=0;this.clock=0;
  for(let i=0;i<4;i++)this.cut('slide','dash'+i,i%2*400,i<2?0:400,400,400);
  const parts=[[109,3,280,489],[550,25,402,451],[50,528,404,455],[600,502,305,488]];
  parts.forEach((box,i)=>this.cut('machinery','part'+i,...box));
  for(let row=0;row<4;row++){
   const frames=[];
   for(let col=0;col<4;col++){
    const key='run'+row+col;
    this.cut('motion',key,col*250,row*250,250,250);
    frames.push({key})
   }
   this.anims.create({key:'cycle'+row,frames,frameRate:[11,12,10,5][row],repeat:-1})
  }
  this.props=fixtures.map(o=>this.add.image(o.x,o.y+o.r*.48,'part'+o.k).setOrigin(.5,1)
    .setDisplaySize(o.r*2.22,o.h).setDepth(o.y+1));
  this.layer(-10,()=>{if(game)this.floor()});
  this.layer(-5,()=>{if(game)drawGround()});
  this.layer(H+20,()=>{if(game)this.air()});
  this.layer(H+30,()=>{if(game)screenEffects();else inkTitle(this.clock)},true);
  fit()
 }
 update(time,delta){
  if(vw!==canvas.clientWidth||vh!==canvas.clientHeight)fit();
  this.clock=time/1000;
  if(mode==='playing'&&game){
   let dt=Math.min(delta/1000,.1);
   while(dt>0&&mode==='playing'){const part=Math.min(dt,1/40);step(part);dt-=part}
  }
  gameAudio.tick(mode,!!game?.moving);
  if(this.current!==game){
   this.current=game;this.steps.length=0;this.lastStep=0;
   for(const s of this.units.values())s.destroy();
   this.units.clear()
  }
  this.props.forEach(s=>s.setVisible(!!game));
  if(!game)return;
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
  this.props.forEach((s,i)=>{
   const o=fixtures[i],behind=p.y<o.y&&p.y>o.y-o.h-25&&Math.abs(o.x-p.x)<o.r+23;
   s.alpha=behind?.42:1;
   s.rotation=Phaser.Math.Clamp((o.x-cx-worldw/2)*.00007,-.055,.055)
  });
  if(game.moving&&!game.dashActive&&game.t>this.lastStep+.165){
   this.steps.push({x:p.x+7*Math.sin(game.t*19),y:p.y+23,t:game.t});this.lastStep=game.t
  }
  this.steps=this.steps.filter(q=>game.t-q.t<1.1)
 }
 pose(o,hero){
  const row=hero?0:o.elder?3:o.special==='charger'?2:1;
  let s=this.units.get(o);
  if(!s){
   s=this.add.sprite(o.x,o.y,'run'+row+'0').play('cycle'+row);
   this.units.set(o,s)
  }
  const size=[85,o.fast?61:73,78,195][row],dir=o.dir||0;
  if(hero&&game.t<game.dashEnd+.105){
   const age=game.t-game.dashAt,frame=game.t>=game.dashEnd?3:age<.045?0:age<.125?1:2;
   const left=Math.abs(game.dashDir.x)>.05?game.dashDir.x<0:Math.cos(dir)<0;
   s.stop().setTexture('dash'+frame).setDisplaySize(94,94).setFlipX(left)
    .setPosition(o.x,o.y+[0,1,6,5][frame]).setDepth(o.y).setRotation(0);
   return
  }
  const rest=hero&&!game.moving,wind=o.state==='windup',facing=Math.cos(dir)<0?-1:1;
  if(rest&&inkArt.hero){
   if(!this.textures.exists('idle'))this.textures.addCanvas('idle',inkArt.hero);
   if(s.texture.key!=='idle')s.stop().setTexture('idle')
  }else if(!s.anims.isPlaying)s.play('cycle'+row);
  s.anims.timeScale=mode!=='playing'||wind?0:o.state==='charge'?1.9:o.fast?1.3:1;
  const recoil=hero?Math.max(0,1-(game.t-(o.fired??-1))/.15):0;
  const bob=rest?Math.sin(game.t*3)*1.2:o.elder?Math.sin(game.t*2)*7:0;
  const w=s.texture.key==='idle'?73:size,h=s.texture.key==='idle'?68:size;
  s.setDisplaySize(w,h).setFlipX(facing<0).setPosition(o.x-facing*(recoil*6+(wind?6:0)),o.y+bob+(wind?6:0))
    .setDepth(o.y).setRotation(hero?Math.sin(dir)*.36*facing-facing*recoil*.12:wind?-facing*.18:0)
 }
 floor(){
  if(inkArt.deck)inkArena();
  else {ctx.fillStyle='#18241f';ctx.fillRect(0,0,W,H)}
  const t=game.t;
  well(t,cx+vw/scale/2,cy+vh/scale/2);
  deckLight(t,game.p);wake(game);breach(this,game.anomaly,t,false);
  for(const o of fixtures){
   ctx.save();ctx.translate(o.x,o.y+o.r*.24);ctx.scale(1,.43);
   const r=o.r*1.65,g=ctx.createRadialGradient(0,0,0,0,0,r);
   g.addColorStop(0,'#000606f5');g.addColorStop(.48,'#000303bb');g.addColorStop(1,'#00000000');
   ctx.fillStyle=g;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore();
   if(settings.quality!=='low'){
    ctx.save();ctx.translate(o.x,o.y+o.r*.5);ctx.scale(1,-.46);ctx.globalAlpha=.14;
    ctx.drawImage(this.textures.get('part'+o.k).getSourceImage(),-o.r,-o.h,2*o.r,o.h);ctx.restore()
   }
   if(!o.k)inkGlow(o.x,o.y+10,105,.2+.045*Math.sin(t*3));
   if(o.k===2)lamp(o.x,o.y+5,60,.31)
  }
  for(const [o,s] of this.units){
   const hero=o===game.p,r=o.elder?56:hero?21:19,y=o.y+(o.elder?58:hero?29:17);
   if(settings.quality!=='low'){
    ctx.save();ctx.translate(o.x,y);ctx.scale(s.flipX?-1:1,-.48);ctx.globalAlpha=.13;
    ctx.drawImage(s.frame.source.image,-s.displayWidth/2,-5,s.displayWidth,s.displayHeight);ctx.restore()
   }
   ctx.fillStyle='#010405aa';ctx.beginPath();ctx.ellipse(o.x,y,r,r*.31,0,0,7);ctx.fill();
   if(hero){
    inkGlow(o.x,o.y,62,.36);

    if(game.accepted&&inkArt.boss)stamp('boss',o.x,o.y,85,85)
   }else if(o.special){
    ctx.strokeStyle=o.special==='charger'?'#ffa655':'#91ffba';ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(o.x,y,24,8,0,0,7);ctx.stroke()
   }
  }
  for(const q of this.steps){
   const k=(t-q.t)/1.1;ctx.strokeStyle='rgba(198,226,205,'+(.36*(1-k))+')';
   ctx.beginPath();ctx.ellipse(q.x,q.y,4+k*24,2+k*9,0,0,7);ctx.stroke()
  }
 }
 air(){
  const p=game.p,t=game.t;
  for(const [o] of this.units)if(o.hit>0)inkGlow(o.x,o.y,38,.65);
  if(t-p.fired<.105){
   const x=p.x+Math.cos(p.aim)*37,y=p.y+Math.sin(p.aim)*37-10;
   lamp(x,y,88,.8);ctx.fillStyle='#fff8ca';ctx.beginPath();ctx.arc(x,y,5,0,7);ctx.fill()
  }
  lamp(p.x,p.y+6,27,.55);
  foreground(cx+vw/scale/2,cy+vh/scale/2);
  breach(this,game.anomaly,t,true);
  projectiles();
  if(settings.quality==='low')return;
  const mx=cx+vw/scale/2,my=cy+vh/scale/2;
  for(const o of fixtures){
   if(o.k===0)inkGlow(o.x,o.y-76,62,.23+.08*Math.sin(t*3));
   if(o.k!==2)continue;
   for(let j=0;j<9;j++){
    const u=(t*.47+j/9+o.x*.01)%1;
    inkGlow(o.x+u*25*Math.sin(t+j),o.y-o.h-u*110,16+u*44,.115*(1-u))
   }
  }
  for(let i=0;i<105;i++){
   const x=(i*733+t*9)%W,y=(i*127+H-t*(3+i%6)%H)%H;
   ctx.fillStyle='rgba(245,232,176,'+(.24+.2*Math.sin(i+t))+')';
   ctx.fillRect(x+(x-mx)*.065,y+(y-my)*.065,2,2)
  }
  for(const [x,y,w,h] of [[464,-45,160,515],[1260,-180,94,416],[1775,-45,130,489],[874,-250,155,518]]){
   ctx.save();ctx.translate(x+(x-mx)*.24,y+(y-my)*.18);
   ctx.rotate(Math.sin(t*.72+x)*.033);ctx.globalAlpha=.85;
   ctx.drawImage(this.textures.get('part3').getSourceImage(),-w/2,0,w,h);ctx.restore()
  }
 }
}
runtime=new Phaser.Game({type:Phaser.CANVAS,canvas,parent:null,width:canvas.width,height:canvas.height,
 backgroundColor:'#030807',banner:false,scene:Ship,audio:{noAudio:true},
 input:{mouse:false,touch:false,keyboard:false,gamepad:false},scale:{mode:Phaser.Scale.NONE},fps:{smoothStep:false}});
