'use strict';
const $=id=>document.getElementById(id), canvas=$('game'),ctx=canvas.getContext('2d'), overlay=$('overlay'),panel=$('panel'), hud=$('hud'),stick=$('stick'),thumb=$('thumb');
const MINI_TIMES={warden:70,choir:150};
const W=1536,H=960, R=15, defaults={master:100,music:70,effects:80,quality:'high',shake:true,dashMode:'dynamic'};
let settings={...defaults};try{settings={...defaults,...JSON.parse(localStorage.getItem('eh-settings')||'{}')}}catch{}
let mode='menu', returnMode='menu', keys=new Set(), joy={x:0,y:0,id:null}, game=null, last=0, vw=1,vh=1,scale=1,cx=0,cy=0, audio=null, musicTimer=0;
const touch=()=>matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>0;
// Floor coordinates in the 840-wide reference, clockwise from the port airlock.
// The floor polygon is also the collision boundary.
const centralOutline=[[120,192],[552,192],[552,120],[984,120],[984,192],[1416,192],[1416,384],[1488,384],[1488,576],[1416,576],[1416,840],[984,840],[984,912],[552,912],[552,840],[120,840],[120,576],[48,576],[48,384],[120,384]];
const reactor={x:768,y:150},gates=[{x:768,y:156},{x:1440,y:480},{x:768,y:880},{x:84,y:480}];
const centralFixtures=[
 {x:360,y:336,k:0,r:47,h:130},{x:1150,y:310,k:2,r:47,h:115},
 {x:340,y:708,k:1,r:46,h:80},{x:1180,y:610,k:1,r:46,h:80},{x:1080,y:710,k:3,r:39,h:96},
 {x:768,y:384,k:11,r:42,h:97,w:136},{x:660,y:768,k:3,r:39,h:96}
];
const decks=[
 {name:'Центральный отсек',color:'#b5b497',outline:centralOutline,fixtures:centralFixtures,links:{0:2,1:3,3:1}},
 {name:'Медблок',color:'#87c8bc',outline:[[180,192],[1368,192],[1368,384],[1488,384],[1488,576],[1368,576],[1368,840],[180,840]],fixtures:[{x:350,y:330,k:4,r:42,h:124,w:76},{x:350,y:520,k:4,r:42,h:124,w:76},{x:350,y:705,k:5,r:43,h:76,w:96},{x:660,y:355,k:8,r:48,h:148,w:86},{x:1150,y:345,k:5,r:38,h:76,w:92},{x:1060,y:675,k:5,r:48,h:80,w:100}],links:{1:0},station:{x:768,y:650,kind:'med',label:'Медстанция · +45 HP / +35 рассудка'},event:'cryo'},
 {name:'Реактор',color:'#d8ae69',outline:[[240,192],[552,192],[552,120],[984,120],[984,192],[1296,192],[1296,792],[984,792],[984,912],[552,912],[552,792],[240,792]],fixtures:[{x:440,y:335,k:6,r:52,h:130},{x:620,y:330,k:7,r:48,h:125},{x:890,y:430,k:9,r:84,h:150,w:185},{x:1100,y:630,k:6,r:58,h:140},{x:430,y:690,k:7,r:48,h:130}],links:{2:0},station:{x:768,y:710,kind:'power',label:'Терминал · выбрать питание'},event:'arc'},
 {name:'Грузовой отсек',color:'#d0a88a',outline:[[120,240],[1392,240],[1392,816],[120,816],[120,576],[48,576],[48,384],[120,384]],fixtures:[{x:400,y:350,k:1,r:55,h:90},{x:555,y:350,k:1,r:48,h:80},{x:430,y:646,k:1,r:60,h:95},{x:615,y:625,k:1,r:50,h:88},{x:1080,y:405,k:10,r:62,h:156,w:108},{x:1130,y:700,k:1,r:65,h:95},{x:1280,y:610,k:1,r:42,h:78}],links:{3:0},station:{x:760,y:700,kind:'cargo',label:'Тайник · 85 XP / +15% урона'},event:'steam'}
];
let layoutIndex=0,fixtures=centralFixtures,deckOutline=centralOutline;
const clearanceCache=[];
function makeClearance(){
 const a=new Uint8Array(W*H);
 for(let y=1;y<H-1;y++){
  const cuts=[];
  for(let i=0;i<deckOutline.length;i++){
   const [x1,y1]=deckOutline[i],[x2,y2]=deckOutline[(i+1)%deckOutline.length];
   if((y1>y)!==(y2>y))cuts.push(x1+(y-y1)*(x2-x1)/(y2-y1))
  }
  cuts.sort((x,y)=>x-y);
  for(let i=0;i<cuts.length;i+=2)a.fill(255,y*W+Math.ceil(cuts[i]),y*W+Math.floor(cuts[i+1]))
 }
 for(const {x,y,r} of fixtures){
  for(let dy=-r;dy<=r;dy++){
   const span=Math.ceil(Math.sqrt(r*r-dy*dy)),i=(y+dy)*W+x;
   a.fill(0,i-span,i+span+1)
  }
 }
 for(let i=W;i<a.length-W;i++)if(a[i])a[i]=Math.min(a[i],a[i-1]+3,a[i-W]+3,a[i-W-1]+4,a[i-W+1]+4);
 for(let i=a.length-W-1;i>=W;i--)if(a[i])a[i]=Math.min(a[i],a[i+1]+3,a[i+W]+3,a[i+W-1]+4,a[i+W+1]+4);
 return a
}

