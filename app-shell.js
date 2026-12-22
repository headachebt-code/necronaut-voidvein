'use strict';
(() => {
  let pendingInstall=null,installed=false;
  const standalone=()=>navigator.standalone===true||['standalone','fullscreen','minimal-ui'].some(m=>matchMedia('(display-mode: '+m+')').matches)&&!fullElement();
  const fullElement=()=>document.fullscreenElement||document.webkitFullscreenElement;
  const ios=()=>/iPad|iPhone|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const android=()=>/Android/i.test(navigator.userAgent);
  // EH-006: WebKit can report layout and visible viewport sizes differently
  // during rotation, toolbar transitions and keyboard appearance.
  function bindIOSViewport(){
    if(!ios())return;
    const app=document.getElementById('app');
    if(!app)return;
    const vv=window.visualViewport;
    let frame=0,last='';
    function measure(){
      frame=0;
      // Preserve user zoom rather than repeatedly reflowing on pinch.
      if(vv&&Math.abs((vv.scale||1)-1)>.015)return;
      const w=vv?.width||window.innerWidth,h=vv?.height||window.innerHeight;
      if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return;
      const x=Math.max(0,vv?.offsetLeft||0),y=Math.max(0,vv?.offsetTop||0);
      const values=[Math.floor(w),Math.floor(h),Math.round(x),Math.round(y)];
      if(values.join(',')===last)return;
      last=values.join(',');
      ['width','height','left','top'].forEach((k,i)=>app.style.setProperty('--visible-'+k,values[i]+'px'));
      app.setAttribute('data-ios-viewport','true');
      app.setAttribute('data-visible-landscape',String(w>h));
    }
    function schedule(){if(!frame)frame=window.requestAnimationFrame(measure)}
    function settle(){schedule();[120,350,700].forEach(ms=>window.setTimeout(schedule,ms))}
    measure();
    vv?.addEventListener('resize',schedule);
    vv?.addEventListener('scroll',schedule);
    window.addEventListener('resize',schedule);
    window.addEventListener('orientationchange',settle);
    window.addEventListener('pageshow',settle);
    document.addEventListener('fullscreenchange',settle);
    document.addEventListener('webkitfullscreenchange',settle);
  }
  bindIOSViewport();
  const panel=()=>document.getElementById('panel');
  function showHint(message){
    const box=panel()?.querySelector('.app-shell-hint');
    if(box){box.textContent=message;box.hidden=false}
  }
  function sync(){
    const button=panel()?.querySelector('[data-fullscreen]');
    if(button){button.textContent=fullElement()?'Выйти из полноэкранного режима':standalone()?'Полноэкранный режим':'На весь экран';button.setAttribute('aria-pressed',String(!!fullElement()||standalone()))}
    const install=panel()?.querySelector('[data-install]');
    if(install)install.hidden=installed||standalone();
  }
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pendingInstall=e;sync()});
  window.addEventListener('appinstalled',()=>{installed=true;pendingInstall=null;sync();showHint('Игра установлена. Открой её с главного экрана.')});
  async function install(){
    if(installed||standalone()){showHint('Игра уже установлена. Открой её с главного экрана.');return}
    if(pendingInstall){
      const prompt=pendingInstall;pendingInstall=null;
      try{await prompt.prompt();const choice=await prompt.userChoice;if(choice?.outcome==='accepted'){showHint('Подтверждено. Значок скоро появится на главном экране.');return}}catch{}
    }
    showHint(ios()?'В Safari: «Поделиться» → «На экран Домой» → «Добавить». Если доступно, включи «Открывать как веб-приложение».':android()?'Открой игру в Chrome: меню ⋮ → «Установить приложение» или «Добавить на главный экран».': 'В Chrome или Edge открой меню браузера и выбери «Установить приложение» / «Установить этот сайт как приложение». На телефоне открой эту же ссылку.');
  }
  async function fullscreen(){
    try{
      if(fullElement()){
        const exit=document.exitFullscreen||document.webkitExitFullscreen;
        if(exit){await exit.call(document);return}
      }
      if(standalone()){showHint('Игра уже запущена без адресной строки браузера.');return}
      const target=document.documentElement,request=target.requestFullscreen||target.webkitRequestFullscreen;
      if(!request)throw new Error('unsupported');
      await request.call(target);sync();
    }catch{
      showHint(ios()?'На iPhone полноэкранный запуск доступен через значок на главном экране. Нажми «На главный экран».':'Браузер не разрешил полноэкранный режим. Открой игру в обычном Chrome или Edge либо установи приложение на главный экран.');
    }
  }
  const onChange=()=>{sync();window.dispatchEvent(new Event('resize'))};
  document.addEventListener('fullscreenchange',onChange);
  document.addEventListener('webkitfullscreenchange',onChange);
  function mount(container,allowInstall){
    if(!container||container.querySelector('.app-shell-actions'))return;
    const row=document.createElement('div');row.className='app-shell-actions';
    function control(attr,label,action){
      const b=document.createElement('button');b.type='button';b.setAttribute(attr,'');b.textContent=label;b.addEventListener('click',action);row.append(b);return b
    }
    control('data-fullscreen','На весь экран',fullscreen);
    if(allowInstall)control('data-install','На главный экран',install);
    const hint=document.createElement('p');hint.className='app-shell-hint';hint.setAttribute('role','status');hint.hidden=true;
    container.append(row,hint);sync();
  }
  window.necroShell={mount};
  if('serviceWorker' in navigator){
    window.addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{})});
  }
})();
