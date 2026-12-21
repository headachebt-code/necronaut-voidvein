const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const param=()=>({value:1,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v},exponentialRampToValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v}});
class Node {constructor(){this.gain=param();this.frequency=param();this.Q=param();this.connections=[];this.stopped=false}connect(n){this.connections.push(n);return n}disconnect(){}start(){}stop(){this.stopped=true}}
class Context {constructor(){this.state='running';this.currentTime=1;this.sampleRate=8000;this.destination=new Node()}createGain(){return new Node()}createOscillator(){return new Node()}createBufferSource(){return new Node()}createBiquadFilter(){return new Node()}createBuffer(c,n){const data=new Float32Array(n);return{getChannelData(){return data}}}resume(){this.state='running';return Promise.resolve()}suspend(){this.state='suspended';return Promise.resolve()}}
const env={window:{AudioContext:Context},Math,Set,Float32Array};vm.createContext(env);vm.runInContext(fs.readFileSync('web/audio.js','utf8'),env);const run=s=>vm.runInContext(s,env);
run('gameAudio.init({master:100,music:70,effects:80});gameAudio.setScene("playing")');
assert.equal(run('gameAudio.master.gain.value'),1);assert.equal(run('gameAudio.music.gain.value'),.7);assert.equal(run('gameAudio.fx.gain.value'),.8);
run('gameAudio.update({master:0,music:50,effects:10})');assert.equal(run('gameAudio.master.gain.value'),0);assert.equal(run('gameAudio.music.gain.value'),.5);assert.equal(run('gameAudio.fx.gain.value'),.1);
run('gameAudio.play("rifle")');assert.ok(run('gameAudio.gameVoices.size')>0);
run('gameAudio.setScene("paused")');assert.equal(run('gameAudio.gameVoices.size'),0);assert.equal(run('gameAudio.gameFx.gain.value'),0);
run('gameAudio.visible(true)');assert.equal(run('gameAudio.ctx.state'),'suspended');run('gameAudio.visible(false)');assert.equal(run('gameAudio.ctx.state'),'running');
console.log('audio smoke passed: channel gains, mute, pause, background');
assert.ok(run('gameAudio.drones[0].loop'));assert.ok(run('gameAudio.drones[0].buffer.getChannelData(0).some(x=>Math.abs(x)>.1)'));
assert.ok(run('gameAudio.drones[0].buffer.getChannelData(0).every(Number.isFinite)'));
console.log('music loop has a finite, non-silent waveform');

// Scores are distinct, normalized, seamless at clip boundaries, and deterministic.
for(const key of ['ambient','boss']){
 const samples=run('gameAudio.tracks.'+key+'.getChannelData(0)');
 let peak=0,energy=0;for(const x of samples){assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));energy+=x*x}
 assert.ok(peak>.25&&peak<.5);assert.ok(Math.sqrt(energy/samples.length)>.025);
 assert.ok(Math.abs(samples[0])<1e-6);assert.ok(Math.abs(samples.at(-1))<1e-6);
 const second=run('gameAudio.compose('+String(key==='boss')+').getChannelData(0)');
 assert.deepEqual(samples,second);
}
assert.notEqual(run('gameAudio.tracks.boss.getChannelData(0).length'),run('gameAudio.tracks.ambient.getChannelData(0).length'));
run('gameAudio.tick("playing",false,true)');assert.equal(run('gameAudio.theme'),'boss');assert.equal(run('gameAudio.drones[0].stopped'),true);
run('globalThis.bossSource=gameAudio.activeTrack.source;gameAudio.tick("paused",false,true)');assert.ok(run('gameAudio.activeTrack.source===bossSource'));
run('gameAudio.tick("playing",false,false)');assert.equal(run('gameAudio.theme'),'ambient');
run('gameAudio.setScene("settings");gameAudio.play("bossMusicPreview");gameAudio.tick("settings",false)');assert.equal(run('gameAudio.theme'),'boss');
run('gameAudio.ctx.currentTime+=13;gameAudio.tick("settings",false)');assert.equal(run('gameAudio.theme'),'ambient');
run('gameAudio.play("bossMusicPreview");gameAudio.tick("menu",false)');assert.equal(run('gameAudio.theme'),'ambient');
assert.equal(fs.readFileSync('web/audio.js','utf8'),fs.readFileSync('web/pixel/audio.js','utf8'));
console.log('Clean deterministic scores, bounded peak levels, final-boss crossfade, pause, preview and return to ambient passed');