let clearance=clearanceCache[0]=makeClearance();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let runtime;
function fit(){const d=settings.quality==='low'?.8:Math.min(settings.quality==='high'?2:1.5,Math.max(1,window.devicePixelRatio||1));vw=canvas.clientWidth;vh=canvas.clientHeight;if(runtime)runtime.scale.resize(Math.round(vw*d),Math.round(vh*d));else{canvas.width=Math.round(vw*d);canvas.height=Math.round(vh*d)}ctx.setTransform(d,0,0,d,0,0);ctx.imageSmoothingEnabled=false;scale=Math.max(.64,Math.min(1.5,Math.min(vw/W,vh/H)));}
window.addEventListener('resize',fit);fit();
function blocked(x,y,r){return x<0||x>=W||y<0||y>=H||clearance[Math.floor(y)*W+Math.floor(x)]<3*r+2}
function move(o,dx,dy,r){if(!blocked(o.x+dx,o.y,r))o.x+=dx;if(!blocked(o.x,o.y+dy,r))o.y+=dy;}
function unlock(){gameAudio.init(settings);gameAudio.setScene(mode==='artifact'?'upgrade':mode)}
function sfx(name){gameAudio.play(name)}
let lastTap=null;function clearInput(){lastTap=null;$('dashMarker').hidden=true;keys.clear();joy={x:0,y:0,id:null};stick.hidden=true;thumb.style.transform='translate(-50%,-50%)'}
function visibleGame(on){gameAudio.setScene(mode==='artifact'?'upgrade':mode);$('app').setAttribute('data-mode',mode);hud.hidden=!on;stick.hidden=true;$('xpHud').hidden=!on;$('sanityHud').hidden=!on;const dynamic=touch()&&settings.dashMode==='dynamic';$('dash').hidden=dynamic;$('dynamicDashStatus').hidden=!dynamic;overlay.hidden=mode==='playing';fit();}
function btn(label,action,primary=false){const b=document.createElement('button');b.textContent=label;if(primary)b.className='primary';b.addEventListener('click',()=>{unlock();sfx('click');action()});panel.append(b);return b}
function html(s){panel.innerHTML=s}
function menu(){setDeck(0);panel.classList.remove('levelMenu');mode='menu';clearInput();game=null;$('app').style.setProperty('--infection','0');$('app').setAttribute('data-corruption','stable');visibleGame(false);html('<div class="menuMark"><div class="sector">СОБОР БЕЗДНЫ / СЕКТОР 07</div><h1 class="wordmark" aria-label="NECRONAUT: VOIDVEIN">NECRONAUT<span class="wordmarkSub">: VOIDVEIN</span></h1><p>Продержись пять минут на борту и убей Иш-Ваала.</p></div>');const form=document.createElement('div');form.className='nickForm';form.innerHTML='<label for="nickname">Никнейм</label><input id="nickname" maxlength="20" autocomplete="off" placeholder="Введите никнейм"><small>Рекорды сохраняются только в этом браузере.</small><div class="nickError" role="status"></div>';panel.append(form);const nick=form.querySelector('input');nick.value=ranking.nick;nick.oninput=()=>{if(ranking.valid(nick.value))ranking.save(nick.value);form.querySelector('.nickError').textContent=''};btn('Начать забег',()=>{if(!ranking.save(nick.value)){form.querySelector('.nickError').textContent='Никнейм: 2–20 букв, цифр, пробелов, дефисов или подчёркиваний.';nick.focus();return}start()},true);btn('Экспедиция · Чёрный ящик',()=>expeditionBrief(nick));btn('Локальный рейтинг',()=>leaderboard('menu'));btn('Бестиарий',()=>openFieldGuide());btn('Управление' ,()=>controls('menu'));btn('Настройки',()=>options('menu'));window.necroShell?.mount(panel,true);panel.insertAdjacentHTML('beforeend','<div class="version">v0.19.0 DEV 1.10　·　PAGES</div>')}
function controls(from){returnMode=from;mode='controls';visibleGame(false);html('<h2>Управление</h2>'+ (touch()?'<p>Коснитесь свободной области арены и тяните палец для перемещения. В динамическом режиме коснитесь арены ещё одним пальцем при удержании джойстика или дважды быстро коснитесь одной области. В фиксированном режиме нажмите кнопку «Рывок». Выбор режима находится в настройках.</p>':'<div class="keys">W A S D / ↑ ← ↓ →</div><p>Перемещение персонажа. Пробел или Shift — рывок. Esc — пауза.</p>')+'<p>Оружие автоматически атакует ближайшего противника в радиусе действия. Ручного прицеливания нет.</p><p>Уходите из круга до вспышки. Разлом выжигает рассудок, гравитация притягивает. Белые кристаллы особых врагов дают +4 очка рассудка. Светлые зоны с крестом и «Якорь сознания» восстанавливают рассудок. Рассудок измеряется в очках (начальный максимум 100). При 70 очках слышен шёпот, при 50 появляются фантомы. Развейте их рывком. При 30 очках и ниже урон Ока Бездны, щупалец и мутационных эволюций +25%, появляются метки. Мутант с биооружием сохраняет скорость. Первое биоубийство во время перезарядки рывка сокращает её на 1 с. Без биооружия скорость −20%. При 31–70 очках смешанный арсенал (технологическое и биологическое оружие) получает +8% урона. Выбор стабилизации даёт обычному оружию +8% урона при рассудке выше 70. При 10 очках теряете 2 HP каждые 4 с. При нуле входящий урон +50%, преследователь исчезает при восстановлении рассудка. Иш-Ваал приходит в 4:10. Убейте его и доживите до 5:00. Каждый пятый уровень предлагает три мутации или стабилизацию: +25 рассудка, фоновая потеря −15% за выбор (макс. −30%). Страж и Хор оставляют контейнеры: подберите контейнер, чтобы выбрать один из трёх артефактов. Артефакты действуют до конца забега; проклятые имеют цену. События появляются прямо на палубе. Встаньте в светящийся круг и неподвижно удерживайтесь 1,5 с для активации. Бой не останавливается. Цена и награда указаны у объекта. До 4 видов оружия, до 5 уровней каждого. Эволюции активируются автоматически. Рецепты есть в паузе. За забег можно трижды перебросить обычные улучшения.</p><p>Дробовик и импульс отталкивают врагов, дуговой разряд оглушает. Босс невосприимчив к контролю. Рывок защищает от урона, базовая перезарядка — 3 секунды. Страж появляется с '+fmt(MINI_TIMES.warden)+', Хор с '+fmt(MINI_TIMES.choir)+' после победы над Стражем. У Иш-Ваала три фазы; после атаки открывается ядро, урон по нему выше. На реакторе выберите один из четырёх режимов питания. Переходы между отсеками — через подписанные шлюзы. Постойте на светящейся площадке 0,75 с для активации станции; каждая используется один раз. Враги преследуют вас при переходе, а во время боя с боссом шлюзы блокируются. Паразит выжигает рассудок в бирюзовом круге. Панцирник фиксирует направление тарана, затем стоит две секунды: рывком обходите его и бейте в спину с бонусом к урону. У Шепчущего сплошная фиолетовая метка настоящая, тусклые призрачные — обман. Носитель выпускает мелких паразитов при смерти. Глушитель появляется раньше, с 0:55, в том числе рядом с мини-боссами. Он заряжает фиолетовое кольцо: выйдите из него, укройтесь за стеной или прервите заряд оглушением. Попадание замедляет на 35% и наносит урон. Перед рывком таранщик пригибается и оставляет след когтей на пути атаки. Плюющийся враг заряжает сгусток кислоты, его траекторию отмечают брызги. Светящиеся трещины на полу предупреждают об ударе Бездны.</p>');btn('Назад',()=>back(from))}
function save(){gameAudio.update(settings);try{localStorage.setItem('eh-settings',JSON.stringify(settings))}catch{}}
function options(from){returnMode=from;mode='settings';visibleGame(false);html('<h2>Настройки</h2>');for(const [k,label] of [['master','Общая громкость'],['music','Музыка'],['effects','Звуковые эффекты']]){const l=document.createElement('label');l.className='setting';l.innerHTML='<span>'+label+'<b>'+settings[k]+'%</b></span><input type="range" min="0" max="100" step="1" value="'+settings[k]+'">';l.querySelector('input').oninput=e=>{settings[k]=+e.target.value;l.querySelector('b').textContent=settings[k]+'%';save()};panel.append(l)}
const l=document.createElement('label');l.className='setting';l.innerHTML='<span>Качество изображения и эффектов</span><select><option value="low">Низкое</option><option value="medium">Среднее</option><option value="high">Высокое</option></select>';l.querySelector('select').value=settings.quality;l.querySelector('select').onchange=e=>{settings.quality=e.target.value;save()};panel.append(l);
const dashSelect=document.createElement('label');dashSelect.className='setting';dashSelect.innerHTML='<span>Управление рывком (сенсорное)</span><select><option value="dynamic">Динамическое — касанием</option><option value="fixed">Фиксированная кнопка</option></select><small>Динамический режим: второй палец на арене или двойное касание.</small>';dashSelect.querySelector('select').value=settings.dashMode;dashSelect.querySelector('select').onchange=e=>{settings.dashMode=e.target.value;save()};panel.append(dashSelect);
const check=document.createElement('label');check.innerHTML='<input type="checkbox" '+(settings.shake?'checked':'')+'> Тряска экрана';check.querySelector('input').onchange=e=>{settings.shake=e.target.checked;save()};panel.append(check);btn('Проверить звук',()=>sfx('preview'));btn('Проверить музыку',()=>sfx('musicPreview'));btn('Проверить тему босса',()=>sfx('bossMusicPreview'));btn('Сбросить настройки',()=>{settings={...defaults};save();options(from)});btn('Назад',()=>back(from));}
function back(from){if(from==='paused')pause();else menu()}
function start(runMode){setDeck(0);game={expedition:runMode==='expedition'?{log:false,samples:false,hold:0}:null,nickname:ranking.nick,p:{x:768,y:570,hp:100,dir:0,hit:0},enemies:[],shots:[],particles:[],flashes:[],impacts:[],blastId:0,t:0,spawn:.6,fire:0,kills:0,dealt:0,taken:0,shake:0,flash:0,xp:0,level:1,xpNeed:20,pickups:[],shotgun:0,disc:0,flame:0,blades:0,abyss:0,ready:{},effects:[],discs:[],rolls:3,rifle:1,coil:0,pulse:0,pulseCd:0,coilCd:0,speed:180,maxHp:100,upgradeCounts:{},rings:[],arcs:[],nav:null,sanity:100,maxSanity:100,accepted:false,depth:0,decay:0,ghosts:[],ghostAt:0,hunter:null,pool:null,nextPool:38,whisperAt:0,visions:[],visionCd:2,anomaly:null,nextAnomaly:15,anomalyCount:0,mutations:{},stabilizations:0,artifacts:{},artifactContainers:[],artifactReward:null,encounters:{next:0,seen:[],history:[],active:null,pending:null,fx:null},damageMult:1,cooldownMult:1,zoneSlow:1,minSanity:100,dashCd:0,dashLeft:0,dashDir:{x:1,y:0},moveDir:{x:1,y:0},dashActive:false,hostileShots:[],trails:[],firstCharger:false,firstSpitter:false};mode='playing';clearInput();musicTimer=0;visibleGame(true);updateHud();sfx('start');}
function pause(){if(!game)return;mode='paused';clearInput();visibleGame(false);html('<h2>Пауза</h2>'+equipment(game)+'<p class="statNote">Рассудок: '+sanityDisplay(game)+'<br>'+buildSummary(game)+(!game.accepted&&game.depth>=10?'<br>Зов Бездны · '+Math.floor(game.depth)+' / 60 с ниже 10 очков':'')+'<br>Мутации: '+mutationSummary(game)+(encounterStatus(game)?'<br>'+encounterStatus(game):'')+'</p>');btn('Продолжить',resume,true);btn('Управление',()=>controls('paused'));btn('Настройки',()=>options('paused'));window.necroShell?.mount(panel,true);btn('Главное меню',()=>{mode='confirm';html('<h2>Покинуть забег?</h2><p>Прогресс текущего забега будет потерян.</p>');btn('Покинуть',menu);btn('Отмена',pause,true)})}
function resume(){mode='playing';clearInput();visibleGame(true)}
function fmt(t){const n=Math.floor(t);return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
const EXPEDITION_RADIUS=48;
const EXPEDITION_HOLD=2;
const expeditionSites={
 log:{deck:3,x:1240,y:460,label:'Чёрный ящик'},
 samples:{deck:1,x:420,y:640,label:'Данные о заражении'},
 exit:{deck:0,x:768,y:760,label:'Эвакуация',radius:105,duration:16,samplesDuration:9}
};
function expeditionBrief(nick){
 if(!ranking.save(nick.value)){
  panel.querySelector('.nickError').textContent='Введите никнейм от 2 до 20 символов.';
  nick.focus();
  return;
 }
 mode='briefing';
 visibleGame(false);
 html('<h2>Чёрный ящик</h2><p>Убейте Стража, заберите журнал из грузового отсека и удержите эвакуационную площадку. На операцию даётся 5 минут.</p><p>Маяк поднимает тревогу. Данные из медблока содержат коды допуска, которые сокращают эвакуацию с 16 до 9 секунд.</p>');
 btn('Начать экспедицию',startExpedition,true);
 btn('Назад',menu);
}
function startExpedition(){
 start('expedition');
}
function expeditionTarget(g){
 const mission=g.expedition;
 if(!mission)return null;
 if(!mission.log)return expeditionSites.log;
 if(!mission.samples&&layoutIndex===expeditionSites.samples.deck)return expeditionSites.samples;
 return expeditionSites.exit;
}
function expeditionDuration(g,target){
 if(target!==expeditionSites.exit)return EXPEDITION_HOLD;
 return g.expedition.samples?target.samplesDuration:target.duration;
}
function expeditionAlarm(g){
 return g.expedition?.alarm&&layoutIndex===expeditionSites.exit.deck;
}
function expeditionStatus(g){
 const target=expeditionTarget(g);
 if(!target)return '';
 if(!g.defeatedMinis?.warden)return 'Одолейте Стража, чтобы открыть грузовой отсек';
 if(layoutIndex!==target.deck){
  if(!g.expedition.log)return 'Чёрный ящик → Грузовой отсек';
  const optional=g.expedition.samples?'':' · Коды допуска в медблоке';
  return 'Эвакуация → Центральный отсек'+optional;
 }
 if(target===expeditionSites.exit){
  const remaining=Math.ceil(expeditionDuration(g,target)-g.expedition.hold);
  return g.expedition.alarm?'Тревога · удерживайте зону ещё '+remaining+' с':'Войдите в зону эвакуации · '+remaining+' с';
 }
 if(g.expedition.hold>0)return target.label+' · '+(100*Math.min(1,g.expedition.hold/EXPEDITION_HOLD)).toFixed(0)+'%';
 return target.label+' · стойте в круге 2 с';
}
function stepExpedition(g,dt){
 const target=expeditionTarget(g);
 const extracting=target===expeditionSites.exit;
 if(!target||!g.defeatedMinis?.warden||layoutIndex!==target.deck||
    (!extracting&&(g.moving||g.dashActive))||dist(g.p,target)>(target.radius??EXPEDITION_RADIUS)){
  if(g.expedition)g.expedition.hold=0;
  return;
 }
 if(extracting&&!g.expedition.alarm){
  g.expedition.alarm=true;
  g.spawn=Math.min(g.spawn,.25);
  sfx('warning');
 }
 g.expedition.hold+=dt;
 if(g.expedition.hold<expeditionDuration(g,target))return;
 g.expedition.hold=0;
 if(target===expeditionSites.exit){
  finish(true);
  return;
 }
 if(target===expeditionSites.log)g.expedition.log=true;
 else g.expedition.samples=true;
 sfx('xp');
}
function finish(win){
 if(!game)return;
 if(!game.resultRecord){
  endEncounter(game,false);
  expireEncounter(game,false);
  game.resultRecord={playerId:ranking.playerId,nickname:game.nickname,seconds:Math.floor(game.t),kills:game.kills,level:game.level,won:win};
  if(!game.expedition)ranking.result=game.resultRecord;
  clearInput();sfx(win?'victory':'death')
 }
 showResult()
}
function showResult(){
 const record=game.resultRecord,win=record.won;
 mode='result';visibleGame(false);
 const mission=game.expedition;
 const title=mission
  ? (win?'Эвакуация завершена':game.p.hp>0?'Окно эвакуации закрыто':'Вы погибли')
  : (win?'Забег завершён — победа':game.t>=300&&game.p.hp>0?'Время вышло · Иш-Ваал выжил':'Вы погибли');
 html('<h2 style="color:'+(win?'#d9ba77':'#df7979')+'">'+title+'</h2>');
 if(mission){
  const report=document.createElement('p');
  report.className='statNote';
  report.textContent=win?'Чёрный ящик доставлен'+(mission.samples?' · данные о заражении доставлены':'')+'.':'Груз не эвакуирован.';
  panel.append(report);
 }
 for(const [label,v] of [['Время выживания',fmt(game.t)],['Уничтожено противников',game.kills],['Нанесено урона',game.dealt],['Получено урона',game.taken],['Достигнутый уровень',game.level],['Минимум рассудка',Math.round(game.minSanity)],['Получено мутаций',Object.values(game.mutations).reduce((a,b)=>a+b,0)]]){
  let d=document.createElement('div');d.className='resultline';d.innerHTML='<span>'+label+'</span><strong>'+v+'</strong>';panel.append(d)
 }
 if(ownedArtifacts(game).length){const d=document.createElement('p');d.className='statNote';d.textContent='Артефакты: '+ownedArtifacts(game).map(a=>a.name).join(', ');panel.append(d)}
 if(game.encounters?.history.length){const d=document.createElement('p');d.className='statNote';d.textContent='События: '+game.encounters.history.filter(e=>e.status==='complete').length+' завершено · '+game.encounters.history.filter(e=>e.status==='failed').length+' не выполнено';panel.append(d)}
 if(!mission)renderScoreSave(record);
 btn('Повторить забег',mission?startExpedition:start,true);
 if(!mission)btn('Локальный рейтинг',()=>leaderboard('result'));
 btn('Главное меню',menu)
}
function renderScoreSave(record){
 // The same result owns the same status element and in-flight request across screens.
 if(game.scoreBox){panel.append(game.scoreBox);return}
 const wrap=document.createElement('div');wrap.className='scoreBox';game.scoreBox=wrap;
 let caption=document.createElement('div');caption.textContent='Очки: '+ranking.score(record.seconds,record.kills,record.won);wrap.append(caption);
 let status=document.createElement('small');status.setAttribute('role','status');wrap.append(status);panel.append(wrap);
 const retry=document.createElement('button');retry.textContent='Повторить сохранение';retry.hidden=true;wrap.append(retry);
 let pending=false,settled=false;
 async function send(){
  if(pending||settled)return;
  pending=true;retry.hidden=true;status.textContent='Сохранение результата…';
  try{
   const result=await ranking.submit(record),score=result?.score,best=result?.best?.score;
   if(!Number.isInteger(score)||!Number.isInteger(best)||best<score)throw Error('Некорректный ответ рейтинга');
   if(best>score)status.textContent='Личный рекорд не побит · лучший результат: '+best;
   else if(result.recordUpdated===true)status.textContent='Новый личный рекорд: '+best+'!';
   else status.textContent='Результат совпал с личным рекордом: '+best;
   settled=true
  }catch(e){
   if(e?.code==='BUILD_OUTDATED'){settled=true;status.textContent='Эта сборка устарела. Обновите игру для участия в рейтинге.'}
   else{status.textContent='Не удалось сохранить результат. Проверьте настройки хранения данных браузера.';retry.hidden=false}
  }finally{pending=false}
 }
 retry.onclick=send;send()
}
function leaderboard(from){mode='leaderboard';visibleGame(false);html('<h2>Локальный рейтинг</h2><p>Лучшие результаты на этом устройстве. Очки = устранения × 100 + секунды выживания + 1000 за победу.</p>');const table=document.createElement('div');table.className='leaderTable';panel.append(table);async function show(){table.textContent='Загрузка…';try{const rows=await ranking.get();table.replaceChildren();if(!rows.length){table.textContent='Пока нет рекордов. Станьте первым!';return}const head=document.createElement('div');head.className='leaderRow header';for(const label of ['№','Ник','Очки','Время']){const d=document.createElement('span');d.textContent=label;head.append(d)}table.append(head);rows.forEach((e,i)=>{const row=document.createElement('div');row.className='leaderRow';for(const v of [i+1,e.nickname,e.score,fmt(e.seconds)]){const d=document.createElement('span');d.textContent=String(v);row.append(d)}table.append(row)})}catch{table.textContent='Таблица временно недоступна.'}}btn('Обновить',show);btn('Назад',()=>{if(from==='result'&&game?.resultRecord){showResult()}else menu()});show()}
$('pause').onclick=pause;addEventListener('keydown',e=>{if((mode==='playing'||mode==='paused')&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Escape'].includes(e.key))e.preventDefault();if(e.key==='Escape'&&!e.repeat){if(mode==='playing')pause();else if(mode==='paused')resume();else if(mode==='controls'||mode==='settings')back(returnMode);else if(mode==='fieldGuide')menu();return}keys.add(e.code);if(mode==='playing'&&!e.repeat&&(e.code==='Space'||e.code==='ShiftLeft'||e.code==='ShiftRight')){e.preventDefault();triggerDash()}});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{if(mode==='playing')pause();clearInput()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')pause();gameAudio.visible(document.hidden)});
function inputDir(){return {x:(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joy.x,y:(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+joy.y}}
function triggerDash(){if(mode!=='playing'||!game||game.dashCd>0)return false;let g=game,dir=inputDir(),m=Math.hypot(dir.x,dir.y);g.dashDir=m>.1?{x:dir.x/m,y:dir.y/m}:{...g.moveDir};g.dashCd=hasArtifact(g,"dashCoil")?2.5:3;g.mutantDashRefunded=false;g.dashLeft=.18;g.dashAt=g.t;g.dashEnd=g.t+.18;g.dashActive=true;sfx('dash');updateHud();return true}
$('dash').addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'){e.preventDefault();triggerDash()}});
$('dash').onclick=()=>triggerDash();
function dashMove(g,dt){const p=g.p;g.dashActive=g.dashLeft>0;if(!g.dashActive)return false;const t=Math.min(dt,g.dashLeft),ease=u=>u-.7*Math.sin(2*Math.PI*u)/(2*Math.PI),d=129.6*(ease(1-(g.dashLeft-t)/.18)-ease(1-g.dashLeft/.18)),n=Math.max(1,Math.ceil(d/6));for(let i=0;i<n;i++){let nx=p.x+g.dashDir.x*d/n,ny=p.y+g.dashDir.y*d/n;if(blocked(nx,ny,R)){g.dashLeft=0;g.dashEnd=g.t;break}p.x=nx;p.y=ny;const prev=g.trails.at(-1);if(!prev||dist(prev,p)>7)g.trails.push({x:nx,y:ny,life:.22,a:Math.atan2(g.dashDir.y,g.dashDir.x)})}g.dashLeft=Math.max(0,g.dashLeft-t);return true}
function hurt(amount){const g=game,p=g.p;if(p.hp<=0||p.hit>0||g.dashActive)return false;let damage=Math.min(p.hp,Math.ceil(amount*(g.sanity<=0?1.5:1)*(g.power==='shield'?.75:1)));p.hp-=damage;g.taken+=damage;setSanity(g,g.sanity-9);p.hit=.65;g.shake=.18;g.flash=.15;sfx('hurt');return true}
function stickMove(e){const dx=e.clientX-joy.ox,dy=e.clientY-joy.oy,len=Math.hypot(dx,dy),m=stick.offsetWidth*.32;joy.x=dx/Math.max(m,len);joy.y=dy/Math.max(m,len);thumb.style.transform='translate(calc(-50% + '+joy.x*m+'px),calc(-50% + '+joy.y*m+'px))'}
function showDashMark(e){const marker=$('dashMarker'),r=$('app').getBoundingClientRect();marker.hidden=false;marker.style.left=(e.clientX-r.left)+'px';marker.style.top=(e.clientY-r.top)+'px';marker.className='';void marker.offsetWidth;marker.className='dashPulse'}
$('dashMarker').addEventListener('animationend',()=>{$('dashMarker').hidden=true});
canvas.onpointerdown=e=>{if(mode!=='playing'||e.pointerType==='mouse')return;e.preventDefault();const dynamic=settings.dashMode==='dynamic';
 if(joy.id!==null){if(dynamic&&e.pointerId!==joy.id&&triggerDash())showDashMark(e);return}
 const now=performance.now(),double=dynamic&&lastTap&&now-lastTap.t<=320&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<=75;lastTap=null;
 if(double&&triggerDash())showDashMark(e);
 joy={x:0,y:0,id:e.pointerId,ox:e.clientX,oy:e.clientY,started:now,moved:false,dashed:!!double};stick.hidden=false;
 const appRect=$('app').getBoundingClientRect();stick.style.left=(e.clientX-appRect.left-stick.offsetWidth/2)+'px';stick.style.top=(e.clientY-appRect.top-stick.offsetHeight/2)+'px';canvas.setPointerCapture(e.pointerId);stickMove(e)};
canvas.onpointermove=e=>{if(e.pointerId===joy.id){if(Math.hypot(e.clientX-joy.ox,e.clientY-joy.oy)>15)joy.moved=true;stickMove(e)}};
for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>{if(e.pointerId===joy.id){if(ev==='pointerup'&&settings.dashMode==='dynamic'&&!joy.moved&&!joy.dashed&&performance.now()-joy.started<250)lastTap={t:performance.now(),x:e.clientX,y:e.clientY};else lastTap=null;joy={x:0,y:0,id:null};stick.hidden=true;thumb.style.transform='translate(-50%,-50%)'}});
const CELL=25,COLS=Math.ceil(W/CELL),ROWS=Math.ceil(H/CELL),N=COLS*ROWS;
const center=i=>({x:(i%COLS+.5)*CELL,y:(Math.floor(i/COLS)+.5)*CELL});
let passable=Array.from({length:N},(_,i)=>{const p=center(i);return !blocked(p.x,p.y,17)});
function setDeck(id){
 if(id===layoutIndex)return;
 layoutIndex=id;fixtures=decks[id].fixtures;deckOutline=decks[id].outline;
 clearance=clearanceCache[id]??(clearanceCache[id]=makeClearance());
 passable=Array.from({length:N},(_,i)=>{const p=center(i);return !blocked(p.x,p.y,17)});
}
const gateInward=[{x:0,y:1},{x:-1,y:0},{x:0,y:-1},{x:1,y:0}];
function deckState(g,id){
 g.deckStates??={};
 return g.deckStates[id]??(g.deckStates[id]={pickups:[],used:false,nextEvent:0,disabledUntil:0});
}
const deckKey={1:'warden',2:'choir',3:'warden'};
function deckUnlocked(g,id){return id===0||g.labShip||!!g.defeatedMinis?.[deckKey[id]]}
function deckRequirement(id){return deckKey[id]==='choir'?'Победи Хор':'Победи Стража'}
function unlockDecks(g,e){
 if(!e.mini||g.defeatedMinis?.[e.kind])return;
 (g.defeatedMinis??={})[e.kind]=true;
 if(['warden','choir'].includes(e.kind)&&!g.labAttack&&!g.labBestiary&&!g.labBoss&&!g.labWeapon&&!g.labShip){
  (g.artifactContainers??=[]).push({x:e.x,y:e.y,deck:layoutIndex,id:e.kind});
 }
 g.evoNotice={text:e.kind==='warden'?'Открыты Медблок и Грузовой отсек':'Реактор разблокирован',until:g.t+6};
 sfx('pulse')
}
function changeDeck(g,id,gate){
 if(id===layoutIndex||g.boss?.hp>0||!deckUnlocked(g,id))return false;
 const old=layoutIndex;
 deckState(g,old).pickups=g.pickups;
 // Physical hatch passage: player, health, upgrades and enemies all persist.
 setDeck(id);g.deck=id;const state=deckState(g,id),inward=gateInward[gate],entry=gates[gate];
 g.p.x=entry.x+inward.x*100;g.p.y=entry.y+inward.y*100;
 g.pickups=state.pickups;g.deckReady=g.t+3.5;g.stationHold=0;
 g.hostileShots=[];g.shots=[];g.arcs=[];g.effects=[];g.rings=[];g.discs=[];g.particles=[];g.impacts=[];g.trails=[];g.flashes=[];g.visions=[];g.ghosts=[];g.pool=null;g.hunter=null;g.anomaly=null;g.nav=null;g.shipEvent=null;
 g.dashLeft=0;g.dashActive=false;g.dashEnd=g.t;g.zoneSlow=1;
 // The pack follows; stagger the spawn positions away from the arrival hatch.
 const arrived=[];
 for(const e of g.enemies){
  if(e.hp<=0)continue;
  let best=null,score=-Infinity;
  for(let i=0;i<32;i++){
   const a=Math.atan2(inward.y,inward.x)+(i%9-4)*.29,r=230+Math.floor(i/9)*90;
   const q={x:g.p.x+Math.cos(a)*r,y:g.p.y+Math.sin(a)*r};
   if(blocked(q.x,q.y,e.r)||arrived.some(o=>dist(o,q)<o.r+e.r+18))continue;
   const value=500-dist(q,g.p)-(clearPath(g.p,q,3)?0:65);
   if(value>score){score=value;best=q}
  }
  if(!best)for(let y=240;y<840&&!best;y+=48)for(let x=180;x<1400;x+=48){const q={x,y};if(!blocked(x,y,e.r)&&dist(q,g.p)>220&&!arrived.some(o=>dist(o,q)<o.r+e.r+18)){best=q;break}}
  if(best){Object.assign(e,best);arrived.push(e)}
  if(e.jammer)resetJammer(e,g.t+3);e.kvx=e.kvy=0;e.state='chase';e.cd=Math.max(e.cd||0,1.4);e.wind=0;e.mirages=[];e.recoverUntil=0;e.braceUntil=0;e.stunUntil=0;e.recoilUntil=0;e.healthUntil=0;e.marks=[];e.lanes=[];e.beamFx=[];e.volley=null;
 }
 state.nextEvent=Math.max(state.nextEvent,g.t+5);
 g.evoNotice={text:decks[id].name,until:g.t+3};sfx('split');
 return true
}
const powerModes={
 shield:{name:'Защитный контур',desc:'Входящий урон −25%. Стабильное питание.'},
 weapon:{name:'Форсаж оружия',desc:'Интервалы атак ×0,72. Аномалии появляются на 25% чаще.'},
 discharge:{name:'Аварийный разряд',desc:'Каждые 20 с при врагах рядом: импульс 110 урона в радиусе 270.'},
 anchor:{name:'Подавление Бездны',desc:'Пассивная потеря рассудка −60%. Урон от прямых атак не меняется.'}
};
function reactorMenu(g){
 if(g.power)return;
 mode='reactor';clearInput();visibleGame(false);
 html('<h2>Реактор · распределение энергии</h2><p>Один режим на весь забег. Выбор отключает аварийные перегрузки в реакторе.</p>');
 for(const [id,q] of Object.entries(powerModes))btn(q.name+' · '+q.desc,()=>{if(choosePower(g,id)){resume();updateHud()}});
 btn('Отложить',()=>{g.stationReady=g.t+4;resume()});
}
function choosePower(g,id){
 if(g.power||!powerModes[id])return false;
 g.power=id;const st=deckState(g,2);st.used=true;st.disabledUntil=Infinity;
 g.shipEvent=null;
 if(id==='discharge')g.powerReady=g.t;
 g.evoNotice={text:powerModes[id].name,until:g.t+4};sfx('pulse');return true
}
function attackCooldown(g){return g.cooldownMult*(g.power==='weapon'?.72:1)*(overchargeActive(g)?.85:1)}
function powerStep(g){
 if(g.power!=='discharge'||g.t<(g.powerReady||0))return;
 const targets=g.enemies.filter(e=>e.hp>0&&dist(g.p,e)<=270&&clearPath(g.p,e,2));
 if(!targets.length)return;
 g.powerReady=g.t+20;
 g.rings.push({x:g.p.x,y:g.p.y,life:.45,r:270,power:true});
 for(const e of targets)damageEnemy(e,110,'coil');
 sfx('pulse');g.evoNotice={text:'Аварийный разряд',until:g.t+2}
}
// Optional encounters: at most three unique offers, before the final boss.
const encounterTimes=[40,110,185];
let encounterSeedCounter=0;
// Keep event selection separate from enemy spawns and upgrades; a skip must not
// advance the gameplay RNG or change the next wave merely by opening a menu.
function encounterRandom(g){
 const state=g.encounters;
 if(state.rng===undefined){
  const seed=globalThis.crypto?.getRandomValues?.(new Uint32Array(1))[0];
  state.rng=seed??((Date.now()^Math.imul(++encounterSeedCounter,2654435761))>>>0)
 }
 state.rng=(Math.imul(state.rng,1664525)+1013904223)>>>0;
 return state.rng/4294967296
}
const encounterHold=1.5,encounterRadius=48,encounterLifetime=25;
const encounterDefs={
 distress:{name:'Сигнал бедствия',color:'#79d2e3',price:'−12 рассудка',reward:g=>distressTarget(g)+' врагов / 20 с · +35 XP, 10 HP',cost:g=>g.sanity>=12},
 altar:{name:'Алтарь Бездны',color:'#c19ae9',price:'−25 рассудка',reward:()=>'+10% баз. урона',cost:g=>g.sanity>=25},
 cache:{name:'Аварийный контейнер',color:'#e5b96e',price:'−12 HP',reward:()=> '20 HP, 20 рассудка или 30 XP',cost:g=>g.p.hp>12},
 reactor:{name:'Нестабильный реактор',color:'#e88e74',price:'−12 рассудка',reward:()=> '15 с: интервал атак −15%, потеря рассудка +50%',cost:g=>g.sanity>=12}
};
function distressTarget(g){return g.t<75?5:g.t<150?7:8}
function overchargeActive(g){const a=g.encounters?.active;return a?.id==='reactor'&&g.t<a.until}
function encounterNotice(g,text){g.evoNotice={text,until:g.t+4}}
function endEncounter(g,success){
 const state=g.encounters,a=state?.active;if(!a)return;
 a.entry.status=success?'complete':'failed';state.active=null;
 if(a.id==='distress'&&success){
  g.xp+=35;g.p.hp=Math.min(g.maxHp,g.p.hp+10);sfx('xp');encounterNotice(g,'Сигнал: +35 XP · лечение 10 HP')
 }else if(a.id==='distress')encounterNotice(g,'Сигнал потерян');
 else encounterNotice(g,success?'Перегрузка завершена':'Перегрузка прервана')
}
function expireEncounter(g,notify=true){
 const state=g.encounters,q=state?.pending;if(!q)return;
 q.entry.status='skipped';state.pending=null;
 if(notify)encounterNotice(g,'Событие недоступно')
}
function encounterPosition(g){
 const p=g.p,station=decks[layoutIndex].station;
 const valid=q=>!blocked(q.x,q.y,55)&&gates.every(gate=>dist(gate,q)>115)&&(!station||dist(q,station)>110)&&
  (!g.anomaly||dist(q,g.anomaly)>g.anomaly.r+64)&&(!g.pool||dist(q,g.pool)>110);
 // Deterministic geometry search; no combat RNG is consumed by a skipped event.
 const start=(Math.floor(g.t)+layoutIndex*7)%32;
 for(const r of [215,275,160,330])for(let i=0;i<32;i++){
  const a=(start+i)*Math.PI/16,q={x:Math.round(p.x+Math.cos(a)*r),y:Math.round(p.y+Math.sin(a)*r)};
  if(valid(q)&&clearPath(p,q,R))return q
 }
 // A fallback reachable through normal corridors, even without direct line of sight.
 const nav=navField(p);if(!nav)return null;
 let best=null,score=Infinity;
 for(let i=0;i<N;i++){
  if(nav.d[i]<0)continue;const q=center(i),d=dist(p,q);
  if(d<140||d>360||!valid(q))continue;
  const s=Math.abs(d-215)+nav.d[i]*3;if(s<score){score=s;best=q}
 }
 return best
}
function offerEncounter(g,random=()=>encounterRandom(g)){
 const state=g.encounters;
 if(mode!=='playing'||game!==g||!state||state.pending||state.active||g.p.hp<=0||g.boss||g.t>=235||
    state.next>=encounterTimes.length||g.t<encounterTimes[state.next]||g.t<(state.retryAt||0)||
    g.labAttack||g.labBestiary||g.labBoss||g.labWeapon||g.labShip)return false;
 const q=encounterPosition(g);if(!q){state.retryAt=g.t+.75;return false}
 const pool=Object.keys(encounterDefs).filter(id=>!state.seen.includes(id));
 const id=pool[Math.min(pool.length-1,Math.floor(random()*pool.length))];
 state.next++;state.seen.push(id);
 const entry={id,status:'available'};state.history.push(entry);
 state.pending={...q,id,entry,deck:layoutIndex,until:Math.min(g.t+encounterLifetime,235),hold:0};
 return true
}
function acceptEncounter(g,q,random=()=>encounterRandom(g)){
 const state=g.encounters,d=encounterDefs[q.id],entry=q.entry;
 if(!d||!state||state.pending!==q||entry.status!=='available'||state.active||!d.cost(g)||mode!=='playing'||
    g.p.hp<=0||q.deck!==layoutIndex||g.t>=q.until||q.hold<encounterHold||g.dashActive||g.moving||dist(g.p,q)>encounterRadius||!clearPath(g.p,q,R))return false;
 const id=q.id;
 state.pending=null;state.fx={x:q.x,y:q.y,id,deck:q.deck,until:g.t+.8};entry.status='complete';
 if(id==='distress'){
  setSanity(g,g.sanity-12);entry.status='active';state.active={id,until:g.t+20,startKills:g.kills,goal:distressTarget(g),entry}
 }else if(id==='altar'){
  setSanity(g,g.sanity-25);g.damageMult+=.1;encounterNotice(g,'Алтарь: баз. урон +10%')
 }else if(id==='cache'){
  g.p.hp-=12;g.taken+=12;
  const rewards=['xp','hp'];if(g.sanity<g.maxSanity)rewards.push('sanity');
  const reward=rewards[Math.min(rewards.length-1,Math.floor(random()*rewards.length))];
  if(reward==='hp'){const gained=Math.min(20,g.maxHp-g.p.hp);g.p.hp+=gained;encounterNotice(g,'Контейнер: +'+gained+' HP')}
  else if(reward==='sanity'){const gained=Math.min(20,g.maxSanity-g.sanity);setSanity(g,g.sanity+gained);encounterNotice(g,'Контейнер: +'+Math.round(gained)+' рассудка')}
  else{g.xp+=30;encounterNotice(g,'Контейнер: +30 XP')}
 }else{
  setSanity(g,g.sanity-12);entry.status='active';state.active={id,until:g.t+15,entry}
 }
 sfx('upgrade');return true
}
function tickEncounter(g,dt){
 const state=g.encounters;if(!state||mode!=='playing')return;
 const a=state.active;
 if(a){
  if(a.id==='distress'){
   if(g.t<=a.until&&g.kills-a.startKills>=a.goal)endEncounter(g,true);
   else if(g.t>=a.until)endEncounter(g,false)
  }else if(g.t>=a.until)endEncounter(g,true)
 }
 const q=state.pending;if(!q)return;
 if(g.t>=q.until||g.boss){expireEncounter(g);return}
 const ok=q.deck===layoutIndex&&!g.dashActive&&!g.moving&&dist(g.p,q)<=encounterRadius&&clearPath(g.p,q,R)&&encounterDefs[q.id].cost(g);
 q.hold=ok?Math.min(encounterHold,q.hold+dt):0;
 if(q.hold>=encounterHold)acceptEncounter(g,q)
}
function encounterDirection(p,q){
 const dirs=['→','↘','↓','↙','←','↖','↑','↗'];return dirs[(Math.round(Math.atan2(q.y-p.y,q.x-p.x)/(Math.PI/4))+8)%8]
}
function encounterStatus(g){
 const state=g.encounters,a=state?.active,q=state?.pending;
 if(a){
  const left=Math.max(0,Math.ceil(a.until-g.t));
  return a.id==='distress'?'Сигнал: '+Math.min(a.goal,g.kills-a.startKills)+'/'+a.goal+' · '+left+' с':'Перегрузка · '+left+' с'
 }
 if(!q)return '';
 const left=Math.max(0,Math.ceil(q.until-g.t)),d=encounterDefs[q.id];
 if(q.deck!==layoutIndex)return d.name+' · '+decks[q.deck].name+' · '+left+' с';
 if(dist(g.p,q)<=encounterRadius){
  if(!d.cost(g))return d.name+' · '+(q.id==='cache'?'мало HP':'мало рассудка');
  return d.name+' · стойте '+Math.max(0,encounterHold-q.hold).toFixed(1)+' с'
 }
 return encounterDirection(g.p,q)+' '+d.name+' · '+left+' с'
}
function shipStep(g,dt){
 if(g.labAttack||g.labBestiary||g.labBoss||g.labWeapon&&!g.labShip)return;
 const id=layoutIndex,deck=decks[id],st=deckState(g,id),p=g.p;
 if(!g.boss?.hp&&g.t>=(g.deckReady||0)&&g.moving){
  for(const [key,target] of Object.entries(deck.links)){
   const i=+key;
   if(dist(p,gates[i])<37){if(!deckUnlocked(g,target)){if(g.t>=(g.lockHintAt||0)){g.evoNotice={text:deckRequirement(target),until:g.t+2};g.lockHintAt=g.t+2}break}const entry=+Object.keys(decks[target].links).find(k=>decks[target].links[k]===id);changeDeck(g,target,entry);return}
  }
 }
 if(deck.station&&!st.used&&g.t>=(g.stationReady||0)&&dist(p,deck.station)<50&&!g.dashActive){
  g.stationHold=(g.stationHold||0)+dt;
  if(g.stationHold>=.75){
   g.stationHold=0;
   if(deck.station.kind==='power'){reactorMenu(g);return}
   st.used=true;
   if(deck.station.kind==='med'){p.hp=Math.min(g.maxHp,p.hp+45);setSanity(g,g.sanity+35)}
   if(deck.station.kind==='cargo'){g.xp+=85;g.damageMult+=.15}
   g.evoNotice={text:deck.station.kind==='med'?'Медстанция активирована':deck.station.kind==='cargo'?'Тайник вскрыт':'Перегрузки отключены',until:g.t+3};sfx('xp')
  }
 }else g.stationHold=0;
 if(!deck.event)return;
 if(!g.shipEvent&&g.t>=st.nextEvent&&g.t>=st.disabledUntil){
  const spots=[{x:768,y:270},{x:280,y:520},{x:1250,y:520},{x:768,y:720}].filter(q=>!blocked(q.x,q.y,20));
  if(!spots.length)return;
  const q=spots[Math.floor(Math.random()*spots.length)];g.shipEvent={...q,type:deck.event,r:deck.event==='steam'?88:100,arm:g.t+1.45,until:g.t+4.6,tick:0};
  st.nextEvent=g.t+12+Math.random()*9;sfx('warning');
 }
 const e=g.shipEvent;if(!e)return;
 if(g.t>=e.until){g.shipEvent=null;return}
 if(g.t>=e.arm&&dist(p,e)<e.r+R&&!g.dashActive){
  if(e.type==='cryo')g.zoneSlow=Math.min(g.zoneSlow,.58);
  if(g.t>=e.tick){e.tick=g.t+.9;hurt(e.type==='arc'?15:e.type==='steam'?11:7)}
 }
}
const neighbors=i=>{const x=i%COLS,y=Math.floor(i/COLS),a=[];if(x>0)a.push(i-1);if(x<COLS-1)a.push(i+1);if(y>0)a.push(i-COLS);if(y<ROWS-1)a.push(i+COLS);return a};
function clearPath(a,b,r){let d=dist(a,b),n=Math.max(1,Math.ceil(d/8));for(let i=1;i<=n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,r))return false;return true}
function cellAt(p){return clamp(Math.floor(p.x/CELL),0,COLS-1)+clamp(Math.floor(p.y/CELL),0,ROWS-1)*COLS}
function nearestCell(p,r,field=null){const i=cellAt(p),x=i%COLS,y=Math.floor(i/COLS);let best=-1,score=Infinity;for(let yy=Math.max(0,y-3);yy<=Math.min(ROWS-1,y+3);yy++)for(let xx=Math.max(0,x-3);xx<=Math.min(COLS-1,x+3);xx++){const j=yy*COLS+xx;if(!passable[j]||(field&&field[j]<0))continue;const c=center(j),d=dist(p,c);if(d<score&&clearPath(p,c,r)){score=d;best=j}}return best}
function navField(p){let target=nearestCell(p,15);if(target<0)return null;let d=new Int16Array(N);d.fill(-1);let q=new Int32Array(N),a=0,b=1;q[0]=target;d[target]=0;while(a<b){let i=q[a++];for(const j of neighbors(i))if(passable[j]&&d[j]<0&&clearPath(center(i),center(j),17)){d[j]=d[i]+1;q[b++]=j}}return {d,target,until:game.t+.3}}
function chase(e,p,dt){let target=p;if(!clearPath(e,p,e.r)){const f=game.nav?.d;if(f){let i=nearestCell(e,e.r,f);if(i>=0){let c=center(i),next=i;for(let j of neighbors(i))if(f[j]>=0&&f[j]<f[next]&&clearPath(e,center(j),e.r))next=j;target=next===i?c:center(next)}}}const a=Math.atan2(target.y-e.y,target.x-e.x);e.dir=a;const speed=Math.min(e.speed*dt,dist(e,target));move(e,Math.cos(a)*speed,Math.sin(a)*speed,e.r)}
// Collision-aware impulses, with resistance and a brief stun immunity window.
function combatReaction(e,kind,angle,blast){
 const g=game;if(e.hp<=0||e.elder||e.mini)return;
 if(kind==='shotgun'&&blast!=null&&e.lastBlast===blast)return;
 if(kind==='shotgun')e.lastBlast=blast;
 const force=({rifle:45,shotgun:300,pulse:230,disc:100,blades:55,abyss:90,lash:45})[kind]||0;
 const resist=e.kind==='shellback'?.35:e.state==='charge'?.24:e.special==='charger'?.54:e.jammer?.58:e.fast?1.12:.86;
 if(force){
  e.kvx=clamp((e.kvx||0)+Math.cos(angle)*force*resist,-320,320);e.kvy=clamp((e.kvy||0)+Math.sin(angle)*force*resist,-320,320);
  if((kind==='shotgun'||kind==='pulse')&&e.state!=='charge')e.recoilUntil=Math.max(e.recoilUntil||0,g.t+(e.special==='charger'?.10:.20))
 }
 if(kind==='coil'&&e.state!=='charge'&&g.t>=(e.stunReady||0)){
  e.stunUntil=g.t+(e.special?.33:.58);e.stunReady=g.t+1.35;
  if(e.state==='windup'){e.state='chase';e.cd=Math.max(e.cd||0,.8)}
 }
}
function reactionStep(e,g,dt){
 if(e.kvx||e.kvy){
  const dx=e.kvx*dt,dy=e.kvy*dt,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/5));
  for(let i=0;i<n;i++)move(e,dx/n,dy/n,e.r);
  const decay=Math.exp(-9*dt);e.kvx*=decay;e.kvy*=decay;
  if(Math.hypot(e.kvx,e.kvy)<3)e.kvx=e.kvy=0;
 }
 return e.stunUntil>g.t||e.recoilUntil>g.t;
}
function muzzle(g,kind,a,evo=false){
 const p=g.p;p.fired=g.t;p.aim=a;p.weaponKick=kind==='shotgun'?1:.58;
 g.flashes.push({x:p.x+Math.cos(a)*28,y:p.y-30+Math.sin(a)*28,a,kind,evo,at:g.t,life:kind==='shotgun'?.17:.12});
 if(kind==='shotgun')g.shake=Math.max(g.shake,.095);
}
function damageEnemy(e,amount,kind='rifle',angle=null,blast=null){if(e.hp<=0)return;const g=game,raw=Math.round(amount*g.damageMult*sanityDamageFactor(g,kind));
 // Chitin absorbs part of a heavy hit. Small hits keep their full value.
 const incoming=angle??Math.atan2(e.y-g.p.y,e.x-g.p.x);
 const armored=e.kind==='shellback'&&['rifle','shotgun','disc','blades','lash'].includes(kind)&&Math.cos(incoming-(e.dir||0))<-.34&&!(e.stunUntil>g.t);
 if(armored)e.guardUntil=g.t+.22;
 const rearBonus=e.kind==='shellback'&&e.state==='recover'&&Math.cos(incoming-(e.dir||0))>.34?1.35:1;
 const bossDmg=raw>35?Math.round(35+15*(1-Math.exp(-(raw-35)/38))):raw;
 const dmg=Math.min(e.hp,e.elder?Math.round(bossDmg*(e.recoverUntil>g.t?1.3:1)):e.mini?Math.max(1,Math.min(65,Math.round(raw*(e.recoverUntil>g.t?1.4:.66)))):armored?Math.max(1,Math.round(raw*.32)):Math.round(raw*rearBonus));
 e.hp-=dmg;g.dealt+=dmg;e.hit=.14;e.healthUntil=g.t+1.6;
 angle=angle??Math.atan2(e.y-g.p.y,e.x-g.p.x);
 combatReaction(e,kind,angle,blast);
 const color=armored?'#a4c6d6':({shotgun:'#e5ad68',coil:'#8eeaf0',pulse:'#a3ede0',flame:'#ff9355',abyss:'#c3a3db',lash:'#dab0e7',disc:'#9ce3cf',blades:'#dbdec2'})[kind]||'#d0e9d8';
 if(g.impacts.length<128)g.impacts.push({x:e.x,y:e.y-(e.elder?5:10),angle,kind,color,at:g.t,life:.19});
 if(e.lastImpactSound==null||g.t-e.lastImpactSound>.06){sfx('impact');e.lastImpactSound=g.t}
 burst(e.x,e.y,color,kind==='shotgun'?4:5);if(e.hp===0){g.kills++;mutantDashRefund(g,kind);g.pickups.push({x:e.x,y:e.y,lucid:!!e.special,value:e.xp??(e.elder?60:e.special?32:e.fast?18:24)});burst(e.x,e.y,'#619e7d',12);if(e.kind==='carrier')broodBurst(e,g);if(e.mini)unlockDecks(g,e);sfx('kill')}}
