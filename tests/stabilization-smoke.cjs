const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
class Element{
 constructor(){this.style={setProperty(){}};this.classList={add(){},remove(){}};this.listeners={};this.children=[];this.clientWidth=900;this.clientHeight=700;this.offsetWidth=116}
 set innerHTML(v){this.markup=v;this.children=[]}get innerHTML(){return this.markup||''}
 set textContent(v){this.text=v;this.children=[]}get textContent(){return this.text||''}
 append(...items){for(const e of items){if(e.parent)e.parent.children=e.parent.children.filter(c=>c!==e);e.parent=this;this.children.push(e)}}
 replaceChildren(...items){this.children=[];this.append(...items)}
 insertAdjacentHTML(_,s){this.markup=(this.markup||'')+s}
 setAttribute(){} addEventListener(k,fn){this.listeners[k]=fn}
 querySelector(){return new Element()}getBoundingClientRect(){return {left:0,top:0,width:900,height:700}}
 setPointerCapture(){} getContext(){return {setTransform(){}}}
}
function fixture(folder='web'){
 const els=new Map(),pending=[],calls=[];
 const env={performance:{now:()=>0},console,Math,Set,Map,Int16Array,Int32Array,devicePixelRatio:1,navigator:{maxTouchPoints:0},matchMedia:()=>({matches:false}),localStorage:{getItem(){return null},setItem(){}},document:{getElementById(id){if(!els.has(id))els.set(id,new Element());return els.get(id)},createElement(){return new Element()},addEventListener(){}},addEventListener(){},requestAnimationFrame(){}};
 env.window=env;env.ranking={nick:'Test',playerId:'11111111-1111-1111-1111-111111111111',result:null,score:(s,k,w)=>k*100+s+(w?1000:0),get:async()=>[],submit:r=>{calls.push(r);return new Promise((resolve,reject)=>pending.push({resolve,reject}))}};
 vm.createContext(env);for(const f of ['audio','ink','game'])vm.runInContext(fs.readFileSync(folder+'/'+f+'.js','utf8'),env);
 return {run:s=>vm.runInContext(s,env),els,pending,calls}
}
(async()=>{
 for(const folder of ['web','web/pixel']){
  const {run,els}=fixture(folder);
  run('controls("menu")');assert.match(els.get('panel').innerHTML,/Страж появляется с 01:10, Хор с 02:30 после победы над Стражем/);
  for(const [config,boss] of [
    ['game.t=15','Страж через 55'],
    ['game.t=90;game.defeatedMinis={warden:true}','Хор через 60'],
    ['game.t=100;game.enemies=[{mini:true,hp:80,max:100,kind:"warden"}]','Страж · 80%'],
    ['game.t=245','Иш-Ваал через 5'],
    ['game.t=255;game.boss={hp:120,max:200}','Иш-Ваал 60%'],
    ['game.t=270;game.boss={hp:0,max:200}','Босс убит'],
  ]){
   for(const [kind,name] of [['rift','Разлом'],['gravity','Притяжение']]){
    run('start();'+config+';game.anomaly={type:'+JSON.stringify(kind)+',arm:game.t+1,until:game.t+8};updateHud()');
    let status=els.get('anomalyStatus').textContent;
    assert.ok(status.includes(boss)&&status.includes(name+' · Уходи!'),folder+' '+status);
    run('game.t+=2;updateHud()');assert.ok(els.get('anomalyStatus').textContent.includes(name+' · 6 с'));
    run('game.t+=7;updateHud()');assert.ok(!els.get('anomalyStatus').textContent.includes(name));
   }
  }
  run('start();game.t=69.99;game.spawn=Infinity;spawnWave(game,0)');assert.ok(!run('game.enemies.some(e=>e.kind==="warden")'));
  run('game.t=70;spawnWave(game,0)');assert.ok(run('game.enemies.some(e=>e.kind==="warden")'));
  run('start();game.t=150;game.miniSeen={warden:true};spawnWave(game,0)');assert.ok(!run('game.enemies.some(e=>e.kind==="choir")'));
  run('game.defeatedMinis={warden:true};spawnWave(game,0)');assert.ok(run('game.enemies.some(e=>e.kind==="choir")'));
 }
 console.log('EH-007/EH-008: all HUD phases, both anomaly types and miniboss thresholds, main + lab passed');
 const {run,els,calls,pending}=fixture();
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 function back(){const btn=els.get('panel').children.find(e=>e.textContent==='Назад');assert.ok(btn);btn.listeners.click()}
 run('start();finish(false)');assert.equal(calls.length,1);const box=run('game.scoreBox');
 run('leaderboard("result")');back();assert.equal(calls.length,1);assert.equal(run('game.scoreBox'),box);
 pending[0].resolve({score:100,best:{score:100},recordUpdated:true});await flush();
 assert.equal(box.children[1].textContent,'Новый личный рекорд: 100!');
 run('leaderboard("result")');back();run('finish(false)');assert.equal(calls.length,1);
 run('start();finish(false)');assert.equal(calls.length,2);const failure=run('game.scoreBox');
 pending[1].reject(Error('offline'));await flush();assert.equal(failure.children[2].hidden,false);
 run('leaderboard("result")');back();assert.equal(calls.length,2);
 failure.children[2].onclick();failure.children[2].onclick();assert.equal(calls.length,3);pending[2].resolve({score:100,best:{score:200},recordUpdated:false});await flush();assert.equal(failure.children[2].hidden,true);assert.equal(failure.children[1].textContent,'Личный рекорд не побит · лучший результат: 200');
 run('start();finish(false)');assert.equal(calls.length,4);pending[3].reject(Object.assign(Error('old'),{code:'BUILD_OUTDATED'}));await flush();assert.match(run('game.scoreBox').children[1].textContent,/устарела/);assert.equal(run('game.scoreBox').children[2].hidden,true);
 console.log('EH-010: pending/success/error/back navigation, repeated finish, manual retry, new run and outdated-build states passed');
 run('start();finish(false)');assert.equal(calls.length,5);
 pending[4].resolve({score:200,best:{score:200},recordUpdated:false});await flush();
 assert.equal(run('game.scoreBox').children[1].textContent,'Результат совпал с личным рекордом: 200');
 run('start();finish(false)');assert.equal(calls.length,6);
 pending[5].resolve({score:200,best:{score:200}});await flush();
 assert.equal(run('game.scoreBox').children[1].textContent,'Результат совпал с личным рекордом: 200');
 run('start();finish(false)');assert.equal(calls.length,7);
 pending[6].resolve({score:200,best:null});await flush();
 assert.match(run('game.scoreBox').children[1].textContent,/Не удалось сохранить/);
 assert.equal(run('game.scoreBox').children[2].hidden,false);
 console.log('EH-011: new, lower, equal, legacy response and malformed response feedback passed');
})().catch(e=>{console.error(e);process.exitCode=1});
