const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('web/app-shell.js','utf8');
function fixture(agent='iPhone',platform='iPhone',visual=true){
 const attrs={},props={},events={},visEvents={},docEvents={},frames=[],delays=[];
 const app={style:{setProperty:(k,v)=>props[k]=v},setAttribute:(k,v)=>attrs[k]=v};
 const vv={width:844.8,height:300.9,offsetLeft:0,offsetTop:20,scale:1,addEventListener:(k,v)=>visEvents[k]=v};
 const win={innerWidth:844,innerHeight:390,visualViewport:visual?vv:undefined,
  addEventListener:(k,v)=>events[k]=v,
  requestAnimationFrame:fn=>(frames.push(fn),frames.length),
  setTimeout:(fn,ms)=>delays.push([fn,ms])};
 const doc={getElementById:()=>app,addEventListener:(k,v)=>docEvents[k]=v};
 vm.runInNewContext(source,{window:win,document:doc,navigator:{userAgent:agent,platform,maxTouchPoints:5},matchMedia:()=>({matches:false})});
 const flush=()=>{while(frames.length)frames.shift()()};
 return {attrs,props,events,visEvents,docEvents,frames,delays,vv,win,flush};
}
const i=fixture();
assert.equal(i.attrs['data-ios-viewport'],'true');
assert.equal(i.attrs['data-visible-landscape'],'true');
assert.equal(i.props['--visible-height'],'300px');
assert.equal(i.props['--visible-width'],'844px');
assert.equal(i.props['--visible-top'],'20px');
i.vv.height=270;i.visEvents.resize();i.visEvents.resize();assert.equal(i.frames.length,1);i.flush();assert.equal(i.props['--visible-height'],'270px');
i.vv.width=390;i.vv.height=800;i.vv.offsetTop=0;i.events.orientationchange();i.flush();assert.equal(i.attrs['data-visible-landscape'],'false');
assert.deepEqual(i.delays.map(x=>x[1]),[120,350,700]);i.vv.height=750;i.delays[1][0]();i.flush();assert.equal(i.props['--visible-height'],'750px');
i.vv.offsetLeft=5;i.visEvents.scroll();i.flush();assert.equal(i.props['--visible-left'],'5px');
i.vv.scale=2;i.vv.height=350;i.visEvents.resize();i.flush();assert.equal(i.props['--visible-height'],'750px');
i.vv.scale=1;i.events.pageshow();i.flush();assert.equal(i.props['--visible-height'],'350px');
const fallback=fixture('iPhone','iPhone',false);assert.equal(fallback.props['--visible-height'],'390px');
const android=fixture('Android Chrome','Linux');assert.equal(android.attrs['data-ios-viewport'],undefined);
const ipad=fixture('Macintosh','MacIntel');assert.equal(ipad.attrs['data-ios-viewport'],'true');
const main=fs.readFileSync('web/style.css','utf8');assert.equal(main,fs.readFileSync('web/pixel/style.css','utf8'));
assert.match(main,/height:var\(--visible-height,100dvh\)/);assert.match(main,/padding-left:env\(safe-area-inset-left,0px\)/);
console.log('iOS viewport smoke: visible bounds, resize, rotation, scroll, zoom, PWA return, iPad, fallback and Android isolation passed');