const upgrades=[
{id:'rifle',name:'Рельсовая винтовка',desc:g=>'Базовый урон выстрела +5',apply:g=>g.rifle++},
{id:'speed',name:'Сапоги контрабандиста',desc:g=>'Скорость передвижения +15',apply:g=>g.speed+=15},
{id:'hp',name:'Броня абордажника',desc:g=>'Макс. здоровье +20 · лечит 20 HP',apply:g=>{g.maxHp+=20;g.p.hp=Math.min(g.maxHp,g.p.hp+20)}},
{id:'pulse',name:'Приливная волна',desc:g=>g.pulse?'Урон импульса +8 · отталкивает врагов':'Круговой удар каждые 3 с (базово) · отталкивает врагов',apply:g=>{g.pulse++;g.pulseCd=0}},
{id:'coil',name:'Дуговой разряд',desc:g=>g.coil?'Урон разряда +6 · оглушение':'До '+(hasArtifact(g,'arcRelic')?4:3)+' целей каждые 2 с (базово) · оглушает',apply:g=>{g.coil++;g.coilCd=0}},
{id:'focus',name:'Якорь сознания',desc:g=>'Восстановить до 40 очков рассудка',apply:g=>applySanityChoice(g,'focus')},
{id:'heal',name:'Настойка смотрителя',desc:g=>'Лечит до 30 HP',apply:g=>g.p.hp=Math.min(g.maxHp,g.p.hp+30)}
];
const THIRD_EYE_DAMAGE_PERCENT=20;
const mutations=[
{id:'eye',name:'Третий глаз',desc:g=>`Бонус к базовому урону +${THIRD_EYE_DAMAGE_PERCENT}% · рассудок −20`,apply:g=>{g.damageMult+=THIRD_EYE_DAMAGE_PERCENT/100;applySanityChoice(g,'eye')}},
{id:'flesh',name:'Чужая плоть',desc:g=>'Макс. HP +35 · лечит 35 HP · скорость −15 (мин. 90)',apply:g=>{g.maxHp+=35;g.p.hp=Math.min(g.maxHp,g.p.hp+35);g.speed=Math.max(90,g.speed-15)}},
{id:'parasite',name:'Паразит реактора',desc:g=>'Перезарядка автоатак −12% базовой (мин. 50%) · макс. рассудок −10 (мин. 50)',apply:g=>{g.cooldownMult=Math.max(.5,g.cooldownMult-.12);applySanityChoice(g,'parasite')}}
];
// Artifacts are run-local rewards; rarity is weighted per remaining item.
const rarities={common:{label:'Обычный',weight:8},rare:{label:'Редкий',weight:5},epic:{label:'Эпический',weight:2},cursed:{label:'Проклятый',weight:1}};
const artifacts=[
 {id:'navigator',rarity:'common',name:'Компас навигатора',desc:'Скорость передвижения +12',apply:g=>g.speed+=12},
 {id:'bonePlate',rarity:'common',name:'Костяная пластина',desc:'Макс. HP +15 · лечит 15 HP',apply:g=>{g.maxHp+=15;g.p.hp=Math.min(g.maxHp,g.p.hp+15)}},
 {id:'resonator',rarity:'rare',name:'Резонатор пустоты',desc:'Бонус к базовому урону +10%',apply:g=>g.damageMult+=.1},
 {id:'dashCoil',rarity:'rare',name:'Катушка рывка',desc:'Перезарядка рывка −0,5 с',apply:g=>{}},
 {id:'quietSeal',rarity:'epic',name:'Печать тишины',desc:'Фоновая потеря рассудка ×0,8 · сочетается со стабилизацией · не защищает от ударов и разломов',apply:g=>{}},
 {id:'arcRelic',rarity:'epic',name:'Грозовой осколок',desc:'Бонус к базовому урону +5% · дуговой разряд поражает на 1 цель больше',apply:g=>g.damageMult+=.05},
 {id:'blackHeart',rarity:'cursed',name:'Чёрное сердце',desc:'Бонус к базовому урону +20% · макс. рассудок −15 (мин. 50)',apply:g=>{g.damageMult+=.2;applySanityChoice(g,'blackHeart')}},
 {id:'bloodClock',rarity:'cursed',name:'Кровавые часы',desc:'Перезарядка автоатак −15% базовой (мин. 50%) · макс. HP −15 (мин. 40)',apply:g=>{g.cooldownMult=Math.max(.5,g.cooldownMult-.15);g.maxHp=Math.max(40,g.maxHp-15);g.p.hp=Math.min(g.maxHp,g.p.hp)}}
];
function hasArtifact(g,id){return g.artifacts?.[id]===true}
function ownedArtifacts(g){return artifacts.filter(a=>hasArtifact(g,a.id))}
function mutationLevel(level){return level>=5&&level%5===0}
function drawArtifacts(g,random=Math.random){
 const pool=artifacts.filter(a=>!hasArtifact(g,a.id)),cards=[];
 while(pool.length&&cards.length<3){
  let ticket=random()*pool.reduce((n,a)=>n+rarities[a.rarity].weight,0);
  let i=pool.findIndex(a=>(ticket-=rarities[a.rarity].weight)<0);
  if(i<0)i=pool.length-1;
  cards.push(pool.splice(i,1)[0])
 }
 return cards
}
function takeArtifact(g,a){
 if(!artifacts.includes(a)||hasArtifact(g,a.id)||ownedArtifacts(g).length>=2)return false;
 g.artifacts??={};g.artifacts[a.id]=true;a.apply(g);return true
}
function mutationSummary(g){return (g.accepted?"Принятие Бездны · щупальца лечат 2 HP каждые 3 с при попадании. ":"")+(mutations.filter(m=>g.mutations[m.id]).map(m=>m.name+' ×'+g.mutations[m.id]).join(', ')||(g.accepted?'':'нет'))}
function sanityPoints(g){return g.sanity}
function sanityDisplay(g){
 const v=g.sanity;
 const current=v>0&&v<1?'<1':v<11?String(Math.floor(v*10)/10):String(Math.floor(v));
 return current+' / '+g.maxSanity
}
function stateName(g){
 const n=sanityPoints(g);
 return n===0?'ПСИХОЗ':n<=10?'РАСПАД':n<=30?'БЕЗУМИЕ':n<=50?'ФАНТОМЫ':n<=70?'ШЁПОТ':'РАССУДОК'
}
// Sanity changes applied by upgrades, mutations and artifacts.
const SANITY_CHOICES=Object.freeze({eye:{points:-20},parasite:{cap:-10},blackHeart:{cap:-15},focus:{points:40},stabilize:{points:25}});
const STABILIZATION=Object.freeze({id:'stabilize',name:'Стабилизация сознания',desc:g=>(g.stabilizations<2?'Фоновая потеря рассудка −15% (макс. −30%) · ':'')+'Восстановить до 25 рассудка'+(!g.stabilizations?' · при рассудке >70 обычное оружие +8% урона':''),apply:g=>{g.stabilizations=Math.min(2,(g.stabilizations||0)+1);applySanityChoice(g,'stabilize')}});
function backgroundSanityFactor(g){return 1-.15*Math.min(2,g.stabilizations||0)}
// Biological sources include the hidden transformation and mutation-dependent evolutions.
function biologicalWeapon(g,kind){return kind==='abyss'||kind==='lash'||(['rifle','shotgun','flame'].includes(kind)&&evolved(g,kind))}
const MUTANT_DASH_REFUND=1;
function mutantDashRefund(g,kind){
 if(sanityPoints(g)>30||!biologicalWeapon(g,kind)||g.dashCd<=0||g.mutantDashRefunded)return;
 g.dashCd=Math.max(0,g.dashCd-MUTANT_DASH_REFUND);
 g.mutantDashRefunded=true;
}
function sanityMoveFactor(g){
 return (sanityPoints(g)<=30&&!combatAffinity(g).bio) ? .8 : 1;
}
function combatAffinity(g){
 const weapons=arsenal(g),bio=g.accepted||weapons.some(k=>biologicalWeapon(g,k)),tech=weapons.some(k=>!biologicalWeapon(g,k));
 return {bio,tech}
}
function sanityDamageFactor(g,kind){
 const n=sanityPoints(g),bio=biologicalWeapon(g,kind);
 if(n<=30)return bio?1.25:1;
 if(n>70)return g.stabilizations>0&&!bio?1.08:1;
 const mix=combatAffinity(g);
 return mix.bio&&mix.tech?1.08:1
}
function activeBuild(g){
 const n=sanityPoints(g),{bio,tech}=combatAffinity(g);
 if(n<=30&&bio)return 'Мутант · биооружие +25% · биоубийство ускоряет рывок';
 if(n>30&&n<=70&&bio&&tech)return 'Гибрид · техно и био +8%';
 if(n>70&&g.stabilizations>0&&tech)return 'Некронавт · технооружие +8%';
 return ''
}
function buildSummary(g){
 const active=activeBuild(g);
 return [active||'Нет активного бонуса билда',g.stabilizations?'Фоновая потеря −'+g.stabilizations*15+'%':null].filter(Boolean).join(' · ')
}
function sanityAfterChoice(g,id){
 const effect=SANITY_CHOICES[id];
 if(!effect)return null;
 const maxSanity=effect.cap?Math.max(50,g.maxSanity+effect.cap):g.maxSanity;
 return {maxSanity,sanity:clamp(g.sanity+(effect.points||0),0,maxSanity)}
}
function applySanityChoice(g,id){
 const after=sanityAfterChoice(g,id);
 if(!after)return;
 g.maxSanity=after.maxSanity;setSanity(g,after.sanity)
}
function choiceHealthGauge(g){
 const hp=clamp(g.p.hp,0,g.maxHp);
 const percent=g.maxHp>0?100*hp/g.maxHp:0;
 return '<div class="choiceHealth"><div class="choiceSanityLine"><span>Здоровье (HP)</span><strong>'+hp+' / '+g.maxHp+'</strong></div><div class="choiceHealthTrack" role="meter" aria-label="Здоровье" aria-valuemin="0" aria-valuemax="'+g.maxHp+'" aria-valuenow="'+hp+'"><div class="choiceHealthFill" style="width:'+percent+'%"></div></div></div>'
}
function choiceSanityGauge(g){
 const value=sanityDisplay(g).replace('<','&lt;'),state=stateName(g);
 return '<div class="choiceSanity'+(g.sanity<=30?' critical':'')+'" role="group" aria-label="Состояние персонажа">'+choiceHealthGauge(g)+'<div class="choiceSanityLine"><span class="choiceSanityLabel">Рассудок</span><strong>'+value+'</strong>'+(state==='РАССУДОК'?'':'<span class="choiceSanityState">'+state+'</span>')+(activeBuild(g)?'<span class="choiceSanityBuild">'+activeBuild(g)+'</span>':'')+'</div><div class="sanityTrack" style="--sanity-cap:'+g.maxSanity+'%" role="meter" aria-label="Рассудок" aria-valuemin="0" aria-valuemax="'+g.maxSanity+'" aria-valuenow="'+g.sanity+'"><div class="choiceSanityFill" style="width:'+g.sanity+'%"></div></div></div>'
}
function setSanity(g,v){
 g.sanity=clamp(v,0,g.maxSanity);g.minSanity=Math.min(g.minSanity,g.sanity);
 const n=sanityPoints(g);
 if(n>=10)g.depth=0;
 if(n>10)g.decay=0;
 if(n>0)g.hunter=null;
 if(n>50)g.ghosts=[];
 if(n>30)g.visions=[]
}
function nearPoint(p,d,r){
 const angle=Math.random()*Math.PI*2;
 for(let i=0;i<36;i++){
  const a=angle+i*2.4,q={x:p.x+d*Math.cos(a),y:p.y+d*Math.sin(a)};
  if(!blocked(q.x,q.y,r))return q
 }
 return null
}
function mindStep(g,dt){
 const p=g.p;
 if(g.t>=g.nextPool){
  const q=nearPoint(p,190,48);
  if(q){g.pool={...q,until:g.t+14,left:38};g.nextPool=g.t+52}
  else g.nextPool=g.t+1
 }
 const pool=g.pool;
 if(pool){
  if(g.t>=pool.until||pool.left<=0)g.pool=null;
  else if(dist(p,pool)<=46){
   const gain=Math.min(pool.left,14*dt,g.maxSanity-g.sanity);
   pool.left-=gain;setSanity(g,g.sanity+gain)
  }
 }
 const n=sanityPoints(g);
 if(n<=70&&g.t>=g.whisperAt){sfx('whisper');g.whisperAt=g.t+(n<=30?6:10)}
 if(n<=50&&g.t>=g.ghostAt){
  const q=nearPoint(p,230,12);
  if(q)g.ghosts.push({...q,until:g.t+7});
  g.ghostAt=g.t+(n<=30?5:8)
 }
 if(n===0&&!g.hunter){
  g.hunter=nearPoint(p,290,18);
  if(g.hunter)sfx('warning')
 }
 // Shadows pass through bulkheads. Auto-aim stays on physical enemies.
 for(const q of g.hunter?[...g.ghosts,g.hunter]:g.ghosts){
  const hunter=q===g.hunter,d=dist(p,q),speed=hunter?92:72;
  const f=Math.min(1,dt*speed/Math.max(1,d));
  q.x+=(p.x-q.x)*f;q.y+=(p.y-q.y)*f;
  if(dist(q,p)<(hunter?37:28)){
   if(hunter){if(hurt(12)){q.x-=Math.cos(p.dir)*25;q.y-=Math.sin(p.dir)*25}}
   else{q.until=0;burst(q.x,q.y,'#a5c7ba');if(!g.dashActive)hurt(8)}
  }
 }
 g.ghosts=g.ghosts.filter(q=>q.until>g.t);
 if(!g.accepted&&p.hp>0){
  if(n<=10){
   g.decay+=dt;
   if(g.decay>=4-1e-8){
    g.decay=0;const loss=Math.min(2,p.hp);p.hp-=loss;g.taken+=loss;g.flash=.1;sfx('hurt')
   }
  }
  if(n<10&&p.hp>0){
   g.depth+=dt;
   if(g.depth>=60-1e-8){
    g.accepted=true;g.mutations.acceptance=1;g.lashAt=g.t;g.changedAt=g.t;
    g.evoNotice={text:'Принятие Бездны · Распад остановлен',until:g.t+5};
    burst(p.x,p.y,'#ff9fde',36);sfx('victory')
   }
  }
 }
 if(g.accepted&&g.t>=g.lashAt&&p.hp>0){
  const victims=targets(g,p,200).slice(0,3);
  if(victims.length){
   g.lashAt=g.t+3;g.lashPose={at:g.t,angle:Math.atan2(victims[0].y-p.y,victims[0].x-p.x)};
   for(const e of victims){
    g.effects.push({k:'lash',x:p.x,y:p.y,tx:e.x,ty:e.y,at:g.t,until:g.t+.38});
    damageEnemy(e,24,'lash')
   }
   p.hp=Math.min(g.maxHp,p.hp+2);sfx('coil')
  }
 }
}
function drawMind(g){
 ctx.save();
 const pool=g.pool;
 if(pool){
  ctx.save();ctx.translate(pool.x,pool.y);
  ctx.strokeStyle='#ffffff';ctx.fillStyle='#ffffff38';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(0,0,46,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,40,-Math.PI/2,Math.PI*2*pool.left/38-Math.PI/2);ctx.stroke();
  rect(-11,-3,22,6,'#ffffff');rect(-3,-11,6,22,'#ffffff');
  ctx.textAlign='center';ctx.fillStyle='#ffffff';ctx.font='bold 13px monospace';
  ctx.fillText('РАССУДОК +  '+Math.ceil(pool.until-g.t)+' с',0,-53);ctx.restore()
 }
 for(const q of g.hunter?[...g.ghosts,g.hunter]:g.ghosts){
  drawMindGhost(ctx,q.x,q.y,g.t,q===g.hunter);
 }
 ctx.restore()
}
function drawMindGhost(pen,x,y,t,hunter){
 pen.save();
 pen.translate(x,y);
 if(hunter)pen.scale(1.55,1.55);
 pen.globalAlpha=hunter?1:.68;
 pen.fillStyle=hunter?'#061a16':'#16332c';
 pen.strokeStyle=hunter?'#ffbc7f':'#c7ffe6';
 pen.lineWidth=2;
 pen.beginPath();
 pen.arc(0,0,14,Math.PI,2*Math.PI);
 for(let i=14;i>=-14;i-=4)pen.lineTo(i,14+Math.sin(t*7+i)*6);
 pen.closePath();
 pen.fill();
 pen.stroke();
 pen.fillStyle=hunter?'#ffc886':'#ddffeb';
 pen.fillRect(-9,-4,18,7);
 pen.fillStyle='#210f27';
 pen.fillRect(-2,-5,4,9);
 if(hunter){
  pen.fillStyle='#ffbc7f';
  pen.fillRect(-13,-18,4,11);
  pen.fillRect(9,-18,4,11);
 }
 pen.restore();
}
function drawWhispers(g){
 if(sanityPoints(g)>70||settings.quality==='low')return;
 ctx.save();ctx.lineWidth=2;
 for(const side of [-1,1])for(let i=0;i<5;i++){
  const x=side<0?0:vw,y=vh*(i+.5)/5,w=-side*(26+14*Math.sin(g.t*1.7+i));
  ctx.strokeStyle='#a8f8d352';ctx.beginPath();ctx.moveTo(x,y-60);
  ctx.bezierCurveTo(x+w*2,y-40,x-w,y+18,x+w,y+46);ctx.stroke()
 }
 ctx.restore()
}
function spawnAnomaly(g){
 const p=g.p, lead=g.moving?105:0;
 let x=p.x+lead*g.moveDir.x,y=p.y+lead*g.moveDir.y;
 if(blocked(x,y,12)){x=p.x;y=p.y}
 g.anomaly={x,y,r:100,type:++g.anomalyCount%2?'rift':'gravity',arm:g.t+1.15,until:g.t+8,tick:0};
 sfx('anomaly')
}
function updateAnomaly(g,dt){
 if(g.anomaly&&g.t>=g.anomaly.until)g.anomaly=null;
 if(g.t>=g.nextAnomaly){spawnAnomaly(g);g.nextAnomaly=g.t+(g.boss?12:g.t>120?11:15)*(g.power==='weapon'?.8:1)}
 const a=g.anomaly,p=g.p;
 g.zoneSlow=1;
 const crowd=g.enemies.filter(e=>e.hp>0&&dist(e,p)<145).length;
 setSanity(g,g.sanity-dt*((g.boss?.hp>0?1.2:.65)+Math.min(3,crowd)*.85)*(g.power==='anchor'?.4:1)*(hasArtifact(g,'quietSeal')?.8:1)*backgroundSanityFactor(g)*(overchargeActive(g)?1.5:1));
 if(a&&g.t>=a.arm&&!a.open){a.open=true;sfx(a.type==='rift'?'split':'pull')}
 if(a&&g.t>=a.arm&&!g.dashActive){
  const d=dist(a,p),rift=a.type==='rift';
  if(!rift&&d<185&&d>1){
   const pull=(d<a.r?64:42)*dt/d;
   move(p,(a.x-p.x)*pull,(a.y-p.y)*pull,R);
  }
  if(d<=a.r){
   if(rift)setSanity(g,g.sanity-19*dt);else g.zoneSlow=.70;
   if(g.t>=a.tick){hurt(rift?12:16);a.tick=g.t+.85}
  }
 }
 if(sanityPoints(g)<=30){
  g.visionCd-=dt;
  if(g.visionCd<=0){
   g.visions.push({x:p.x,y:p.y,r:72,left:1});
   g.visionCd=g.sanity<=0?2.4:4;sfx('warning')
  }
 }else g.visionCd=2;
 for(const q of g.visions){
  q.left-=dt;
  if(q.left<=0){burst(q.x,q.y,'#88c8a9');if(dist(p,q)<q.r+R)hurt(16)}
 }
 g.visions=g.visions.filter(q=>q.left>0)
}
const gear={
 rifle:['Винтовка','Рельсовая винтовка','Стреляет в ближайшую цель · базовый интервал 0,5 с'],
 pulse:['Импульс','Приливная волна','Круговой удар · отталкивает врагов'],
 coil:['Разряд','Дуговой разряд','Цепная атака · оглушает врагов'],
 shotgun:['Дробовик','Дробовик','Веер из 5 дробин · отталкивает врагов'],
 disc:['Диск','Диск сингулярности','Отскакивает между врагами, не повторяя цели'],
 blades:['Клинки','Орбитальные клинки','Вращаются вокруг вас и режут врагов'],
 flame:['Огнемёт','Огнемёт','Поджигает врагов в конусе на 2 секунды'],
 abyss:['Око','Око Бездны','Биооружие · до 3 целей · цена атаки: 2 рассудка']
};
const recipes={
 rifle:['eye','Взгляд Бездны','Пробивает врагов · базовый интервал 0,4 с'],
 shotgun:['flesh','Костемёт','7 пробивающих костяных осколков'],
 flame:['parasite','Адское пламя','Горение наносит двойной урон · дальность +55'],
 blades:['pulse','Сингулярность','Четыре клинка притягивают врагов к орбите']
};
function arsenal(g){return Object.keys(gear).filter(k=>g[k]>0)}
function evolved(g,k){return !!(recipes[k]&&g[k]===5&&(g.mutations[recipes[k][0]]||g[recipes[k][0]]))}
function recipe(g,k){
 if(!recipes[k])return '';
 const [key,name,effect]=recipes[k],need=mutations.find(m=>m.id===key)?.name||gear[key][1];
 return evolved(g,k)?effect:'Ур. 5 + '+need+' → '+name;
}
function equipment(g){
 const weapons=arsenal(g).map(k=>'<div><b>'+(evolved(g,k)?'✦ '+recipes[k][1]:gear[k][1])+' · '+g[k]+'/5</b><small>'+gear[k][2]+'</small>'+(recipe(g,k)?'<small>'+recipe(g,k)+'</small>':'')+'</div>').join('');
 const relics=ownedArtifacts(g);
 return '<div class="gearList">'+weapons+'</div>'+(relics.length?'<h3 class="artifactHeading">Артефакты · '+relics.length+'/2</h3><div class="gearList">'+relics.map(a=>'<div data-rarity="'+a.rarity+'"><b>'+a.name+' · '+rarities[a.rarity].label+'</b><small>'+a.desc+'</small></div>').join('')+'</div>':'')
}
const weaponUpgradeText={
 shotgun:g=>g.shotgun?'Урон каждой дробины +2':'5 дробин по 8 базового урона · отталкивает',
 disc:g=>g.disc?'Урон +5 · ещё 1 возможное попадание':'19 базового урона · до 3 разных целей',
 blades:g=>g.blades?'Урон +5'+(g.blades===2?' · третий клинок':''):'2 вращающихся клинка · 15 базового урона',
 flame:g=>g.flame?'Урон пламени и горения +1':'4 базового урона · поджигает на 2 с',
 abyss:g=>g.abyss?'Урон каждой цели +12':'46 базового урона · до 3 целей · цена: 2 рассудка'
};
for(const id of Object.keys(weaponUpgradeText)){
 upgrades.push({id,name:gear[id][1],desc:weaponUpgradeText[id],apply:g=>g[id]++})
}
function available(g){
 const full=arsenal(g).length>=4;
 return upgrades.filter(u=>gear[u.id]?g[u.id]<5&&(!full||g[u.id]>0):u.id==='focus'?g.sanity<g.maxSanity-5:u.id!=='heal'||g.p.hp<g.maxHp)
}
function levelUp(){
 const g=game;
 if(mode!=='playing'||g.xp<g.xpNeed)return;
 g.xp-=g.xpNeed;g.level++;g.xpNeed=35+(g.level-2)*10;
 mode='upgrade';clearInput();visibleGame(false);panel.classList.add('levelMenu');offer(g);sfx('level')
}
// Physical mini-boss drops are deck-local and persist until collected.
function collectArtifactContainer(g){
 if(mode!=='playing'||game!==g||g.p.hp<=0||g.t>=300||g.artifactReward||ownedArtifacts(g).length>=2)return false;
 const index=g.artifactContainers.findIndex(q=>q.deck===layoutIndex&&dist(g.p,q)<=30&&clearPath(g.p,q,R));
 if(index<0)return false;
 const [q]=g.artifactContainers.splice(index,1);
 g.artifactReward=q;mode='artifact';clearInput();visibleGame(false);panel.classList.add('levelMenu');
 html('<div class="levelInfo">КОНТЕЙНЕР '+(q.id==='warden'?'СТРАЖА':'ХОРА')+'　/　АРТЕФАКТЫ '+ownedArtifacts(g).length+'/2</div><h2>Выберите артефакт</h2>'+choiceSanityGauge(g));
 overlay.scrollTop=0;sfx('level');
 function take(a){
  if(mode!=='artifact'||game!==g||g.artifactReward!==q)return;
  if(a&&!takeArtifact(g,a))return;
  g.artifactReward=null;if(a)sfx('upgrade');
  panel.classList.remove('levelMenu');resume();updateHud();levelUp()
 }
 for(const a of drawArtifacts(g)){
  const b=btn('',()=>take(a));b.className='upgrade artifact';b.setAttribute('data-rarity',a.rarity);
  b.innerHTML='<strong>'+a.name+' · '+rarities[a.rarity].label+'</strong><span>'+a.desc+'</span>'
 }
 btn('Пропустить',()=>take(null)).className='skip';
 return true
}
function offer(g,previous=[]){
 const level=g.level,mutation=mutationLevel(level);
 const pool=mutation?[...mutations]:available(g);
 for(let i=pool.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
 pool.sort((a,b)=>Number(previous.includes(a))-Number(previous.includes(b)));
 const cards=pool.slice(0,3);
 if(!mutation&&!cards.some(u=>g[u.id]&&gear[u.id])){
  const owned=pool.find(u=>gear[u.id]&&g[u.id]&&!previous.includes(u));
  if(owned)cards[0]=owned
 }
 if(!mutation&&sanityPoints(g)<=30&&!previous.length&&pool.some(u=>u.id==='focus')&&!cards.some(u=>u.id==='focus')){
  const slot=cards.findIndex(u=>!gear[u.id]||!g[u.id]);
  cards[slot<0?2:slot]=pool.find(u=>u.id==='focus')
 }
 html('<div class="levelInfo">УРОВЕНЬ '+g.level+'　/　ОРУЖИЕ '+arsenal(g).length+'/4</div><h2>'+(mutation?'Выберите мутацию':'Выберите улучшение')+'</h2>'+choiceSanityGauge(g));
 overlay.scrollTop=0;
 function take(u){
  if(mode!=='upgrade'||game!==g||g.level!==level)return;
  if(u){
   const before=arsenal(g).filter(k=>evolved(g,k));
   u.apply(g);sfx('upgrade');
   if(u.id!=='stabilize'){const counts=mutation?g.mutations:g.upgradeCounts;counts[u.id]=(counts[u.id]||0)+1;}
   const gained=arsenal(g).find(k=>evolved(g,k)&&!before.includes(k));
   if(gained){g.evoNotice={text:recipes[gained][1],until:g.t+3};sfx('level')}
  }
  panel.classList.remove('levelMenu');resume();updateHud();levelUp()
 }
 for(const u of cards){
  const id=u.id,b=btn('',()=>take(u));
  const hint=recipes[id]?recipe(g,id):Object.keys(recipes).filter(k=>recipes[k][0]===id&&g[k]&&!evolved(g,k)).map(k=>gear[k][0]+' 5 → '+recipes[k][1]).join(' ');
  b.className='upgrade'+(mutation?' mutation':'');
  b.innerHTML='<strong>'+u.name+(gear[id]?' · '+(g[id]+1)+'/5':'')+'</strong><span>'+u.desc(g)+'</span>'+(hint?'<small>'+hint+'</small>':'')
 }
 if(mutation&&(g.stabilizations<2||g.sanity<g.maxSanity)){
  const b=btn('',()=>take(STABILIZATION));b.className='upgrade stabilization';
  b.innerHTML='<strong>'+STABILIZATION.name+'</strong><span>'+STABILIZATION.desc(g)+'</span>'
 }
 if(!mutation&&pool.length>3){
  const roll=btn('Перебросить · '+g.rolls+' из 3',()=>{if(g.rolls>0&&mode==='upgrade'){g.rolls--;offer(g,cards)}});
  roll.disabled=!g.rolls
 }
 btn('Пропустить',()=>take(null)).className='skip';
}
function targets(g,origin,range){
 return g.enemies.filter(e=>e.hp>0&&dist(origin,e)<=range&&clearPath(origin,e,2)).sort((a,b)=>dist(origin,a)-dist(origin,b))
}
function orbit(g){
 const blades=[],n=evolved(g,'blades')?4:g.blades>=3?3:2;
 if(g.blades)for(let i=0;i<n;i++){
  const a=g.t*3.9+2*Math.PI*i/n;
  const q={x:g.p.x+84*Math.cos(a),y:g.p.y+84*Math.sin(a),a};
  if(clearPath(g.p,q,3))blades.push(q)
 }
 return blades
}
function fireExtras(g,dt){
 const p=g.p;
 g.effects=g.effects.filter(f=>f.until>g.t);
 for(const e of g.enemies){
  if(e.burnUntil>=g.t&&g.t>=e.burnNext){
   damageEnemy(e,(3+g.flame)*(evolved(g,'flame')?2:1),'flame');e.burnNext=g.t+.48;burst(e.x,e.y,'#ff9f1f',3)
  }
 }
 if(g.blades){
  const blades=orbit(g);
  for(const e of g.enemies){
   const d=dist(p,e);
   if(evolved(g,'blades')&&!e.elder&&d>90&&d<168&&e.state!=='charge'){
    move(e,(p.x-e.x)/d*58*dt,(p.y-e.y)/d*58*dt,e.r)
   }
   if(!(e.cutUntil>g.t)&&blades.some(q=>dist(q,e)<e.r+13)){
    damageEnemy(e,10+5*g.blades,'blades');e.cutUntil=g.t+.38
   }
  }
 }
 for(const [k,range,interval] of [['shotgun',215,1.4],['disc',315,1.7],['flame',evolved(g,'flame')?225:170,.32],['abyss',300,2.6]]){
  if(!g[k]||g.ready[k]>g.t)continue;
  const list=targets(g,p,range),first=list[0];
  if(!first)continue;
  const a=Math.atan2(first.y-p.y,first.x-p.x),lv=g[k],evo=evolved(g,k);
  g.ready[k]=g.t+interval*attackCooldown(g);
  if(k==='shotgun'){
   const n=evo?3:2,blast=++g.blastId;
   for(let i=-n;i<=n;i++){
    const angle=a+i*.115;
    g.shots.push({x:p.x,y:p.y,vx:720*Math.cos(angle),vy:720*Math.sin(angle),life:.34,pellet:true,blast,power:6+lv*2,pierce:evo?new Set():null})
   }
   muzzle(g,'shotgun',a,evo);sfx('shotgun')
  }
  if(k==='flame'){
   g.effects.push({k,x:p.x,y:p.y,a,range,evo,until:g.t+.23});
   for(const e of list){
    const angle=Math.atan2(e.y-p.y,e.x-p.x);
    if(Math.cos(angle-a)<.90)continue;
    damageEnemy(e,3+lv,'flame');if(!(e.burnUntil>=g.t))e.burnNext=g.t+.45;e.burnUntil=g.t+2
   }
  }
  if(k==='abyss'){
   setSanity(g,g.sanity-2);sfx('anomaly');
   for(const e of list.slice(0,3)){
    g.effects.push({k,x:p.x,y:p.y,tx:e.x,ty:e.y,until:g.t+.36});
    damageEnemy(e,34+lv*12,'abyss')
   }
  }
  if(k==='disc'){
   g.discs.push({x:p.x,y:p.y,target:first,seen:new Set(),left:2+lv,power:14+lv*5,until:g.t+2});sfx('coil')
  }
 }
 for(const d of g.discs){
  if(d.target.hp<=0||!clearPath(d,d.target,2)){d.left=0;continue}
  const len=dist(d,d.target),t=Math.min(1,780*dt/Math.max(1,len));
  d.x+=(d.target.x-d.x)*t;d.y+=(d.target.y-d.y)*t;
  if(len<=780*dt+d.target.r){
   damageEnemy(d.target,d.power,'disc',Math.atan2(d.target.y-d.y,d.target.x-d.x));d.seen.add(d.target);d.left--;
   const next=targets(g,d,210).find(e=>!d.seen.has(e));
   if(next)d.target=next;else d.left=0
  }
 }
 g.discs=g.discs.filter(d=>d.left&&d.until>g.t)
}
// Sparse, tougher encounters: actual HP and reward scale slowly over a run.
function enemyStats(kind,t){
 const tier=Math.floor(t/75),growth=Math.floor(t*.32);
 const base={fast:{hp:80,speed:158,damage:10,r:12,xp:18},grunt:{hp:110,speed:99,damage:16,r:16,xp:24},
  charger:{hp:175,speed:108,damage:18,r:17,xp:38},spitter:{hp:135,speed:89,damage:12,r:14,xp:32},
  leech:{hp:94,speed:147,damage:9,r:12,xp:29},shellback:{hp:190,speed:79,damage:20,r:20,xp:44},
  whisperer:{hp:126,speed:75,damage:10,r:15,xp:39},carrier:{hp:155,speed:87,damage:15,r:19,xp:38},
  jammer:{hp:340,speed:102,damage:18,r:18,xp:32},brood:{hp:28,speed:170,damage:7,r:8,xp:4},warden:{hp:760,speed:92,damage:24,r:27,xp:95},choir:{hp:980,speed:78,damage:22,r:24,xp:125}}[kind];
 const hp=base.hp+Math.round(growth*(kind==='charger'?1.3:kind==='spitter'?1.15:1));
 const ramp=['warden','choir','brood'].includes(kind)?0:.08*clamp((t-60)/120,0,1);
 return {...base,hp:Math.round(hp*(1+ramp)),speed:base.speed+tier*5,xp:base.xp+tier*4}
}
function enemy(kind){
 const g=game;
 if(!kind){
  const r=Math.random(),eligible=[['carrier',145,.10],['whisperer',105,.11],['shellback',65,.13],['leech',36,.14]];
  let offset=0;
  for(const [id,time,weight] of eligible)if(g.t>=time){offset+=weight;if(r<offset){kind=id;break}}
  const rest=(r-offset)/(1-offset);
  if(!kind)kind=g.t>22&&rest<.15?'charger':g.t>22&&rest<.29?'spitter':Math.random()<.35?'fast':'grunt'
 }
 const stats=enemyStats(kind,g.t);
 let pos=null;
 if(kind==='jammer'){
  for(let i=0;i<32;i++){
   const a=Math.random()*Math.PI*2,d=260+Math.random()*65;
   const q={x:clamp(g.p.x+Math.cos(a)*d,40,W-40),y:clamp(g.p.y+Math.sin(a)*d,40,H-40)};
   if(dist(q,g.p)>=245&&!blocked(q.x,q.y,stats.r)&&clearPath(q,g.p,stats.r)&&!g.enemies.some(e=>e.hp>0&&dist(q,e)<stats.r+e.r+12)){pos=q;break}
  }
 }
 for(let i=0;!pos&&i<50;i++){
  const a=Math.random()*Math.PI*2,d=390+Math.random()*130;
  const x=clamp(g.p.x+Math.cos(a)*d,40,W-40),y=clamp(g.p.y+Math.sin(a)*d,40,H-40);
  if(!blocked(x,y,stats.r)&&dist({x,y},g.p)>260){pos={x,y};break}
 }
 if(!pos){const gate=gates.filter(q=>!blocked(q.x,q.y,stats.r)).sort((a,b)=>dist(b,g.p)-dist(a,g.p))[0];if(!gate)return;pos={x:gate.x,y:gate.y}}
 const e={...pos,...stats,kind,max:stats.hp,fast:kind==='fast',hit:0,dir:kind==='shellback'?Math.atan2(g.p.y-pos.y,g.p.x-pos.x):0};
 if(kind==='warden'||kind==='choir')Object.assign(e,{mini:true,special:kind,state:'chase',cd:1.3,marks:[],lanes:[],turn:0});
 if(['charger','spitter','leech','whisperer'].includes(kind))Object.assign(e,{special:kind,state:'chase',cd:.6,wind:0,attackDir:0,chargeLeft:0,struck:false});
 if(kind==='jammer'){e.jammer=true;resetJammer(e,g.t)}
 g.enemies.push(e);return e
}
// The brood is queued, not added during the weapon's damage loop.
function broodBurst(e,g){
 (g.broodQueue??=[]).push({x:e.x,y:e.y});
 burst(e.x,e.y,'#e0ad69',16);
}
function hatchBrood(g){
 for(const q of g.broodQueue??[]){
  let n=0;
  for(let i=0;i<12&&n<2&&g.enemies.filter(e=>e.hp>0&&!e.elder).length<spawnLimit(g);i++){
   const a=i*Math.PI/6,rad=24+(i%2)*8,x=q.x+Math.cos(a)*rad,y=q.y+Math.sin(a)*rad;
   if(blocked(x,y,8)||dist({x,y},g.p)<R+10||g.enemies.some(e=>e.hp>0&&dist(e,{x,y})<e.r+8))continue;
   const stats=enemyStats('brood',0);g.enemies.push({x,y,...stats,kind:'brood',max:stats.hp,fast:true,dir:a,hit:0});n++;
  }
 }
 g.broodQueue=[];
}
function spawnLimit(g){
 if(g.boss)return g.boss.hp>0?4:6; // Adds, excluding the boss.
 return 5+Math.floor(Math.min(240,g.t)/48)
}
function spawnInterval(g){
 if(g.boss)return g.boss.hp<=0?3.2:g.boss.hp<=g.boss.max/2?5.6:7;
 if(expeditionAlarm(g))return 1.25;
 return Math.max(2.05,3.35-g.t*.0054)
}
// Only one support enemy at a time; danger is telegraphed and avoidable.
const JAMMER=Object.freeze({first:55,last:235,respawn:28,radius:176,wind:1.25,cooldown:6.5,slow:.65,duration:2.25,damage:10});
function resetJammer(e,ready){e.pulseAt=0;e.pulseReadyAt=ready;e.pulseFxAt=null}
function jammerStep(g,e,dt){
 if(!e.jammer||e.hp<=0||g.boss)return false;
 if(e.stunUntil>g.t){e.pulseAt=0;e.pulseReadyAt=Math.max(e.pulseReadyAt,e.stunUntil+.35);return true}
 if(e.recoilUntil>g.t){if(e.pulseAt){e.pulseAt=0;e.pulseReadyAt=Math.max(e.pulseReadyAt,e.recoilUntil+.45)}return true}
 if(!e.pulseAt){
  if(g.t<e.pulseReadyAt||dist(g.p,e)>JAMMER.radius||!clearPath(e,g.p,R))return false;
  e.pulseAt=g.t+JAMMER.wind;sfx('warning');return true
 }
 if(g.t>=e.pulseAt){
  e.pulseAt=0;e.pulseReadyAt=g.t+JAMMER.cooldown;e.pulseFxAt=g.t;
  sfx('pulse');
  if(!g.dashActive&&dist(g.p,e)<=JAMMER.radius&&clearPath(e,g.p,R)){
   g.jammedUntil=Math.max(g.jammedUntil||0,g.t+JAMMER.duration);hurt(JAMMER.damage)
  }
 }
 return true
}
function jammerArt(g){
 if(g.boss)return;
 for(const e of g.enemies){
  if(!e.jammer||e.hp<=0)continue;
  ctx.save();
  if(e.pulseAt){
   const progress=clamp(1-(e.pulseAt-g.t)/JAMMER.wind,0,1);
   ctx.globalAlpha=.10+.12*progress;ctx.fillStyle='#bc83da';ctx.beginPath();ctx.arc(e.x,e.y,JAMMER.radius,0,Math.PI*2);ctx.fill();
   ctx.globalAlpha=1;ctx.strokeStyle='#e3a6fa';ctx.lineWidth=3;ctx.beginPath();ctx.arc(e.x,e.y,JAMMER.radius,0,Math.PI*2);ctx.stroke();
   ctx.strokeStyle='#f6deff';ctx.lineWidth=3+2*progress;ctx.beginPath();ctx.arc(e.x,e.y,JAMMER.radius*progress,0,Math.PI*2);ctx.stroke()
  }
  if(e.pulseFxAt!=null&&g.t-e.pulseFxAt<.35){
   const phase=clamp((g.t-e.pulseFxAt)/.35,0,1);ctx.globalAlpha=1-phase;ctx.strokeStyle='#f6deff';ctx.lineWidth=7*(1-phase)+1;
   ctx.beginPath();ctx.arc(e.x,e.y,JAMMER.radius*(.78+.22*phase),0,Math.PI*2);ctx.stroke()
  }
  ctx.restore()
 }
}
function spawnWave(g,dt){
 g.spawn-=dt;
 const count=()=>g.enemies.filter(e=>e.hp>0&&!e.elder).length;
 if(g.labAttack||g.labBestiary||g.labShip||g.labBoss)return;
 if(!g.boss){
  g.miniSeen??={};
  if(!g.enemies.some(e=>e.mini&&e.hp>0)){
   for(const [id,time] of Object.entries(MINI_TIMES))if(g.t>=time&&!g.miniSeen[id]&&(id==='warden'||g.defeatedMinis?.warden)){
    if(count()>=spawnLimit(g)){const away=g.enemies.filter(e=>e.hp>0&&!e.mini&&!e.elder&&!e.jammer).sort((a,b)=>dist(b,g.p)-dist(a,g.p))[0];if(away)g.enemies.splice(g.enemies.indexOf(away),1)}
    if(enemy(id)){g.miniSeen[id]=true;g.spawn=Math.max(g.spawn,2);g.evoNotice={text:id==='warden'?'Мини-босс · Страж':'Мини-босс · Хор',until:g.t+4};sfx('warning')}
    break;
   }
  }
  // Training encounters still respect the shared live-enemy cap.
  if(!g.firstCharger&&g.t>=12&&count()<spawnLimit(g)){enemy('charger');g.firstCharger=true;g.spawn=Math.max(g.spawn,1.4)}
  if(!g.firstSpitter&&g.t>=24&&count()<spawnLimit(g)){enemy('spitter');g.firstSpitter=true;g.spawn=Math.max(g.spawn,1.4)}
  g.introduced??={};
  for(const [id,time] of [['leech',36],['shellback',65],['whisperer',105],['carrier',145]])if(g.t>=time&&!g.introduced[id]&&count()<spawnLimit(g)){
   enemy(id);g.introduced[id]=true;g.spawn=Math.max(g.spawn,1.4);break;
  }
 }
 if(g.spawn<=0){
  if(count()<spawnLimit(g)){
   const jammer=g.t>=JAMMER.first&&g.t<JAMMER.last&&!g.boss&&!g.labWeapon&&g.t>=(g.nextJammer||0)&&!g.enemies.some(e=>e.hp>0&&e.jammer);
   if(jammer){
    const e=enemy('jammer');
    if(e){g.nextJammer=g.t+JAMMER.respawn;g.evoNotice={text:'Глушитель · выйди из кольца',until:g.t+3}}
   }else enemy(expeditionAlarm(g)&&!g.enemies.some(e=>e.hp>0&&e.kind==='charger')?'charger':undefined)
  }
  g.spawn=spawnInterval(g)
 }
}
function enemyAttackPaths(e,g){
 const shell=e.kind==='shellback',charge=e.special==='charger'||shell,offsets=charge?[0]:g.t>=75?[-.24,0,.24]:[0],r=charge?e.r:5;
 const paths=[];
 for(const offset of offsets){
  const a=e.attackDir+offset,dx=Math.cos(a),dy=Math.sin(a),start=charge?0:18,limit=shell?310*.38:charge?490*.6:18+285*1.8;
  let length=start;
  for(let d=start;d<=limit;d+=5){if(blocked(e.x+dx*d,e.y+dy*d,r))break;length=d}
  paths.push({a,dx,dy,start,length:Math.min(limit,length),r})
 }
 return paths
}
// Shellback locks its facing during a committed ram, then exposes the rear for two seconds.
function shellbackStep(e,p,dt){
 const g=game,d=dist(e,p);e.cd=Math.max(0,(e.cd||0)-dt);
 if(e.state==='recover'){
  if(g.t>=e.recoverUntil){e.state='chase';e.cd=.5}
  return;
 }
 if(e.state==='windup'){
  e.wind-=dt;
  if(e.wind<=0){e.state='charge';e.chargeLeft=.38;e.struck=false;sfx('charge')}
  return;
 }
 if(e.state==='charge'){
  const length=Math.min(dt,e.chargeLeft)*310,n=Math.max(1,Math.ceil(length/5));
  for(let i=0;i<n;i++){
   const x=e.x+Math.cos(e.attackDir)*length/n,y=e.y+Math.sin(e.attackDir)*length/n;
   if(blocked(x,y,e.r)){e.chargeLeft=0;break}
   e.x=x;e.y=y;
   if(!e.struck&&dist(e,p)<R+e.r){e.struck=true;hurt(22)}
  }
  e.chargeLeft-=dt;
  if(e.chargeLeft<=0){e.state='recover';e.recoverUntil=g.t+2.05;e.attackAt=g.t;sfx('wall')}
  return;
 }
 const old=e.dir||0;
 if(e.cd<=0&&d<=128&&clearPath(e,p,3)){
  e.dir=e.attackDir=Math.atan2(p.y-e.y,p.x-e.x);
  e.state='windup';e.wind=e.windTotal=.82;sfx('warning');return
 }
 chase(e,p,dt);
 const delta=Math.atan2(Math.sin(e.dir-old),Math.cos(e.dir-old));
 e.dir=old+clamp(delta,-1.65*dt,1.65*dt);
}
function lateralMove(e,p,dt,speed,offset){
 const a=Math.atan2(p.y-e.y,p.x-e.x)+offset,ox=e.x,oy=e.y;
 move(e,Math.cos(a)*speed*dt,Math.sin(a)*speed*dt,e.r);
 if(Math.hypot(e.x-ox,e.y-oy)<speed*dt*.25)chase(e,p,dt);
 else e.dir=a;
}
function skitter(e,p,dt){
 if(!clearPath(e,p,e.r)){chase(e,p,dt);return}
 e.gait??=Math.random()*6;
 const phase=(game.t*2.2+e.gait)%1,d=dist(e,p);
 const speed=e.speed*(phase<.25?.35:phase<.68?1.42:.86),bend=Math.sin(game.t*6+e.gait)*.62;
 lateralMove(e,p,dt,speed,d<38?bend*.15:bend);
}
function carrierStep(e,p,dt){
 if(!clearPath(e,p,e.r)){chase(e,p,dt);return}
 e.gait??=Math.random()*6;
 const phase=(game.t/1.5+e.gait)%1;
 // A lumbering surge followed by a brief pause: not another constant-speed pursuer.
 if(phase>.78)return;
 lateralMove(e,p,dt,e.speed*(phase<.32?.55:1.38),Math.sin(game.t*1.8+e.gait)*.28);
}
function bestiaryAttack(e,g,dt){
 const p=g.p,d=dist(e,p),leech=e.kind==='leech';
 e.cd=Math.max(0,e.cd-dt);
 if(e.state==='windup'){
  e.wind-=dt;
  if(e.wind<=0){
   if(leech){
    if(dist(e,p)<e.attackRadius+R&&clearPath(e,p,2)&&!g.dashActive){
     if(hurt(8))setSanity(g,g.sanity-8);
    }
    burst(e.x,e.y,'#90d9b5',8);
   }else{
    for(const q of e.mirages??[]){
     burst(q.x,q.y,q.fake?'#60576c':'#c89fdd',q.fake?3:12);
     if(!q.fake&&dist(q,p)<q.r+R&&!g.dashActive&&clearPath(q,p,2)){
      if(hurt(12))setSanity(g,g.sanity-6);
     }
    }
   }
   e.state='chase';e.attackAt=g.t;e.retreatUntil=g.t+(leech?.65:0);e.cd=leech?2.4:4.4;e.mirages=[];sfx(leech?'spit':'anomaly');
  }
  return;
 }
 if(e.cd<=0&&d<=(leech?69:300)&&clearPath(e,p,2)){
  e.state='windup';e.windTotal=e.wind=leech?.60:1.05;e.attackRadius=leech?62:68;
  e.attackDir=Math.atan2(p.y-e.y,p.x-e.x);e.dir=e.attackDir;
  if(!leech){
   const a=e.attackDir,real={x:p.x,y:p.y,r:68,fake:false};
   e.mirages=[real];
   for(const side of [-1,1]){
    const x=p.x+Math.cos(a+side*Math.PI/2)*105,y=p.y+Math.sin(a+side*Math.PI/2)*105;
    if(!blocked(x,y,8))e.mirages.push({x,y,r:59,fake:true});
   }
  }
  sfx('warning');return;
 }
 if(leech){
  if(e.retreatUntil>g.t&&clearPath(e,p,3)){lateralMove(e,p,dt,e.speed*.92,Math.PI+.48);return}
  skitter(e,p,dt);return
 }
 if(d<295&&clearPath(e,p,e.r)){
  e.orbitSide??=Math.random()>.5?1:-1;
  const turn=d<155?2.24:d>235?.85:1.57;
  lateralMove(e,p,dt,e.speed*.96,e.orbitSide*turn);
  e.dir=Math.atan2(p.y-e.y,p.x-e.x);return
 }
 chase(e,p,dt);
}
function specialEnemy(e,g,dt){if(e.kind==='leech'||e.kind==='whisperer'){bestiaryAttack(e,g,dt);return}const p=g.p,d=dist(p,e);e.cd=Math.max(0,e.cd-dt);
if(e.state==='windup'){e.wind-=dt;if(e.wind<=0){if(e.special==='charger'){e.state='charge';e.chargeLeft=.6;e.struck=false;e.attackAt=g.t;sfx('charge')}else{for(const offset of (g.t>=75?[-.24,0,.24]:[0])){const a=e.attackDir+offset;g.hostileShots.push({x:e.x+Math.cos(a)*18,y:e.y+Math.sin(a)*18,vx:Math.cos(a)*285,vy:Math.sin(a)*285,life:1.8,damage:16,kind:'acid'})}e.state='chase';e.cd=2.1;e.attackAt=g.t;sfx('spit')}}return}
if(e.state==='charge'){let step=Math.min(dt,e.chargeLeft)*490,n=Math.max(1,Math.ceil(step/6));for(let i=0;i<n;i++){let nx=e.x+Math.cos(e.attackDir)*step/n,ny=e.y+Math.sin(e.attackDir)*step/n;if(blocked(nx,ny,e.r)){e.chargeLeft=0;break}e.x=nx;e.y=ny;if(!e.struck&&dist(p,e)<R+e.r){e.struck=true;hurt(24)}}e.chargeLeft-=dt;if(e.chargeLeft<=0){e.state='chase';e.cd=2.8}return}
let range=e.special==='charger'?290:365;if(e.cd<=0&&d<=range&&clearPath(e,p,3)){e.state='windup';e.wind=e.special==='charger'?.75:.68;e.windTotal=e.wind;e.attackDir=Math.atan2(p.y-e.y,p.x-e.x);e.dir=e.attackDir;sfx('warning');return}
if(e.special==='spitter'&&d<265&&clearPath(e,p,e.r)){e.orbitSide??=Math.random()>.5?1:-1;lateralMove(e,p,dt,e.speed*.76,e.orbitSide*(d<135?2.45:d>205?.8:Math.PI/2));e.dir=Math.atan2(p.y-e.y,p.x-e.x);return}chase(e,p,dt)}
function burst(x,y,color,n=7){let count=settings.quality==='low'?3:settings.quality==='high'?n*2:n;for(let i=0;i<count;i++){let a=Math.random()*6.283,s=28+Math.random()*100;game.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.25+Math.random()*.35,color})}}
function updateHud(){const g=game;const dash=$('dash');$('dashStatus').textContent=g.dashCd>0?(Math.ceil(g.dashCd*10)/10).toFixed(1)+' с':'Готов';dash.className=g.dashCd>0?'':'dashReady';dash.setAttribute('aria-disabled',g.dashCd>0?'true':'false');$('dynamicDashCd').textContent=$('dashStatus').textContent;$('dynamicDashStatus').setAttribute('data-ready',g.dashCd>0?'no':'yes');$('app').style.setProperty('--infection',String(Math.max(0,(100-sanityPoints(g))/100)));$('app').setAttribute('data-corruption',sanityPoints(g)<=30?'critical':'stable');$('sanityLabel').textContent=stateName(g);$('sanityValue').textContent=sanityDisplay(g);$('sanityBar').style.width=g.sanity+'%';$('sanityHud').style.setProperty('--sanity-cap',g.maxSanity+'%');const a=g.anomaly;
 const anomalyWarning=a&&a.until>g.t?(a.type==='rift'?'Разлом':'Притяжение')+(a.arm>g.t?' · Уходи!':' · '+Math.ceil(a.until-g.t)+' с'):'';
 let warning='';
 if(g.boss)warning=(g.boss.hp>0?'Иш-Ваал '+Math.ceil(100*g.boss.hp/g.boss.max)+'%'+(' · Фаза '+bossPhase(g.boss)+'/3'):'Босс убит');
 else if(g.enemies.some(e=>e.mini&&e.hp>0)){const b=g.enemies.find(e=>e.mini&&e.hp>0);warning=(b.kind==='warden'?'Страж':'Хор')+' · '+Math.ceil(b.hp/b.max*100)+'%'+(b.hp<=b.max*.5?' · Фаза 2':'')+(b.recoverUntil>g.t?' · Уязвим':'')}
 else if(!g.expedition&&g.t>=240)warning='Иш-Ваал через '+Math.ceil(250-g.t)+' с';
 else if(!g.labShip&&!g.labBoss&&!g.labAttack&&!g.labBestiary&&!g.labWeapon)warning=!g.defeatedMinis?.warden?'Страж через '+Math.max(0,Math.ceil(MINI_TIMES.warden-g.t))+' с':!g.defeatedMinis?.choir?'Хор через '+Math.max(0,Math.ceil(MINI_TIMES.choir-g.t))+' с':warning;
 const hint=g.jammedUntil>g.t?'Глушитель · скорость −35%':g.accepted?'✦ Принятие Бездны':sanityPoints(g)<=10?'−2 HP / 4 с':g.ghosts.length?'Рывок сквозь призрак':g.pool?'Зона с крестом + рассудок':'';
 $('anomalyStatus').textContent=[decks[layoutIndex].name,g.power?powerModes[g.power].name:null,g.shipEvent?(g.shipEvent.type==='arc'?'Перегрузка':g.shipEvent.type==='steam'?'Выброс пара':'Утечка хладагента')+(g.shipEvent.arm>g.t?' · Уходи!':''):null,anomalyWarning,warning,hint].filter(Boolean).join(' · ')||(g.sanity<=0?'Входящий урон +50%':sanityPoints(g)<=30?'Метки'+(sanityMoveFactor(g)<1?' · скорость −20%':''):'');
 const build=activeBuild(g);
 const buildHud=$('activeBuild');
 if(buildHud.textContent!==build){
  buildHud.textContent=build;
  if(build&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   buildHud.animate?.([{opacity:.45},{opacity:1}],{duration:300});
  }
 }
 const missionHud=$('expeditionStatus');
 const objective=expeditionStatus(g);
 if(missionHud.textContent!==objective)missionHud.textContent=objective;
 $('hp').textContent=game.p.hp+' / '+game.maxHp;$('hpbar').style.width=(game.p.hp/game.maxHp*100)+'%';$('time').textContent=fmt(game.t);$('kills').textContent=game.kills;$('level').textContent='Ур. '+game.level;$('xp').textContent=game.xp+' / '+game.xpNeed+' XP';$('xpbar').style.width=Math.min(100,game.xp/game.xpNeed*100)+'%';inkSlots(g);$('loadout').textContent=encounterStatus(g)||(g.evoNotice?.until>g.t?'✦ '+g.evoNotice.text:arsenal(g).map(k=>(evolved(g,k)?'✦':'')+gear[k][0]+' '+g[k]).join(' · '))}
