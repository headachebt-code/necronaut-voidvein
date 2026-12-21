'use strict';
// Original procedural sci-fi sound design. Audio starts only after user interaction.
class AudioMixer {
  constructor(){this.ctx=null;this.ready=false;this.scene='menu';this.settings={master:100,music:70,effects:80};this.nextMusic=0;this.musicIndex=0;this.lastStep=0;this.drones=[];this.gameVoices=new Set()}
  init(settings){this.settings=settings;if(!this.ctx){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.ctx=new C();this.master=c.createGain();this.music=c.createGain();this.fx=c.createGain();this.gameFx=c.createGain();this.sceneMusic=c.createGain();this.master.connect(c.destination);this.music.connect(this.master);this.sceneMusic.connect(this.music);this.fx.connect(this.master);this.gameFx.connect(this.fx);this.gameFx.gain.value=0;this.sceneMusic.gain.value=.55;
    const len=Math.floor(c.sampleRate*.65);this.noise=c.createBuffer(1,len,c.sampleRate);const a=this.noise.getChannelData(0);for(let i=0;i<len;i++)a[i]=Math.random()*2-1;
    // Low machinery hum and subtle dissonant upper harmonics.
    for(const [freq,type,vol] of [[55,'sine',.024],[82.41,'triangle',.018],[116.54,'sine',.012]]){const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=freq;g.gain.value=vol;o.connect(g).connect(this.sceneMusic);o.start();this.drones.push(o)}
    this.nextMusic=c.currentTime+.1;
  }catch{this.ctx=null;return}}this.update(settings);try{this.ctx.resume().catch(()=>{})}catch{}}
  update(s){this.settings=s;if(!this.ctx)return;const t=this.ctx.currentTime;for(const [node,key] of [[this.master,'master'],[this.music,'music'],[this.fx,'effects']])node.gain.setTargetAtTime(Math.max(0,Math.min(100,s[key]))/100,t,.025);}
  setScene(scene){if(scene===this.scene)return;this.scene=scene;if(!this.ctx)return;const t=this.ctx.currentTime;
    if(scene!=='playing'){for(const voice of this.gameVoices){try{voice.stop()}catch{}}this.gameVoices.clear()}
    this.gameFx.gain.setTargetAtTime(scene==='playing'?1:0,t,.015);this.sceneMusic.gain.setTargetAtTime(scene==='playing'?1:scene==='paused'||scene==='upgrade'?.32:.55,t,.15);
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
    case 'preview':h({len:.1,vol:.05,f:1600,bus:'ui'});t({f:220,to:66,len:.16,vol:.10,type:'triangle',bus:'ui'});t({f:620,to:930,len:.15,vol:.04,delay:.18,bus:'ui'});break;
  }}
  tick(scene,moving){if(!this.ctx||this.ctx.state!=='running')return;this.setScene(scene);const now=this.ctx.currentTime;
    if(now>=this.nextMusic){const seq=[130.81,146.83,155.56,116.54,130.81,98,110,123.47];const f=seq[this.musicIndex++%seq.length];this.tone({f,to:f*.995,len:2.8,attack:.8,vol:.022,type:'sine',bus:'music'});this.tone({f:f*2.005,to:f*2,len:1.65,attack:.65,vol:.009,bus:'music',delay:.18});this.nextMusic=now+(scene==='playing'?2.8:4.6)}
    if(scene==='playing'&&moving&&now>=this.lastStep){this.play('footstep');this.lastStep=now+.34}
  }
}
const gameAudio=new AudioMixer();
