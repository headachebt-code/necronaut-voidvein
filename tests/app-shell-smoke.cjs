const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
class El{
 constructor(){this.children=[];this.attrs={};this.handlers={};this.hidden=false;this.textContent=''}
 setAttribute(k,v){this.attrs[k]=v}
 append(...els){this.children.push(...els)}
 addEventListener(k,v){this.handlers[k]=v}
 querySelector(sel){
  const test=e=>sel[0]==='.'?e.className===sel.slice(1):Object.hasOwn(e.attrs,sel.slice(1,-1));
  for(const child of this.children){if(test(child))return child;const q=child.querySelector(sel);if(q)return q}
  return null
 }
}
(async()=>{
 let full=null,resize=0,registered=null;const panel=new El(),wh={},dh={};
 const doc={getElementById:()=>panel,createElement:()=>new El(),addEventListener:(k,f)=>dh[k]=f,documentElement:{requestFullscreen:async()=>{full=doc.documentElement;dh.fullscreenchange()}},get fullscreenElement(){return full},exitFullscreen:async()=>{full=null;dh.fullscreenchange()}};
 const nav={userAgent:'Android Chrome',platform:'Linux',serviceWorker:{register:async (url,opts)=>{registered=[url,opts.scope]}}};
 const win={addEventListener:(k,f)=>wh[k]=f,dispatchEvent:e=>{if(e.type==='resize')resize++}};
 const ctx={window:win,document:doc,navigator:nav,matchMedia:()=>({matches:false}),Event:class{constructor(type){this.type=type}}};
 vm.runInNewContext(fs.readFileSync('web/app-shell.js','utf8'),ctx);
 wh.load();assert.deepEqual(registered,['/sw.js','/']);
 win.necroShell.mount(panel,true);win.necroShell.mount(panel,true);assert.equal(panel.children.length,2);
 const b=panel.querySelector('[data-fullscreen]'),i=panel.querySelector('[data-install]'),hint=panel.querySelector('.app-shell-hint');
 assert.equal(b.textContent,'На весь экран');
 await b.handlers.click();assert.equal(b.textContent,'Выйти из полноэкранного режима');assert.equal(resize,1);
 await b.handlers.click();assert.equal(b.textContent,'На весь экран');assert.equal(resize,2);
 await i.handlers.click();assert.match(hint.textContent,/Chrome/);
 nav.userAgent='iPhone';await i.handlers.click();assert.match(hint.textContent,/Safari/);
 delete doc.documentElement.requestFullscreen;await b.handlers.click();assert.match(hint.textContent,/iPhone/);
 let prompted=false,prevented=false;
 wh.beforeinstallprompt({preventDefault(){prevented=true},prompt:async()=>{prompted=true},userChoice:Promise.resolve({outcome:'accepted'})});
 await i.handlers.click();assert.ok(prompted&&prevented);assert.match(hint.textContent,/Подтверждено/);
 wh.appinstalled();assert.equal(i.hidden,true);
 console.log('App shell: fullscreen entry/exit, resize, install prompt, iOS/Android fallback and installed state passed');
})().catch(e=>{console.error(e);process.exitCode=1});