function emerge(g){
 const p=g.p, b=g.boss;
 let best=-Infinity;
 for(const radius of [245,195,285])for(let i=0;i<48;i++){
  const a=i*Math.PI/24, q={x:p.x+radius*Math.cos(a),y:p.y+radius*Math.sin(a)};
  if(blocked(q.x,q.y,b.r))continue;
  const score=(clearPath(p,q,3)?3000:0)-Math.abs(radius-245)*30-dist(q,{x:1080,y:530});
  if(score>best){best=score;Object.assign(b,q)}
 }
 burst(b.x,b.y,'#ed92ff',24);
}
function awaken(g){
 g.enemies=g.enemies.filter(e=>!e.jammer&&dist(e,g.p)<200).slice(0,2);g.jammedUntil=0;
 g.spawn=4;
 g.boss={x:1030,y:490,r:45,hp:2300,max:2300,damage:26,hit:0,elder:true,cd:.45,turn:0,marks:[],lanes:[],phase:1,lost:0};
 if(dist(g.p,g.boss)<155||blocked(g.boss.x,g.boss.y,g.boss.r))emerge(g);
 burst(g.boss.x,g.boss.y,'#adffcf',36);g.enemies.push(g.boss);sfx('pulse');g.shake=.25;
}
function bossPhase(b){return b.hp<=b.max*.35?3:b.hp<=b.max*.70?2:1}
function bossBeam(origin,angle,width,length,delay){
 const dx=Math.cos(angle),dy=Math.sin(angle);let reach=0;
 for(let d=0;d<=length;d+=6){if(blocked(origin.x+dx*d,origin.y+dy*d,3))break;reach=d}
 return {x:origin.x,y:origin.y,a:angle,dx,dy,length:reach,r:width,left:delay,total:delay};
}
function beamHit(q,p){
 const d=(p.x-q.x)*q.dx+(p.y-q.y)*q.dy;
 return d>=0&&d<=q.length&&Math.abs((p.x-q.x)*q.dy-(p.y-q.y)*q.dx)<q.r+R&&clearPath(q,p,2)
}
function resolveBossCast(b,g,dt,mini=false){
 let resolved=false;b.beamFx=(b.beamFx??[]).filter(q=>g.t-q.at<.23);
 for(const q of b.marks??[]){
  q.left-=dt;
  if(q.left<=0){burst(q.x,q.y,mini?'#c9a3de':'#ff8d71',18);if(dist(q,g.p)<q.r+R&&clearPath(q,g.p,2))hurt(q.damage??30);resolved=true}
 }
 b.marks=(b.marks??[]).filter(q=>q.left>0);
 for(const q of b.lanes??[]){
  q.left-=dt;
  if(q.left<=0){
   b.beamFx.push({...q,at:g.t});
   for(let d=0;d<q.length;d+=24)burst(q.x+q.dx*d,q.y+q.dy*d,'#c4a2e6',3);
   if(beamHit(q,g.p))hurt(q.damage??25);resolved=true;
  }
 }
 b.lanes=(b.lanes??[]).filter(q=>q.left>0);
 if(b.volley){const v=b.volley;v.left-=dt;if(v.left<=0){
  for(let j=0;j<v.count;j++){
   if(v.gaps&&j%4===2)continue;
   const angle=v.a+(v.fan?(j-(v.count-1)/2)*.23:j*2*Math.PI/v.count);
   g.hostileShots.push({x:b.x,y:b.y,vx:v.speed*Math.cos(angle),vy:v.speed*Math.sin(angle),damage:v.damage,life:2.7,kind:'void'});
  }
  b.volley=null;resolved=true;sfx('pulse')
 }}
 if(resolved&&!b.marks.length&&!b.lanes.length&&!b.volley)b.recoverUntil=g.t+(mini?1.15:.72);
 return b.marks.length||b.lanes.length||b.volley||b.recoverUntil>g.t
}
function elderStep(b,g,dt){
 const p=g.p,phase=bossPhase(b),d=dist(b,p),a=Math.atan2(p.y-b.y,p.x-b.x);
 if(b.phase!==phase){b.phase=phase;b.turn=0;b.phaseAt=g.t;sfx('anomaly');g.shake=Math.max(g.shake,.19)}
 if(resolveBossCast(b,g,dt))return;
 b.lost=d>335||!clearPath(p,b,3)?b.lost+dt:0;
 if(b.lost>1.35){emerge(g);b.lost=0;b.cd=Math.max(b.cd,.2)}
 else if(d<123&&d>1)move(b,-Math.cos(a)*105*dt,-Math.sin(a)*105*dt,b.r);
 else if(d>190)move(b,Math.cos(a)*(phase===3?78:55)*dt,Math.sin(a)*(phase===3?78:55)*dt,b.r);
 b.cd-=dt;
 if(b.cd>0)return;
 b.cd=phase===3?.20:phase===2?.28:.38;
 const turn=b.turn++%(phase===1?2:3);
 if(turn===0){
  b.marks=[{x:p.x,y:p.y,r:phase===1?83:88,left:.95,total:.95}];
  if(phase>=2)for(const sign of (phase===3?[-1,1]:[1])){
   const x=p.x+sign*125*g.moveDir.x,y=p.y+sign*125*g.moveDir.y;
   if(!blocked(x,y,2)||phase===3)b.marks.push({x,y,r:59,left:.95,total:.95})
  }
 }else if(turn===1&&phase>=2){
  b.lanes=[bossBeam(b,a,24,520,1.03)];
  if(phase===3)for(const off of [-.72,.72])b.lanes.push(bossBeam(b,a+off,21,480,1.03));
 }else{
  b.volley={a,count:phase===1?12:phase===2?16:20,speed:phase===3?290:255,damage:phase===3?21:18,left:.68,total:.68,gaps:true};
 }
 sfx('warning');
}
function miniStep(b,g,dt){
 const p=g.p,a=Math.atan2(p.y-b.y,p.x-b.x),d=dist(b,p),warden=b.kind==='warden',rage=b.hp<=b.max*.5;
 if(rage&&!b.rage){b.rage=true;sfx('anomaly');g.evoNotice={text:warden?'Страж · ярость':'Хор · резонанс',until:g.t+3}}
 if(resolveBossCast(b,g,dt,true))return;
 b.cd-=dt;b.dir=a;
 if(b.cd<=0&&d<(warden?195:350)&&clearPath(b,p,3)){
  b.cd=rage?.48:.72;
  const mark=(x,y,r,left,damage)=>({x,y,r,left,total:left,damage});
  if(b.turn++%2===0){
   if(warden){
    b.marks=[mark(b.x,b.y,138,1.05,29)];
    if(rage)b.marks.push(mark(p.x+g.moveDir.x*100,p.y+g.moveDir.y*100,70,1.28,25));
   }else{
    b.marks=[mark(p.x,p.y,88,1.02,23),mark(p.x+g.moveDir.x*120,p.y+g.moveDir.y*120,64,1.02,23)];
    if(rage)b.marks.push(mark(p.x-g.moveDir.x*110,p.y-g.moveDir.y*110,60,1.22,23));
   }
  }else if(warden){
   b.lanes=[bossBeam(b,a,39,410,1.05)];
   if(rage)b.lanes.push(bossBeam(b,a+(b.turn%4===0?.4:-.4),27,390,1.18));
  }else b.volley={a,count:rage?11:7,speed:rage?295:270,damage:19,left:.86,total:.86,fan:true};
  sfx('warning');return
 }
 if(warden||d>230||!clearPath(b,p,3))chase(b,p,dt);
 else lateralMove(b,p,dt,b.speed,.9+(d<145?1.35:.62));
}
function drawElder(b,t){
 const rage=bossPhase(b)===3, glow=rage?'#921dff':'#eb78ff';
 ctx.save();
 drawBossCast(b,t);
 ctx.translate(b.x,b.y);
 if(inkArt.atlas){
  const size=rage?202:185;

  inkGlow(0,-size*.14,39,b.hit?1:.48+.2*Math.sin(t*4));
  rect(-62,-99,124,10,'#07050a');rect(-60,-97,120*b.hp/b.max,6,rage?'#fff':'#a8dfc5');
  ctx.restore();return
 }
 ctx.lineCap='round';
 for(let i=0;i<12;i++){
  ctx.save();ctx.rotate(i*Math.PI/6+t*.17);
  const wave=18*Math.sin(t*3+i),len=77+13*Math.cos(t*2+i);
  for(let j=0;j<13;j++){
   const u=j/12,x=27+(len-27)*u,y=wave*Math.sin(u*4)+u*12,r=11-9*u;
   ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle='#150c24';ctx.fill();
   ctx.beginPath();ctx.arc(x,y-2,r*.72,0,7);ctx.fillStyle=j%3?'#804572':glow;ctx.fill();
  }
  ctx.restore();
 }
 const halo=ctx.createRadialGradient(0,0,5,0,0,51);
 halo.addColorStop(0,'#04020b');halo.addColorStop(.75,'#321631');halo.addColorStop(.88,b.hit?'#fff':glow);halo.addColorStop(1,'#180a26');
 ctx.beginPath();ctx.arc(0,0,51,0,7);ctx.fillStyle=halo;ctx.fill();
 for(let i=0;i<7;i++){
  const x=i?30*Math.cos(i*Math.PI/3):0,y=i?30*Math.sin(i*Math.PI/3):0,k=i?.29:1;
  ctx.save();ctx.translate(x,y);ctx.scale(k,k);
  ctx.beginPath();ctx.ellipse(0,0,26,15+2*Math.sin(t*4),0,0,7);ctx.fillStyle='#ffe3b1';ctx.fill();
  ctx.beginPath();ctx.arc(0,0,14,0,7);ctx.fillStyle=glow;ctx.fill();
  ctx.beginPath();ctx.ellipse(0,0,5,15,0,0,7);ctx.fillStyle='#0b0314';ctx.fill();rect(-5,-8,4,4,'#fff');ctx.restore();
 }
 rect(-54,-66,108,8,'#150d20');rect(-52,-64,104*b.hp/b.max,4,glow);
 ctx.restore();
}

