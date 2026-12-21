'use strict';
// Original procedural sci-fi sound design. Audio starts only after user interaction.
class AudioMixer {
  constructor(){this.ctx=null;this.ready=false;this.scene='menu';this.settings={master:100,music:70,effects:80};this.nextMusic=0;this.musicIndex=0;this.lastStep=0;this.drones=[];this.gameVoices=new Set()}
  init(settings){this.settings=settings;if(!this.ctx){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.ctx=new C();this.master=c.createGain();this.music=c.createGain();this.fx=c.createGain();this.gameFx=c.createGain();this.sceneMusic=c.createGain();this.master.connect(c.destination);this.music.connect(this.master);this.sceneMusic.connect(this.music);this.fx.connect(this.master);this.gameFx.connect(this.fx);this.gameFx.gain.value=0;this.sceneMusic.gain.value=.8;
    const len=Math.floor(c.sampleRate*.65);this.noise=c.createBuffer(1,len,c.sampleRate);const a=this.noise.getChannelData(0);for(let i=0;i<len;i++)a[i]=Math.random()*2-1;
    // Original loop with a distinct midrange motif audible on phone speakers.
    const beat=.6,duration=19.2,count=Math.floor(c.sampleRate*duration);
    const musicBuffer=c.createBuffer(1,count,c.sampleRate), track=musicBuffer.getChannelData(0);
    const chords=[[130.81,155.56,196],[116.54,146.83,174.61],[110,130.81,164.81],[123.47,155.56,185]];
    const motif=[261.63,311.13,392,311.13,293.66,349.23,233.08,293.66,220,261.63,329.63,261.63,246.94,311.13,370,293.66];
    for(let i=0;i<count;i++){
      const t=i/c.sampleRate,bar=Math.floor(t/(beat*4)),bs=t%(beat*4),ch=chords[Math.floor(bar/2)%4];
      const env=Math.min(1,bs/.35,(beat*4-bs)/.35),q=t%beat,n=Math.floor(t/beat)%motif.length;
      const pluck=Math.min(1,q/.012)*Math.exp(-q*5.2), f=motif[n];
      let v=0;for(const hz of ch)v+=(Math.sin(2*Math.PI*hz*t)+.35*Math.sin(4*Math.PI*hz*t))*.055*env;
      v+=(Math.sin(2*Math.PI*f*q)+.35*Math.sin(4*Math.PI*f*q)+.12*Math.sin(6*Math.PI*f*q))*.12*pluck;
      const k=t%(beat*2);v+=Math.sin(2*Math.PI*(85*k+40*(1-Math.exp(-k*13))/13))*Math.exp(-k*11)*.08;
      const swell=.5+.5*Math.sin(2*Math.PI*t/6.4); v=.63*v+.035*Math.sin(2*Math.PI*65.41*t)+(.018+.022*swell)*a[i%a.length];const fade=Math.min(1,t/.035,(duration-t)/.035);track[i]=Math.tanh(v*1.35)*fade;
    }
    const loop=c.createBufferSource();loop.buffer=musicBuffer;loop.loop=true;loop.connect(this.sceneMusic);loop.start();this.drones.push(loop);
    this.nextMusic=c.currentTime+.1;
  }catch{this.ctx=null;return}}this.update(settings);try{this.ctx.resume().catch(()=>{})}catch{}}
  update(s){this.settings=s;if(!this.ctx)return;const t=this.ctx.currentTime;for(const [node,key] of [[this.master,'master'],[this.music,'music'],[this.fx,'effects']])node.gain.setTargetAtTime(Math.max(0,Math.min(100,s[key]))/100,t,.025);}
  setScene(scene){if(scene===this.scene)return;this.scene=scene;if(!this.ctx)return;const t=this.ctx.currentTime;
    if(scene!=='playing'){for(const voice of this.gameVoices){try{voice.stop()}catch{}}this.gameVoices.clear()}
    this.gameFx.gain.setTargetAtTime(scene==='playing'?1:0,t,.015);this.sceneMusic.gain.setTargetAtTime(scene==='playing'?1:scene==='paused'||scene==='upgrade'?.55:.8,t,.15);
  }
  visible(hidden){if(!this.ctx)return;if(hidden){this.ctx.suspend().catch(()=>{})}else{this.ctx.resume().catch(()=>{})}}
  tone({f=200,to=f,len=.12,vol=.06,type='sine',delay=0,bus='game',attack=.008}={}){
    const c=this.ctx;if(!c||c.state!=='running')return;const t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain(),dest=bus==='music'?this.sceneMusic:bus==='ui'?this.fx:this.gameFx;
    o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+len);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(attack,len/2));g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g).connect(dest);o.onended=()=>{o.disconnect();g.disconnect();this.gameVoices.delete(o)};if(bus==='game')this.gameVoices.add(o);o.start(t);o.stop(t+len+.01);
  }
  hiss({len=.12,vol=.045,f=900,type='bandpass',bus='game',delay=0}={}){
    const c=this.ctx;if(!c||c.state!=='running')return;const t=c.currentTime+delay,o=c.createBufferSource(),g=c.createGain(),b=c.createBiquadFilter();o.buffer=this.noise;b.type=type;b.frequency.value=f;b.Q.value=.7;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(b).connect(g).connect(bus==='ui'?this.fx:this.gameFx);o.onended=()=>{o.disconnect();b.disconnect();g.disconnect();this.gameVoices.delete(o)};if(bus==='game')this.gameVoices.add(o);o.start(t,Math.random()*.05);o.stop(t+len); }
  play(name){const t=(o)=>this.tone(o),h=(o)=>this.hiss(o);switch(name){
    case 'click':t({f:640,to:480,len:.055,vol:.045,bus:'ui',type:'triangle'});break;
    case 'start':t({f:98,to:196,len:.35,vol:.09,bus:'ui',type:'triangle'});t({f:294,to:392,len:.2,vol:.03,delay:.1,bus:'ui'});break;
    case 'rifle':h({len:.09,vol:.09,f:1800});t({f:210,to:65,len:.105,vol:.10,type:'triangle'});t({f:1050,to:350,len:.06,vol:.025,type:'sine'});break;
    case 'shotgun':h({len:.17,vol:.15,f:1100});t({f:145,to:43,len:.18,vol:.16,type:'triangle'});h({len:.07,vol:.035,f:2900,delay:.15});break;
    case 'impact':h({len:.065,vol:.035,f:740});t({f:130,to:72,len:.075,vol:.025,type:'triangle'});break;
    case 'wall':h({len:.09,vol:.037,f:2800});t({f:830,to:310,len:.075,vol:.02,type:'triangle'});break;
    case 'kill':h({len:.18,vol:.055,f:520});t({f:160,to:45,len:.17,vol:.05,type:'sine'});break;
    case 'hurt':h({len:.14,vol:.10,f:280});t({f:95,to:35,len:.24,vol:.14,type:'triangle'});break;
    case 'xp':t({f:620,to:930,len:.085,vol:.04});t({f:930,to:1240,len:.1,vol:.025,delay:.035});break;
    case 'pulse':t({f:135,to:32,len:.5,vol:.11,type:'sine'});h({len:.32,vol:.045,f:240});break;
    case 'coil':h({len:.16,vol:.06,f:3200});t({f:1800,to:260,len:.18,vol:.033,type:'triangle'});break;
    case 'footstep':h({len:.055,vol:.017,f:390});break;
    case 'level':for(const [i,f] of [220,330,440,660].entries())t({f,to:f*1.015,len:.28,vol:.06,delay:i*.07,bus:'ui',type:'triangle'});break;
    case 'upgrade':t({f:440,to:880,len:.2,vol:.06,bus:'ui'});t({f:660,len:.22,vol:.025,delay:.08,bus:'ui'});break;
    case 'victory':for(const [i,f] of [196,293.66,392,523.25].entries())t({f,len:.55,vol:.055,delay:i*.14,bus:'ui',type:'triangle'});break;
    case 'death':t({f:180,to:40,len:.65,vol:.11,bus:'ui',type:'triangle'});t({f:90,to:34,len:.62,vol:.055,bus:'ui'});break;
    case 'dash':h({len:.23,vol:.16,f:660});h({len:.12,vol:.07,f:2200,delay:.075});t({f:122,to:38,len:.15,vol:.09});break;
    case 'whisper':for(const [i,f] of [2600,1100,1900,800].entries())h({f,len:.36,vol:.055,delay:i*.19});break;
    case 'warning':t({f:380,to:610,len:.15,vol:.045,type:'triangle'});break;
    case 'charge':t({f:110,to:70,len:.35,vol:.07,type:'triangle'});break;
    case 'spit':h({len:.12,vol:.04,f:1200});t({f:420,to:190,len:.15,vol:.04});break;
    case 'anomaly':h({len:1.12,vol:.14,f:480});t({f:48,to:155,len:1.13,vol:.08,attack:.85});break;
    case 'split':h({len:.54,vol:.16,f:1700});t({f:175,to:32,len:.5,vol:.13});break;
    case 'pull':t({f:115,to:35,len:1.45,vol:.125});h({len:1.4,vol:.12,f:230});break;
    case 'musicPreview':for(const [i,f] of [261.63,311.13,392,311.13].entries())t({f,len:.35,vol:.13,delay:i*.18,bus:'music',type:'triangle'});break;
    case 'preview':h({len:.1,vol:.05,f:1600,bus:'ui'});t({f:220,to:66,len:.16,vol:.10,type:'triangle',bus:'ui'});t({f:620,to:930,len:.15,vol:.04,delay:.18,bus:'ui'});break;
  }}
  tick(scene,moving){if(!this.ctx||this.ctx.state!=='running')return;this.setScene(scene);const now=this.ctx.currentTime;
    if(scene==='playing'&&moving&&now>=this.lastStep){this.play('footstep');this.lastStep=now+.34}
  }
}
const gameAudio=new AudioMixer();