function step(dt){const g=game,p=g.p;g.t=Math.min(300,g.t+dt);if(!g.expedition&&!g.boss&&g.t>=250)awaken(g);spawnWave(g,dt);let {x,y}=inputDir(),m=Math.max(1,Math.hypot(x,y));g.dashCd=Math.max(0,g.dashCd-dt);g.moving=Math.hypot(x,y)>.1;if(g.moving){let len=Math.hypot(x,y);g.moveDir={x:x/len,y:y/len};p.dir=Math.atan2(y,x)}if(!dashMove(g,dt)){const speed=g.speed*dt*Math.min(g.zoneSlow,g.jammedUntil>g.t?JAMMER.slow:1)*sanityMoveFactor(g);move(p,x/m*speed,y/m*speed,R)}updateAnomaly(g,dt);shipStep(g,dt);if(mode!=='playing')return;mindStep(g,dt);powerStep(g);p.hit=Math.max(0,p.hit-dt);g.fire=Math.max(0,g.fire-dt);if(g.rifle>0&&g.fire<=0){let target=null,best=350;for(const e of g.enemies){let d=dist(p,e);if(e.hp>0&&d<=best&&clearPath(p,e,2)){target=e;best=d}}if(target){let a=Math.atan2(target.y-p.y,target.x-p.x);p.dir=a;g.shots.push({x:p.x+Math.cos(a)*17,y:p.y+Math.sin(a)*17,vx:Math.cos(a)*620,vy:Math.sin(a)*620,life:.7,pierce:evolved(g,"rifle")?new Set():null});g.fire=(evolved(g,"rifle")?.4:.5)*attackCooldown(g);muzzle(g,'rifle',a,evolved(g,'rifle'));sfx('rifle')}}
if(!g.nav||g.t>=g.nav.until)g.nav=navField(p);
for(const e of g.enemies){if(e.hp<=0)continue;e.hit=Math.max(0,e.hit-dt);if(e.elder){elderStep(e,g,dt);continue}if(e.mini){miniStep(e,g,dt);continue}const reacting=reactionStep(e,g,dt);if(jammerStep(g,e,dt)||reacting)continue;if(e.special)specialEnemy(e,g,dt);else if(e.kind==='shellback')shellbackStep(e,p,dt);else if(e.kind==='carrier')carrierStep(e,p,dt);else if(e.fast)skitter(e,p,dt);else chase(e,p,dt);for(const other of g.enemies){if(e.state==='windup'||e.state==='charge'||other===e||other.hp<=0)continue;let d=dist(other,e),min=(other.r+e.r)*.75;if(d>0&&d<min)move(e,(e.x-other.x)/d*(min-d)*.15,(e.y-other.y)/d*(min-d)*.15,e.r)}}
fireExtras(g,dt);if(g.pulse>0){g.pulseCd=Math.max(0,g.pulseCd-dt);if(g.pulseCd<=0&&g.enemies.some(e=>e.hp>0&&dist(p,e)<=115)){g.pulseCd=3*attackCooldown(g);g.rings.push({x:p.x,y:p.y,life:.45});for(const e of g.enemies)if(dist(p,e)<=115)damageEnemy(e,24+(g.pulse-1)*8,'pulse');sfx('pulse')}}
if(g.coil>0){g.coilCd=Math.max(0,g.coilCd-dt);if(g.coilCd<=0){const targets=g.enemies.filter(e=>e.hp>0&&dist(p,e)<=220&&clearPath(p,e,2)).sort((a,b)=>dist(p,a)-dist(p,b)).slice(0,hasArtifact(g,'arcRelic')?4:3);if(targets.length){g.coilCd=2*attackCooldown(g);let from=p;for(const e of targets){g.arcs.push({x:from.x,y:from.y,tx:e.x,ty:e.y,life:.22});damageEnemy(e,18+(g.coil-1)*6,'coil');from=e}sfx('coil')}}}
for(const b of g.shots){b.life-=dt;if(b.life<=0)continue;let dx=b.vx*dt,dy=b.vy*dt,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/7));for(let i=0;i<n&&b.life>0;i++){b.x+=dx/n;b.y+=dy/n;if(blocked(b.x,b.y,2)){b.life=0;sfx('wall');burst(b.x,b.y,'#83ced4',4);break}for(const e of g.enemies){if(e.hp>0&&!b.pierce?.has(e)&&dist(b,e)<e.r+3){damageEnemy(e,b.power??(20+(g.rifle-1)*5),b.pellet?'shotgun':'rifle',Math.atan2(b.vy,b.vx),b.blast);if(b.pierce)b.pierce.add(e);else{b.life=0;break}}}}}g.enemies=g.enemies.filter(e=>e.hp>0);hatchBrood(g);g.shots=g.shots.filter(b=>b.life>0);
for(const b of g.hostileShots){b.life-=dt;if(b.life<=0)continue;const dx=b.vx*dt,dy=b.vy*dt,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/6));for(let i=0;i<n&&b.life>0;i++){b.x+=dx/n;b.y+=dy/n;if(blocked(b.x,b.y,5)){b.life=0;burst(b.x,b.y,'#ecae72',4);break}if(dist(b,p)<R+5){b.life=0;if(!g.dashActive)hurt(b.damage);break}}}g.hostileShots=g.hostileShots.filter(b=>b.life>0);
if(p.hit<=0&&!g.dashActive){let e=g.enemies.find(e=>!e.special&&e.kind!=='shellback'&&!(e.stunUntil>g.t)&&dist(p,e)<R+e.r);if(e)hurt(e.damage)}if(p.hp<=0){updateHud();finish(false);return}if(g.labBoss&&!g.enemies.length){updateHud();finish(true);return}
tickEncounter(g,dt);
for(const tr of g.trails)tr.life-=dt;g.trails=g.trails.filter(tr=>tr.life>0);
for(const o of g.pickups){let d=dist(p,o);if(d<60&&d>20&&clearPath(o,p,2)){const m=Math.min(d-18,140*dt);o.x+=(p.x-o.x)/d*m;o.y+=(p.y-o.y)/d*m}if(dist(p,o)<=25){if(o.lucid)setSanity(g,g.sanity+4);g.xp+=o.value;o.value=0;sfx('xp')}}g.pickups=g.pickups.filter(o=>o.value>0);
for(const r of g.rings)r.life-=dt;g.rings=g.rings.filter(r=>r.life>0);for(const a of g.arcs)a.life-=dt;g.arcs=g.arcs.filter(a=>a.life>0);
for(const a of g.particles){a.life-=dt;a.x+=a.vx*dt;a.y+=a.vy*dt}g.particles=g.particles.filter(a=>a.life>0);g.flashes=g.flashes.filter(f=>g.t-f.at<f.life);g.impacts=g.impacts.filter(f=>g.t-f.at<f.life);g.shake=Math.max(0,g.shake-dt);g.flash=Math.max(0,g.flash-dt);if(g.t<300)offerEncounter(g);updateHud();if(g.t>=300){finish(!g.expedition&&g.boss.hp===0);return}if(g.expedition){stepExpedition(g,dt);if(mode!=='playing')return}if(collectArtifactContainer(g))return;if(g.xp>=g.xpNeed)levelUp()}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
// World-space props, styled as the ship's existing pixel machinery. No UI modal.
function drawEncounterGround(g){
 const state=g.encounters,q=state?.pending,fx=state?.fx;
 ctx.save();
 if(q&&q.deck===layoutIndex){
  const d=encounterDefs[q.id],pulse=.5+.5*Math.sin(g.t*5),ready=d.cost(g);
  ctx.globalAlpha=.12+.06*pulse;ctx.fillStyle=d.color;ctx.beginPath();ctx.arc(q.x,q.y,encounterRadius,0,7);ctx.fill();ctx.globalAlpha=1;
  ctx.lineWidth=2;ctx.strokeStyle=ready?d.color:'#8b8b82';ctx.setLineDash([9,5]);ctx.beginPath();ctx.arc(q.x,q.y,encounterRadius,0,7);ctx.stroke();ctx.setLineDash([]);
  for(let i=0;i<4;i++){const a=i*Math.PI/2;rect(q.x+Math.cos(a)*encounterRadius-3,q.y+Math.sin(a)*encounterRadius-3,6,6,d.color)}
  if(q.hold>0){ctx.lineWidth=5;ctx.strokeStyle='#f3e8c6';ctx.beginPath();ctx.arc(q.x,q.y,encounterRadius+5,-Math.PI/2,-Math.PI/2+Math.PI*2*q.hold/encounterHold);ctx.stroke()}
 }
 if(fx&&fx.deck===layoutIndex&&fx.until>g.t){
  const t=1-(fx.until-g.t)/.8;ctx.globalAlpha=1-t;ctx.lineWidth=4;ctx.strokeStyle=encounterDefs[fx.id].color;
  ctx.beginPath();ctx.arc(fx.x,fx.y,20+t*95,0,7);ctx.stroke();ctx.globalAlpha=1
 }
 if(overchargeActive(g)){
  ctx.globalAlpha=.5;ctx.strokeStyle='#e88e74';ctx.lineWidth=2;ctx.setLineDash([6,7]);ctx.beginPath();ctx.arc(g.p.x,g.p.y,34+Math.sin(g.t*8)*3,0,7);ctx.stroke();ctx.setLineDash([])
 }
 ctx.restore()
}
function drawArtifactContainers(g){
 for(const q of g.artifactContainers){
  if(q.deck!==layoutIndex)continue;
  const pulse=.5+.5*Math.sin(g.t*5);
  ctx.save();ctx.translate(q.x,q.y);
  ctx.fillStyle='#0a1514c9';ctx.beginPath();ctx.ellipse(0,5,25,10,0,0,7);ctx.fill();
  rect(-23,-23,46,29,'#101b1c');rect(-20,-27,40,30,'#786649');rect(-17,-21,34,23,'#3a4339');
  rect(-20,-27,40,8,'#b2a079');rect(-20,-18,40,3,'#222d2d');
  for(const x of [-19,15]){rect(x,-25,4,27,'#c1b394');rect(x+1,-18,2,16,'#4a493b')}
  rect(-8,-15,16,13,'#111f21');rect(-5,-13,10,9,'#94dacc');
  ctx.globalAlpha=.5+.5*pulse;rect(-3,-11,6,5,'#f9f4cd');ctx.globalAlpha=1;
  ctx.strokeStyle='#c9b67f';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,3,30,0,7);ctx.stroke();
  if(dist(g.p,q)<=160){ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.max(16,Math.round(11/scale))+'px monospace';const label='Контейнер артефакта',w=ctx.measureText(label).width;rect(-w/2-5,-52,w+10,22,'#101818e8');ctx.fillStyle='#e5d4a0';ctx.fillText(label,0,-41)}
  ctx.restore()
 }
}
function drawEncounterProp(ctx,id,pulse){
 const c=encounterDefs[id].color;
 const rect=(x,y,w,h,color)=>{
  ctx.fillStyle=color;
  ctx.fillRect(Math.round(x),Math.round(y),w,h);
 };
 ctx.save();
 // Each prop has a distinct silhouette and light pattern, not just a different color.
 ctx.fillStyle='#080e11cc';ctx.beginPath();ctx.ellipse(0,18,32,13,0,0,7);ctx.fill();
 if(id==='distress'){
  rect(-23,-18,46,38,'#182a31');rect(-19,-22,38,38,'#3e5660');rect(-17,-17,34,26,'#14252b');
  rect(-14,-14,28,15,'#0b171e');rect(-11,-11,22,9,'#367c8f');rect(-8,-8,16,3,c);
  rect(-3,-40,6,17,'#94aeb2');rect(-7,-43,14,5,c);rect(-23,10,12,8,'#788f94');rect(11,10,12,8,'#788f94');
  ctx.globalAlpha=.35+.4*pulse;ctx.strokeStyle=c;ctx.lineWidth=2;for(const r of [14,23,32]){ctx.beginPath();ctx.arc(0,-39,r,Math.PI*1.2,Math.PI*1.8);ctx.stroke()}ctx.globalAlpha=1
 }else if(id==='altar'){
  rect(-28,10,56,12,'#171421');rect(-22,5,44,12,'#57445e');rect(-12,-22,24,35,'#38273f');rect(-4,-18,8,23,c);
  ctx.fillStyle='#211b2c';ctx.beginPath();ctx.moveTo(0,-47);ctx.lineTo(22,-22);ctx.lineTo(0,2);ctx.lineTo(-22,-22);ctx.closePath();ctx.fill();ctx.strokeStyle=c;ctx.lineWidth=2;ctx.stroke();
  ctx.globalAlpha=.45+.5*pulse;ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,-40);ctx.lineTo(10,-22);ctx.lineTo(0,-5);ctx.lineTo(-10,-22);ctx.closePath();ctx.fill();ctx.globalAlpha=1
 }else if(id==='cache'){
  rect(-32,-16,64,38,'#161e20');rect(-29,-20,58,36,'#6f5e40');rect(-25,-15,50,28,'#3b3e36');rect(-26,-19,52,12,'#9c8357');
  for(const x of [-24,19]){rect(x,-18,5,31,'#c2aa76');rect(x+1,-11,3,20,'#201f18')}
  rect(-9,-7,18,15,'#111d20');rect(-4,-4,8,8,c);rect(-30,15,60,4,'#222729');
  ctx.globalAlpha=pulse;rect(-5,-4,10,3,'#faf0b6');ctx.globalAlpha=1
 }else{
  rect(-23,-27,46,48,'#342a2c');rect(-18,-31,36,48,'#605554');rect(-11,-25,22,38,'#24181d');
  rect(-7,-18,14,25,c);rect(-5,-14,10,16,'#ffd0a0');
  for(const side of [-1,1]){rect(side*23-4,-20,8,30,'#81716b');rect(side*30-4,-7,8,19,'#4b4140');rect(side*30-2,-3,4,8,c)}
  ctx.strokeStyle=c;ctx.lineWidth=2;ctx.globalAlpha=.4+.5*pulse;ctx.beginPath();ctx.moveTo(-10,-22);ctx.lineTo(5,-12);ctx.lineTo(-3,-2);ctx.lineTo(12,8);ctx.stroke();ctx.globalAlpha=1
 }
 ctx.restore();
}
function drawEncounterObject(g){
 const q=g.encounters?.pending;if(!q||q.deck!==layoutIndex)return;
 const d=encounterDefs[q.id];
 ctx.save();
 ctx.translate(q.x,q.y-28);
 drawEncounterProp(ctx,q.id,.5+.5*Math.sin(g.t*7));
 ctx.restore();
 // World labels are rendered above actors, readable at the existing minimum zoom.
 const lines=[d.name+' · '+Math.max(0,Math.ceil(q.until-g.t))+' с'];
 if(dist(g.p,q)<=145)lines.push(d.price,d.reward(g));
 if(dist(g.p,q)<=encounterRadius)lines.push(!d.cost(g)?'Недостаточно ресурса':q.hold>0?'Активация '+Math.round(q.hold/encounterHold*100)+'%':'Остановитесь на 1,5 с');
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';const font=Math.max(18,Math.round(12/scale));
 const rows=[];
 for(let i=0;i<lines.length;i++){
  ctx.font=(i===0?'bold ':'')+font+'px monospace';
  let row='';for(const word of lines[i].split(' ')){const next=row?row+' '+word:word;if(row&&ctx.measureText(next).width>330){rows.push({text:row,i});row=word}else row=next}if(row)rows.push({text:row,i})
 }
 const h=font+5;let y=q.y-83-(rows.length-1)*h;
 for(const {text,i} of rows){ctx.font=(i===0?'bold ':'')+font+'px monospace';const w=ctx.measureText(text).width;
  ctx.fillStyle='#101818e8';ctx.fillRect(q.x-w/2-6,y-h/2,w+12,h);ctx.fillStyle=i===0?d.color:i===1?'#f2b99b':'#e5e2d2';ctx.fillText(text,q.x,y);y+=h
 }ctx.restore()
}
function drawExpeditionTarget(g){
 const target=expeditionTarget(g);
 if(!target||!g.defeatedMinis?.warden||layoutIndex!==target.deck)return;
 const {x,y,label}=target;
 const radius=target.radius??EXPEDITION_RADIUS;
 ctx.save();
 ctx.strokeStyle='#e2c285';
 ctx.lineWidth=2;
 ctx.beginPath();
 ctx.arc(x,y,radius,0,Math.PI*2);
 ctx.stroke();
 if(g.expedition.hold>0){
  ctx.lineWidth=5;
  ctx.beginPath();
  ctx.arc(x,y,radius,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,g.expedition.hold/expeditionDuration(g,target)));
  ctx.stroke();
 }
 rect(x-12,y-8,24,16,'#382b2a');
 rect(x-9,y-5,18,10,'#9b714b');
 rect(x-6,y-2,12,3,'#efcf89');
 ctx.font='bold 14px monospace';
 ctx.textAlign='center';
 ctx.fillStyle='#efdca8';
 ctx.fillText(label,x,y-radius-9);
 ctx.restore();
}
function drawGround(){
 const p=game.p;
drawShipFeatures(game);drawExpeditionTarget(game);drawMind(game);drawEncounterGround(game);for(const q of game.visions)drawVoidMark(q,game.t,false);
for(const o of game.pickups){if(o.lucid){ctx.strokeStyle='#efffff';ctx.lineWidth=2;ctx.strokeRect(o.x-8,o.y-8,16,16)}rect(o.x-5,o.y-5,10,10,'#0f231c');rect(o.x-3,o.y-4,6,8,'#acdcca');rect(o.x-1,o.y-3,2,5,'#ffffff')}drawPulseRings(game);
 for(const e of game.enemies){
  if(e.elder){drawElder(e,game.t);continue}
  if(e.mini){drawBossCast(e,game.t);continue}
  if(e.state==='windup'){
   if(e.kind==='leech'||e.kind==='whisperer')drawBestiaryWarning(e,game);
   else drawEnemyWarning(e,game);
  }
  if(e.kind==='shellback')drawShellGuard(e,game);
 }
}
function screenEffects(){let gr=ctx.createRadialGradient(vw*.5,vh*.5,Math.min(vw,vh)*.22,vw*.5,vh*.5,Math.max(vw,vh)*.75);gr.addColorStop(0,'#0000');gr.addColorStop(1,'#03060c76');ctx.fillStyle=gr;ctx.fillRect(0,0,vw,vh);if(game)drawWhispers(game);if(game&&sanityPoints(game)<=30){let v=ctx.createRadialGradient(vw*.5,vh*.5,Math.min(vw,vh)*.25,vw*.5,vh*.5,Math.max(vw,vh)*.66);v.addColorStop(0,'#0000');v.addColorStop(1,'#021815bf');ctx.fillStyle=v;ctx.fillRect(0,0,vw,vh)}if(game?.flash>0&&mode==='playing'){ctx.fillStyle='rgba(185,65,35,'+game.flash*1.35+')';ctx.fillRect(0,0,vw,vh)}}

function birthday(){
 if(typeof location==='undefined'||!location.hash.startsWith('#ish-vaal='))return false;
 let name;
 try{name=decodeURIComponent(location.hash.slice(10)).trim().slice(0,32)}catch{return false}
 if(!name)return false;
 mode='menu';visibleGame(false);
 html(`<div class="birthday">
 <div class="levelInfo">БОРТОВАЯ СВЯЗЬ　/　ЛИЧНОЕ ПОСЛАНИЕ</div>
 <svg viewBox="0 0 320 154" width="100%" aria-hidden="true">
 <g stroke="#b576aa" stroke-width="6" fill="none" stroke-linecap="round">
 <path d="M129 122 Q80 147 76 99 T37 85 M193 122 Q240 147 244 99 T283 85 M120 120 Q58 160 31 119 M200 120 Q262 160 289 119"/>
 </g>
 <ellipse cx="160" cy="135" rx="83" ry="8" fill="#100a19"/>
 <rect x="97" y="70" width="126" height="65" rx="8" fill="#61325a" stroke="#c18dac" stroke-width="2"/>
 <path d="M97 92V75Q97 65 108 65H212Q223 65 223 75V101Q210 114 209 93T187 93T158 87T130 92T112 90T97 92" fill="#ffbfca"/>
 <path d="M123 101Q160 68 197 101Q160 134 123 101" fill="#ffe9cc"/>
 <circle cx="160" cy="101" r="15" fill="#bc509e"/><ellipse cx="160" cy="101" rx="4" ry="14" fill="#1d1021"/>
 ${[121,160,199].map(x=>'<g transform="translate('+x+' 0)"><path stroke="#a6e3d4" stroke-width="8" d="M0 65V40"/><path class="wick" fill="#ffca7e" d="M0 35Q-14 31 1 10Q13 31 0 35"/></g>').join('')}
 </svg>
 <h2></h2><p>Я заглянул в бездну, чтобы узнать, что тебе подарить. Бездна попросила открыть окно.</p>
 <p>Желаю здоровья побольше, верных друзей и чтобы рассудка хватало на все ваши идеи!</p>
 <b>Иш-Ваал</b><small>Древний бог и организатор праздников</small></div>`);
 panel.querySelector('h2').textContent='С днём рождения, '+name+'!';
 btn('Задуть свечи',()=>{sfx('victory');menu()},true);return true
}
addEventListener("hashchange",()=>{if(mode==="menu"&&!birthday())menu()});
if(!birthday())menu();
