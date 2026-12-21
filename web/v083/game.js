'use strict';
const $=id=>document.getElementById(id), canvas=$('game'),ctx=canvas.getContext('2d'), overlay=$('overlay'),panel=$('panel'), hud=$('hud'),stick=$('stick'),thumb=$('thumb');
const W=2016,H=1134, R=15, defaults={master:100,music:70,effects:80,quality:'medium',shake:true,dashMode:'dynamic'};
let settings={...defaults};try{settings={...defaults,...JSON.parse(localStorage.getItem('eh-settings')||'{}')}}catch{}
let mode='menu', returnMode='menu', keys=new Set(), joy={x:0,y:0,id:null}, game=null, last=0, vw=1,vh=1,scale=1,cx=0,cy=0, audio=null, musicTimer=0;
const touch=()=>matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>0;
// Floor coordinates in the 840-wide reference, clockwise from the port airlock.
const deckOutline=[
 [303,118],[351,118],[353,132],[412,135],[491,154],[490,164],[640,190],
 [673,176],[741,153],[784,139],[777,114],[812,114],[832,162],[813,207],
 [837,229],[767,231],[710,239],[650,256],[613,278],[594,302],[584,330],
 [591,361],[606,387],[621,402],[582,468],[500,468],[454,427],[391,404],
 [373,378],[279,344],[254,377],[127,468],[4,468],[4,432],[205,342],
 [204,317],[164,301],[87,280],[75,257],[147,224],[218,191],[298,157],[307,141]
].map(([x,y])=>[x*2.4,y*2.4]);
const reactor={x:1440,y:282},gates=[{x:784,y:314},{x:1910,y:310},{x:170,y:1070},{x:1295,y:1080}];
// Precompute distance to the railings in thirds of a world unit for movement and navigation.
const clearance=(()=>{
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
 for(let i=W;i<a.length-W;i++)if(a[i])a[i]=Math.min(a[i],a[i-1]+3,a[i-W]+3,a[i-W-1]+4,a[i-W+1]+4);
 for(let i=a.length-W-1;i>=W;i--)if(a[i])a[i]=Math.min(a[i],a[i+1]+3,a[i+W]+3,a[i+W-1]+4,a[i+W+1]+4);
 return a
})();

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function fit(){const d=Math.min(devicePixelRatio||1,2);vw=canvas.clientWidth;vh=canvas.clientHeight;canvas.width=Math.round(vw*d);canvas.height=Math.round(vh*d);ctx.setTransform(d,0,0,d,0,0);ctx.imageSmoothingEnabled=true;scale=Math.max(.52,Math.min(1.55,Math.max(vw/W,vh/H,Math.min(vw/1390,vh/850))));}
window.addEventListener('resize',fit);fit();
function blocked(x,y,r){return x<0||x>=W||y<0||y>=H||clearance[Math.floor(y)*W+Math.floor(x)]<3*r+2}
function move(o,dx,dy,r){if(!blocked(o.x+dx,o.y,r))o.x+=dx;if(!blocked(o.x,o.y+dy,r))o.y+=dy;}
function unlock(){gameAudio.init(settings);gameAudio.setScene(mode)}
function sfx(name){gameAudio.play(name)}
let lastTap=null;function clearInput(){lastTap=null;$('dashMarker').hidden=true;keys.clear();joy={x:0,y:0,id:null};stick.hidden=true;thumb.style.transform='translate(-50%,-50%)'}
function visibleGame(on){gameAudio.setScene(mode);$('app').setAttribute('data-mode',mode);hud.hidden=!on;stick.hidden=true;$('xpHud').hidden=!on;$('sanityHud').hidden=!on;const dynamic=touch()&&settings.dashMode==='dynamic';$('dash').hidden=dynamic;$('dynamicDashStatus').hidden=!dynamic;overlay.hidden=mode==='playing';fit();}
function btn(label,action,primary=false){const b=document.createElement('button');b.textContent=label;if(primary)b.className='primary';b.addEventListener('click',()=>{unlock();sfx('click');action()});panel.append(b);return b}
function html(s){panel.innerHTML=s}
function menu(){panel.classList.remove('levelMenu');mode='menu';clearInput();game=null;$('app').style.setProperty('--infection','0');$('app').setAttribute('data-corruption','stable');visibleGame(false);html('<div class="menuMark"><div class="sector">СОБОР БЕЗДНЫ</div><h1 class="wordmark" aria-label="VOIDVEIN">VOIDVEIN</h1><p>Продержись пять минут на борту и убей Иш-Ваала.</p></div>');const form=document.createElement('div');form.className='nickForm';form.innerHTML='<label for="nickname">Никнейм</label><input id="nickname" maxlength="20" autocomplete="off" placeholder="Введите никнейм"><small>Архивная сборка: результаты не отправляются в общий рейтинг.</small><div class="nickError" role="status"></div>';panel.append(form);const nick=form.querySelector('input');nick.value=ranking.nick;nick.oninput=()=>{if(ranking.valid(nick.value))ranking.save(nick.value);form.querySelector('.nickError').textContent=''};btn('Начать забег',()=>{if(!ranking.save(nick.value)){form.querySelector('.nickError').textContent='Никнейм: 2–20 букв, цифр, пробелов, дефисов или подчёркиваний.';nick.focus();return}start()},true);btn('Таблица лидеров',()=>leaderboard('menu'));btn('Управление' ,()=>controls('menu'));btn('Настройки',()=>options('menu'));panel.insertAdjacentHTML('beforeend','<div class="version">v0.8.3　·　РЕАКТОРНАЯ ПАЛУБА</div>')}
function controls(from){returnMode=from;mode='controls';visibleGame(false);html('<h2>Управление</h2>'+ (touch()?'<p>Коснитесь свободной области арены и тяните палец для перемещения. В динамическом режиме коснитесь арены ещё одним пальцем при удержании джойстика или дважды быстро коснитесь одной области. В фиксированном режиме нажмите кнопку «Рывок». Выбор режима находится в настройках.</p>':'<div class="keys">W A S D / ↑ ← ↓ →</div><p>Перемещение персонажа. Пробел или Shift — рывок. Esc — пауза.</p>')+'<p>Оружие автоматически атакует ближайшего противника в радиусе действия. Ручного прицеливания нет.</p><p>Уходите из круга до вспышки. Разлом выжигает рассудок, гравитация притягивает. Белые кристаллы особых врагов дают +4 рассудка. Светлые зоны с крестом и «Якорь сознания» восстанавливают рассудок. При 70% слышен шёпот, при 50% появляются фантомы. Развейте их рывком. При 30% урон +25%, скорость −20%, появляются метки. При 10% теряете 2 HP каждые 4 с. При нуле входящий урон +50%, преследователь исчезает при восстановлении рассудка. Иш-Ваал приходит в 4:10. Убейте его и доживите до 5:00. Каждый третий уровень даёт мутацию. До 4 видов оружия, до 5 уровней каждого. Эволюции активируются автоматически. Рецепты есть в паузе. За забег можно трижды перебросить обычные улучшения.</p><p>Рывок защищает от урона, перезарядка — 3 секунды. Пунктирная линия предупреждает об атаке противника.</p>');btn('Назад',()=>back(from))}
function save(){gameAudio.update(settings);try{localStorage.setItem('eh-settings',JSON.stringify(settings))}catch{}}
function options(from){returnMode=from;mode='settings';visibleGame(false);html('<h2>Настройки</h2>');for(const [k,label] of [['master','Общая громкость'],['music','Музыка'],['effects','Звуковые эффекты']]){const l=document.createElement('label');l.className='setting';l.innerHTML='<span>'+label+'<b>'+settings[k]+'%</b></span><input type="range" min="0" max="100" step="1" value="'+settings[k]+'">';l.querySelector('input').oninput=e=>{settings[k]=+e.target.value;l.querySelector('b').textContent=settings[k]+'%';save()};panel.append(l)}
const l=document.createElement('label');l.className='setting';l.innerHTML='<span>Качество визуальных эффектов</span><select><option value="low">Низкое</option><option value="medium">Среднее</option><option value="high">Высокое</option></select>';l.querySelector('select').value=settings.quality;l.querySelector('select').onchange=e=>{settings.quality=e.target.value;save()};panel.append(l);
const dashSelect=document.createElement('label');dashSelect.className='setting';dashSelect.innerHTML='<span>Управление рывком (сенсорное)</span><select><option value="dynamic">Динамическое — касанием</option><option value="fixed">Фиксированная кнопка</option></select><small>Динамический режим: второй палец на арене или двойное касание.</small>';dashSelect.querySelector('select').value=settings.dashMode;dashSelect.querySelector('select').onchange=e=>{settings.dashMode=e.target.value;save()};panel.append(dashSelect);
const check=document.createElement('label');check.innerHTML='<input type="checkbox" '+(settings.shake?'checked':'')+'> Тряска экрана';check.querySelector('input').onchange=e=>{settings.shake=e.target.checked;save()};panel.append(check);btn('Проверить звук',()=>sfx('preview'));btn('Проверить музыку',()=>sfx('musicPreview'));btn('Сбросить настройки',()=>{settings={...defaults};save();options(from)});btn('Назад',()=>back(from));}
function back(from){if(from==='paused')pause();else menu()}
function start(){game={nickname:ranking.nick,p:{x:900,y:615,hp:100,dir:0,hit:0},enemies:[],shots:[],particles:[],t:0,spawn:.6,fire:0,kills:0,dealt:0,taken:0,shake:0,flash:0,xp:0,level:1,xpNeed:20,pickups:[],shotgun:0,disc:0,flame:0,blades:0,abyss:0,ready:{},effects:[],discs:[],rolls:3,rifle:1,coil:0,pulse:0,pulseCd:0,coilCd:0,speed:180,maxHp:100,upgradeCounts:{},rings:[],arcs:[],nav:null,sanity:100,maxSanity:100,accepted:false,depth:0,decay:0,ghosts:[],ghostAt:0,hunter:null,pool:null,nextPool:38,whisperAt:0,visions:[],visionCd:2,anomaly:null,nextAnomaly:15,anomalyCount:0,mutations:{},damageMult:1,cooldownMult:1,zoneSlow:1,minSanity:100,dashCd:0,dashLeft:0,dashDir:{x:1,y:0},moveDir:{x:1,y:0},dashActive:false,hostileShots:[],trails:[],firstCharger:false,firstSpitter:false};mode='playing';clearInput();musicTimer=0;visibleGame(true);updateHud();sfx('start');}
function pause(){if(!game)return;mode='paused';clearInput();visibleGame(false);html('<h2>Пауза</h2>'+equipment(game)+'<p class="statNote">Рассудок: '+Math.round(game.sanity)+' / '+game.maxSanity+(!game.accepted&&game.depth>=10?'<br>Зов Бездны · '+Math.floor(game.depth)+' / 60 с ниже 10%':'')+'<br>Мутации: '+mutationSummary(game)+'</p>');btn('Продолжить',resume,true);btn('Управление',()=>controls('paused'));btn('Настройки',()=>options('paused'));btn('Главное меню',()=>{mode='confirm';html('<h2>Покинуть забег?</h2><p>Прогресс текущего забега будет потерян.</p>');btn('Покинуть',menu);btn('Отмена',pause,true)})}
function resume(){mode='playing';clearInput();visibleGame(true)}
function fmt(t){const n=Math.floor(t);return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
function finish(win){mode='result';clearInput();visibleGame(false);sfx(win?'victory':'death');html('<h2 style="color:'+(win?'#d9ba77':'#df7979')+'">'+(win?'Забег завершён — победа':game.t>=300&&game.p.hp>0?'Время вышло · Иш-Ваал выжил':'Вы погибли')+'</h2>');for(const [label,v] of [['Время выживания',fmt(game.t)],['Уничтожено противников',game.kills],['Нанесено урона',game.dealt],['Получено урона',game.taken],['Достигнутый уровень',game.level],['Минимум рассудка',Math.round(game.minSanity)],['Получено мутаций',Object.values(game.mutations).reduce((a,b)=>a+b,0)]]){let d=document.createElement('div');d.className='resultline';d.innerHTML='<span>'+label+'</span><strong>'+v+'</strong>';panel.append(d)}const record={playerId:ranking.playerId,nickname:game.nickname,seconds:Math.floor(game.t),kills:game.kills,level:game.level,won:win};ranking.result=record;renderScoreSave(record);btn('Повторить забег',start,true);btn('Таблица лидеров',()=>leaderboard('result'));btn('Главное меню',menu)}
function renderScoreSave(record){const wrap=document.createElement('div');wrap.className='scoreBox';const caption=document.createElement('div');caption.textContent='Очки: '+ranking.score(record.seconds,record.kills,record.won);const status=document.createElement('small');status.textContent='Архивная сборка · результат не отправляется в рейтинг';wrap.append(caption,status);panel.append(wrap)}
function leaderboard(from){mode='leaderboard';visibleGame(false);html('<h2>Таблица лидеров</h2><p>Лучшие результаты текущего сезона. Очки = устранения × 100 + секунды выживания + 1000 за победу.</p>');const table=document.createElement('div');table.className='leaderTable';panel.append(table);async function show(){table.textContent='Загрузка…';try{const rows=await ranking.get();table.replaceChildren();if(!rows.length){table.textContent='Пока нет рекордов. Станьте первым!';return}const head=document.createElement('div');head.className='leaderRow header';for(const label of ['№','Ник','Очки','Время']){const d=document.createElement('span');d.textContent=label;head.append(d)}table.append(head);rows.forEach((e,i)=>{const row=document.createElement('div');row.className='leaderRow';for(const v of [i+1,e.nickname,e.score,fmt(e.seconds)]){const d=document.createElement('span');d.textContent=String(v);row.append(d)}table.append(row)})}catch{table.textContent='Таблица временно недоступна.'}}btn('Обновить',show);btn('Назад',()=>{if(from==='result'&&game){finish(ranking.result?.won===true)}else menu()});show()}
$('pause').onclick=pause;addEventListener('keydown',e=>{if((mode==='playing'||mode==='paused')&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Escape'].includes(e.key))e.preventDefault();if(e.key==='Escape'&&!e.repeat){if(mode==='playing')pause();else if(mode==='paused')resume();else if(mode==='controls'||mode==='settings')back(returnMode);return}keys.add(e.code);if(mode==='playing'&&!e.repeat&&(e.code==='Space'||e.code==='ShiftLeft'||e.code==='ShiftRight')){e.preventDefault();triggerDash()}});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{if(mode==='playing')pause();clearInput()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')pause();gameAudio.visible(document.hidden)});
function inputDir(){return {x:(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joy.x,y:(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+joy.y}}
function triggerDash(){if(mode!=='playing'||!game||game.dashCd>0)return false;let g=game,dir=inputDir(),m=Math.hypot(dir.x,dir.y);g.dashDir=m>.1?{x:dir.x/m,y:dir.y/m}:{...g.moveDir};g.dashCd=3;g.dashLeft=.18;g.dashActive=true;sfx('dash');updateHud();return true}
$('dash').addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'){e.preventDefault();triggerDash()}});
$('dash').onclick=()=>triggerDash();
function dashMove(g,dt){const p=g.p;g.dashActive=g.dashLeft>0;if(!g.dashActive)return false;const t=Math.min(dt,g.dashLeft),d=720*t,n=Math.max(1,Math.ceil(d/6));g.trails.push({x:p.x,y:p.y,life:.18});for(let i=0;i<n;i++){let nx=p.x+g.dashDir.x*d/n,ny=p.y+g.dashDir.y*d/n;if(blocked(nx,ny,R)){g.dashLeft=0;break}p.x=nx;p.y=ny}g.dashLeft=Math.max(0,g.dashLeft-t);return true}
function hurt(amount){const g=game,p=g.p;if(p.hp<=0||p.hit>0||g.dashActive)return false;let damage=Math.min(p.hp,Math.ceil(amount*(g.sanity<=0?1.5:1)));p.hp-=damage;g.taken+=damage;setSanity(g,g.sanity-9);p.hit=.65;g.shake=.18;g.flash=.15;sfx('hurt');return true}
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
const passable=Array.from({length:N},(_,i)=>{const p=center(i);return !blocked(p.x,p.y,17)});
const neighbors=i=>{const x=i%COLS,y=Math.floor(i/COLS),a=[];if(x>0)a.push(i-1);if(x<COLS-1)a.push(i+1);if(y>0)a.push(i-COLS);if(y<ROWS-1)a.push(i+COLS);return a};
function clearPath(a,b,r){let d=dist(a,b),n=Math.max(1,Math.ceil(d/8));for(let i=1;i<=n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,r))return false;return true}
function cellAt(p){return clamp(Math.floor(p.x/CELL),0,COLS-1)+clamp(Math.floor(p.y/CELL),0,ROWS-1)*COLS}
function nearestCell(p,r,field=null){const i=cellAt(p),x=i%COLS,y=Math.floor(i/COLS);let best=-1,score=Infinity;for(let yy=Math.max(0,y-3);yy<=Math.min(ROWS-1,y+3);yy++)for(let xx=Math.max(0,x-3);xx<=Math.min(COLS-1,x+3);xx++){const j=yy*COLS+xx;if(!passable[j]||(field&&field[j]<0))continue;const c=center(j),d=dist(p,c);if(d<score&&clearPath(p,c,r)){score=d;best=j}}return best}
function navField(p){let target=nearestCell(p,15);if(target<0)return null;let d=new Int16Array(N);d.fill(-1);let q=new Int32Array(N),a=0,b=1;q[0]=target;d[target]=0;while(a<b){let i=q[a++];for(const j of neighbors(i))if(passable[j]&&d[j]<0&&clearPath(center(i),center(j),17)){d[j]=d[i]+1;q[b++]=j}}return {d,target,until:game.t+.3}}
function chase(e,p,dt){let target=p;if(!clearPath(e,p,e.r)){const f=game.nav?.d;if(f){let i=nearestCell(e,e.r,f);if(i>=0){let c=center(i),next=i;for(let j of neighbors(i))if(f[j]>=0&&f[j]<f[next]&&clearPath(e,center(j),e.r))next=j;target=next===i?c:center(next)}}}const a=Math.atan2(target.y-e.y,target.x-e.x);e.dir=a;const speed=Math.min(e.speed*dt,dist(e,target));move(e,Math.cos(a)*speed,Math.sin(a)*speed,e.r)}
function damageEnemy(e,amount){if(e.hp<=0)return;const g=game,raw=Math.round(amount*g.damageMult*(sanityPct(g)<=30?1.25:1));
 // Chitin absorbs part of a heavy hit. Small hits keep their full value.
 const dmg=Math.min(e.hp,e.elder&&raw>35?Math.round(35+15*(1-Math.exp(-(raw-35)/38))):raw);
 e.hp-=dmg;g.dealt+=dmg;e.hit=.12;sfx('impact');burst(e.x,e.y,'#8dc7a4');if(e.hp===0){g.kills++;g.pickups.push({x:e.x,y:e.y,lucid:!!e.special,value:e.fast?5:10});burst(e.x,e.y,'#619e7d',12);sfx('kill')}}
const upgrades=[
{id:'rifle',name:'Рельсовая винтовка',desc:g=>'Урон '+(20+(g.rifle-1)*5)+' → '+(20+g.rifle*5),apply:g=>g.rifle++},
{id:'speed',name:'Сапоги контрабандиста',desc:g=>'Скорость +15 пикс./с',apply:g=>g.speed+=15},
{id:'hp',name:'Броня абордажника',desc:g=>'Максимум здоровья +20, восстановление 20 HP',apply:g=>{g.maxHp+=20;g.p.hp=Math.min(g.maxHp,g.p.hp+20)}},
{id:'pulse',name:'Приливная волна',desc:g=>g.pulse?'Урон импульса +8':'Новое оружие: круговой импульс каждые 3 с',apply:g=>{g.pulse++;g.pulseCd=0}},
{id:'coil',name:'Дуговой разряд',desc:g=>g.coil?'Урон разряда +6':'Новое оружие: цепной разряд каждые 2 с',apply:g=>{g.coil++;g.coilCd=0}},
{id:'focus',name:'Якорь сознания',desc:g=>'Восстановить до 40 единиц рассудка',apply:g=>setSanity(g,g.sanity+40)},
{id:'heal',name:'Настойка смотрителя',desc:g=>'Восстановление до 30 HP',apply:g=>g.p.hp=Math.min(g.maxHp,g.p.hp+30)}
];
const mutations=[
{id:'eye',name:'Третий глаз',desc:g=>'Урон всех атак +30%. Рассудок −20.',apply:g=>{g.damageMult+=.3;setSanity(g,g.sanity-20)}},
{id:'flesh',name:'Чужая плоть',desc:g=>'Макс. HP +30 и лечение 30 HP. Скорость −15 (мин. 90).',apply:g=>{g.maxHp+=30;g.p.hp=Math.min(g.maxHp,g.p.hp+30);g.speed=Math.max(90,g.speed-15)}},
{id:'parasite',name:'Паразит реактора',desc:g=>'Интервал атак −10% от исходного (мин. 50%). Максимум рассудка −10 (мин. 50).',apply:g=>{g.cooldownMult=Math.max(.5,g.cooldownMult-.1);g.maxSanity=Math.max(50,g.maxSanity-10);setSanity(g,g.sanity)}}
];
function mutationSummary(g){return (g.accepted?"Принятие Бездны · щупальца лечат 2 HP каждые 3 с при попадании. ":"")+(mutations.filter(m=>g.mutations[m.id]).map(m=>m.name+' ×'+g.mutations[m.id]).join(', ')||(g.accepted?'':'нет'))}
function sanityPct(g){return 100*g.sanity/g.maxSanity}
function stateName(g){
 const n=sanityPct(g);
 return n===0?'ПСИХОЗ':n<=10?'РАСПАД':n<=30?'БЕЗУМИЕ':n<=50?'ФАНТОМЫ':n<=70?'ШЁПОТ':'РАССУДОК'
}
function setSanity(g,v){
 g.sanity=clamp(v,0,g.maxSanity);g.minSanity=Math.min(g.minSanity,g.sanity);
 const n=sanityPct(g);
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
 const n=sanityPct(g);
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
  const hunter=q===g.hunter,d=dist(p,q),speed=hunter?128:113;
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
    g.accepted=true;g.mutations.acceptance=1;g.lashAt=g.t;
    g.evoNotice={text:'Принятие Бездны · Распад остановлен',until:g.t+5};
    burst(p.x,p.y,'#ff9fde',36);sfx('victory')
   }
  }
 }
 if(g.accepted&&g.t>=g.lashAt&&p.hp>0){
  const victims=targets(g,p,200).slice(0,3);
  if(victims.length){
   g.lashAt=g.t+3;
   for(const e of victims){
    g.effects.push({k:'abyss',x:p.x,y:p.y,tx:e.x,ty:e.y,until:g.t+.32});
    damageEnemy(e,24)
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
  const hunter=q===g.hunter;
  ctx.save();ctx.translate(q.x,q.y);ctx.scale(hunter?1.55:1,hunter?1.55:1);
  ctx.globalAlpha=hunter?1:.68;
  ctx.fillStyle=hunter?'#061a16':'#16332c';ctx.strokeStyle=hunter?'#ffbc7f':'#c7ffe6';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(0,0,14,Math.PI,2*Math.PI);
  for(let i=14;i>=-14;i-=4)ctx.lineTo(i,14+Math.sin(g.t*7+i)*6);
  ctx.closePath();ctx.fill();ctx.stroke();
  rect(-9,-4,18,7,hunter?'#ffc886':'#ddffeb');rect(-2,-5,4,9,'#210f27');
  if(hunter){rect(-13,-18,4,11,'#ffbc7f');rect(9,-18,4,11,'#ffbc7f')}
  ctx.restore()
 }
 ctx.restore()
}
function drawWhispers(g){
 if(sanityPct(g)>70||settings.quality==='low')return;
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
 if(g.t>=g.nextAnomaly){spawnAnomaly(g);g.nextAnomaly=g.t+(g.boss?12:g.t>120?11:15)}
 const a=g.anomaly,p=g.p;
 g.zoneSlow=1;
 const crowd=g.enemies.filter(e=>e.hp>0&&dist(e,p)<145).length;
 setSanity(g,g.sanity-dt*((g.boss?.hp>0?1.2:.65)+Math.min(3,crowd)*.85));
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
 if(sanityPct(g)<=30){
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
 rifle:['Винтовка','Рельсовая винтовка'],pulse:['Импульс','Приливная волна'],coil:['Разряд','Дуговой разряд'],
 shotgun:['Дробовик','Дробовик','Веер из 5 дробин на 215 пикселей'],
 disc:['Диск','Диск сингулярности','Отскакивает между разными целями'],
 blades:['Клинки','Орбитальные клинки','Вращаются вокруг вас и режут врагов'],
 flame:['Огнемёт','Огнемёт','Поджигает врагов в конусе на 2 секунды'],
 abyss:['Око','Око Бездны','Щупальца бьют до 3 целей за 2 рассудка']
};
const recipes={
 rifle:['eye','Взгляд Бездны','Снаряды пробивают врагов, стрельба чаще на 25%'],
 shotgun:['flesh','Костемёт','7 пробивающих костяных осколков'],
 flame:['parasite','Адское пламя','Двойной урон горения, дальность +55'],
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
 return '<div class="gearList">'+arsenal(g).map(k=>'<div><b>'+(evolved(g,k)?'✦ '+recipes[k][1]:gear[k][1])+' · '+g[k]+'/5</b><small>'+recipe(g,k)+'</small></div>').join('')+'</div>'
}
for(const id of ['shotgun','disc','blades','flame','abyss']){
 upgrades.push({id,name:gear[id][1],desc:g=>gear[id][2]+(g[id]?' · Урон ↑':''),apply:g=>g[id]++})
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
function offer(g,previous=[]){
 const mutation=g.level%3===0,pool=mutation?[...mutations]:available(g);
 for(let i=pool.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
 pool.sort((a,b)=>Number(previous.includes(a))-Number(previous.includes(b)));
 const cards=pool.slice(0,3);
 if(!mutation&&!cards.some(u=>g[u.id]&&gear[u.id])){
  const owned=pool.find(u=>gear[u.id]&&g[u.id]&&!previous.includes(u));
  if(owned)cards[0]=owned
 }
 if(!mutation&&sanityPct(g)<=30&&!previous.length&&pool.some(u=>u.id==='focus')&&!cards.some(u=>u.id==='focus')){
  const slot=cards.findIndex(u=>!gear[u.id]||!g[u.id]);
  cards[slot<0?2:slot]=pool.find(u=>u.id==='focus')
 }
 html('<div class="levelInfo">УРОВЕНЬ '+g.level+'　/　ОРУЖИЕ '+arsenal(g).length+'/4</div><h2>'+(mutation?'Выберите мутацию':'Выберите улучшение')+'</h2>');
 overlay.scrollTop=0;
 function take(u){
  if(mode!=='upgrade'||game!==g)return;
  if(u){
   const before=arsenal(g).filter(k=>evolved(g,k));
   u.apply(g);sfx('upgrade');
   const counts=mutation?g.mutations:g.upgradeCounts;counts[u.id]=(counts[u.id]||0)+1;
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
   damageEnemy(e,(3+g.flame)*(evolved(g,'flame')?2:1));e.burnNext=g.t+.48;burst(e.x,e.y,'#ff9f1f',3)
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
    damageEnemy(e,10+5*g.blades);e.cutUntil=g.t+.38
   }
  }
 }
 for(const [k,range,interval] of [['shotgun',215,1.4],['disc',315,1.7],['flame',evolved(g,'flame')?225:170,.32],['abyss',300,2.6]]){
  if(!g[k]||g.ready[k]>g.t)continue;
  const list=targets(g,p,range),first=list[0];
  if(!first)continue;
  const a=Math.atan2(first.y-p.y,first.x-p.x),lv=g[k],evo=evolved(g,k);
  g.ready[k]=g.t+interval*g.cooldownMult;
  if(k==='shotgun'){
   const n=evo?3:2;
   for(let i=-n;i<=n;i++){
    const angle=a+i*.115;
    g.shots.push({x:p.x,y:p.y,vx:720*Math.cos(angle),vy:720*Math.sin(angle),life:.34,pellet:true,power:6+lv*2,pierce:evo?new Set():null})
   }
   sfx('rifle')
  }
  if(k==='flame'){
   g.effects.push({k,x:p.x,y:p.y,a,range,evo,until:g.t+.23});
   for(const e of list){
    const angle=Math.atan2(e.y-p.y,e.x-p.x);
    if(Math.cos(angle-a)<.90)continue;
    damageEnemy(e,3+lv);if(!(e.burnUntil>=g.t))e.burnNext=g.t+.45;e.burnUntil=g.t+2
   }
  }
  if(k==='abyss'){
   setSanity(g,g.sanity-2);sfx('anomaly');
   for(const e of list.slice(0,3)){
    g.effects.push({k,x:p.x,y:p.y,tx:e.x,ty:e.y,until:g.t+.36});
    damageEnemy(e,34+lv*12)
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
   damageEnemy(d.target,d.power);d.seen.add(d.target);d.left--;
   const next=targets(g,d,210).find(e=>!d.seen.has(e));
   if(next)d.target=next;else d.left=0
  }
 }
 g.discs=g.discs.filter(d=>d.left&&d.until>g.t)
}
function drawExtras(g){
 ctx.save();
 for(const q of orbit(g)){
  ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a);
  ctx.fillStyle=evolved(g,'blades')?'#ccffc4':'#ffffff';
  ctx.beginPath();ctx.moveTo(-6,-17);ctx.lineTo(8,0);ctx.lineTo(-4,18);ctx.lineTo(0,0);ctx.fill();ctx.restore()
 }
 for(const d of g.discs){
  ctx.strokeStyle='#fefaff';ctx.lineWidth=4;ctx.beginPath();ctx.arc(d.x,d.y,10,g.t*20,g.t*20+5.5);ctx.stroke();
  rect(d.x-3,d.y-3,6,6,'#fff')
 }
 for(const f of g.effects){
  ctx.save();ctx.translate(f.x,f.y);
  if(f.k==='flame'){
   ctx.rotate(f.a);ctx.globalAlpha=.62;
   for(let i=-4;i<=4;i++){
    const a=i*.105,r=f.range*(.88+.12*Math.cos(i+g.t*40));
    ctx.strokeStyle=f.evo?'#c9ffe7':i%2?'#ff631a':'#ffe08d';ctx.lineWidth=8;
    ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(r*Math.cos(a),r*Math.sin(a));ctx.stroke()
   }
  }else{
   const dx=f.tx-f.x,dy=f.ty-f.y;
   for(const w of [9,3]){
    ctx.lineWidth=w;ctx.strokeStyle=w===9?'#132923':'#c8f8d1';ctx.beginPath();ctx.moveTo(0,0);
    ctx.bezierCurveTo(dx*.33+30,dy*.33-45,dx*.66-30,dy*.66+45,dx,dy);ctx.stroke()
   }
  }
  ctx.restore()
 }
 ctx.restore()
}
function enemy(kind){let x,y;for(let i=0;i<50;i++){const a=Math.random()*Math.PI*2,d=420+Math.random()*120;x=clamp(game.p.x+Math.cos(a)*d,40,W-40);y=clamp(game.p.y+Math.sin(a)*d,40,H-40);if(!blocked(x,y,17)&&dist({x,y},game.p)>260)break; if(i===49){const entry=gates.find(q=>dist(q,game.p)>260);x=entry.x;y=entry.y}}if(!kind&&game.t>20){let r=Math.random();if(r<.18)kind='charger';else if(r<.34)kind='spitter'}let tier=Math.floor(game.t/75),fast=Math.random()<.40;if(kind==='charger'||kind==='spitter'){let charge=kind==='charger',hp=(charge?72:50)+tier*10;game.enemies.push({x,y,hp,max:hp,speed:(charge?111:91)+tier*6,damage:charge?18:12,r:charge?17:14,fast:false,hit:0,dir:0,special:kind,state:'chase',cd:.6,wind:0,attackDir:0,chargeLeft:0,struck:false});return}game.enemies.push({x,y,hp:(fast?20:40)+tier*6,max:(fast?20:40)+tier*6,speed:(fast?177:108)+tier*9,damage:fast?10:16,r:fast?12:16,fast,hit:0,dir:0})}
function specialEnemy(e,g,dt){const p=g.p,d=dist(p,e);e.cd=Math.max(0,e.cd-dt);
if(e.state==='windup'){e.wind-=dt;if(e.wind<=0){if(e.special==='charger'){e.state='charge';e.chargeLeft=.6;e.struck=false;sfx('charge')}else{for(const offset of (g.t>=75?[-.24,0,.24]:[0])){const a=e.attackDir+offset;g.hostileShots.push({x:e.x+Math.cos(a)*18,y:e.y+Math.sin(a)*18,vx:Math.cos(a)*285,vy:Math.sin(a)*285,life:1.8,damage:16})}e.state='chase';e.cd=2.1;sfx('spit')}}return}
if(e.state==='charge'){let step=Math.min(dt,e.chargeLeft)*490,n=Math.max(1,Math.ceil(step/6));for(let i=0;i<n;i++){let nx=e.x+Math.cos(e.attackDir)*step/n,ny=e.y+Math.sin(e.attackDir)*step/n;if(blocked(nx,ny,e.r)){e.chargeLeft=0;break}e.x=nx;e.y=ny;if(!e.struck&&dist(p,e)<R+e.r){e.struck=true;hurt(24)}}e.chargeLeft-=dt;if(e.chargeLeft<=0){e.state='chase';e.cd=2.8}return}
let range=e.special==='charger'?290:365;if(e.cd<=0&&d<=range&&clearPath(e,p,3)){e.state='windup';e.wind=e.special==='charger'?.75:.68;e.attackDir=Math.atan2(p.y-e.y,p.x-e.x);e.dir=e.attackDir;sfx('warning');return}
if(e.special==='spitter'&&d<185&&clearPath(e,p,3)){if(d<125){let a=Math.atan2(e.y-p.y,e.x-p.x);move(e,Math.cos(a)*e.speed*dt,Math.sin(a)*e.speed*dt,e.r)}return}chase(e,p,dt)}
function burst(x,y,color,n=7){let count=settings.quality==='low'?3:settings.quality==='high'?n*2:n;for(let i=0;i<count;i++){let a=Math.random()*6.283,s=28+Math.random()*100;game.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.25+Math.random()*.35,color})}}
function updateHud(){const g=game;const dash=$('dash');$('dashStatus').textContent=g.dashCd>0?(Math.ceil(g.dashCd*10)/10).toFixed(1)+' с':'Готов';dash.className=g.dashCd>0?'':'dashReady';dash.setAttribute('aria-disabled',g.dashCd>0?'true':'false');$('dynamicDashCd').textContent=$('dashStatus').textContent;$('dynamicDashStatus').setAttribute('data-ready',g.dashCd>0?'no':'yes');$('app').style.setProperty('--infection',String(Math.max(0,(100-sanityPct(g))/100)));$('app').setAttribute('data-corruption',sanityPct(g)<=30?'critical':'stable');$('sanityLabel').textContent=stateName(g);$('sanityValue').textContent=(sanityPct(g)>9&&sanityPct(g)<10?'<10':Math.ceil(sanityPct(g)))+'%';$('sanityBar').style.width=(100*g.sanity/g.maxSanity)+'%';const a=g.anomaly;
 let warning=a?(a.type==='rift'?'Разлом':'Притяжение')+(a.arm>g.t?' · Уходи!':' · '+Math.ceil(a.until-g.t)+' с'):'';
 if(g.boss)warning=(g.boss.hp>0?'Иш-Ваал '+Math.ceil(100*g.boss.hp/g.boss.max)+'%'+(g.boss.hp<=g.boss.max/2?' · Ярость':''):'Босс убит')+(warning?' · '+warning:'');
 else if(g.t>=240)warning='Иш-Ваал через '+Math.ceil(250-g.t)+' с';
 const hint=g.accepted?'✦ Принятие Бездны':sanityPct(g)<=10?'−2 HP / 4 с':g.ghosts.length?'Рывок сквозь призрак':g.pool?'Зона с крестом + рассудок':'';
 $('anomalyStatus').textContent=[warning,hint].filter(Boolean).join(' · ')||(g.sanity<=0?'Входящий урон +50%':sanityPct(g)<=30?'Метки · урон +25% · скорость −20%':'');
 $('hp').textContent=game.p.hp+' / '+game.maxHp;$('hpbar').style.width=(game.p.hp/game.maxHp*100)+'%';$('time').textContent=fmt(game.t);$('kills').textContent=game.kills;$('level').textContent='Ур. '+game.level;$('xp').textContent=game.xp+' / '+game.xpNeed+' XP';$('xpbar').style.width=Math.min(100,game.xp/game.xpNeed*100)+'%';inkSlots(g);$('loadout').textContent=g.evoNotice?.until>g.t?'✦ '+g.evoNotice.text:arsenal(g).map(k=>(evolved(g,k)?'✦':'')+gear[k][0]+' '+g[k]).join(' · ')}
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
 g.enemies=g.enemies.filter(e=>dist(e,g.p)<200).slice(0,4);
 g.spawn=4;
 g.boss={x:1370,y:510,r:45,hp:2300,max:2300,damage:26,hit:0,elder:true,cd:.35,turn:0,marks:[],lost:0};
 if(dist(g.p,g.boss)<155)emerge(g);
 burst(g.boss.x,g.boss.y,'#adffcf',36);g.enemies.push(g.boss);sfx('pulse');g.shake=.25;
}
function elderStep(b,g,dt){
 const p=g.p,fury=b.hp<=b.max/2,d=dist(b,p),a=Math.atan2(p.y-b.y,p.x-b.x);
 b.lost=d>335||!clearPath(p,b,3)?b.lost+dt:0;
 if(b.lost>1.35){emerge(g);b.lost=0;b.cd=Math.max(b.cd,.2)}
 else if(d<123&&d>1)move(b,-Math.cos(a)*105*dt,-Math.sin(a)*105*dt,b.r);else if(d>190)move(b,Math.cos(a)*55*dt,Math.sin(a)*55*dt,b.r);
 b.cd-=dt;
 if(b.cd<=0){
  b.cd=fury?1.05:1.48;
  if(b.turn++%2===0){
   b.marks=[{x:p.x,y:p.y,r:92,left:.95}];
   if(fury)for(const s of [-1,1])b.marks.push({x:p.x+s*125*g.moveDir.x,y:p.y+s*125*g.moveDir.y,r:61,left:.95});
   sfx('coil');
  }else{
   const count=fury?16:12;
   for(let j=0;j<count;j++){
    if(j%4===2)continue;const angle=Math.atan2(p.y-b.y,p.x-b.x)+j*2*Math.PI/count;
    g.hostileShots.push({x:b.x,y:b.y,vx:255*Math.cos(angle),vy:255*Math.sin(angle),damage:21,life:3});
   }
   sfx('pulse');
  }
 }
 for(const q of b.marks){
  q.left-=dt;
  if(q.left<=0){burst(q.x,q.y,'#ff647a',22);if(dist(q,p)<q.r+R)hurt(30)}
 }
 b.marks=b.marks.filter(q=>q.left>0);
}
function drawElder(b,t){
 const rage=b.hp<=b.max/2, glow=rage?'#921dff':'#eb78ff';
 ctx.save();
 for(const q of b.marks){
  ctx.beginPath();ctx.arc(q.x,q.y,q.r,0,Math.PI*2);ctx.fillStyle='#c863274a';ctx.fill();
  ctx.lineWidth=6;ctx.strokeStyle='#260e07';ctx.stroke();ctx.lineWidth=3;ctx.setLineDash([10,4]);ctx.strokeStyle='#ffb36e';ctx.stroke();ctx.setLineDash([]);
  ctx.beginPath();ctx.arc(q.x,q.y,q.r*q.left/.95,0,Math.PI*2);ctx.strokeStyle='#ffffff';ctx.stroke();
 }
 ctx.translate(b.x,b.y);
 if(inkArt.atlas){
  const size=rage?202:185;
  ctx.save();ctx.rotate(Math.sin(t*2)*.06);stamp('boss',0,0,size,size*.97);ctx.restore();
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

function step(dt){const g=game,p=g.p;g.t=Math.min(300,g.t+dt);if(!g.boss&&g.t>=250)awaken(g);if(!g.boss){if(!g.firstCharger&&g.t>=8){enemy('charger');g.firstCharger=true}if(!g.firstSpitter&&g.t>=18){enemy('spitter');g.firstSpitter=true}g.spawn-=dt;if(g.spawn<=0){if(g.enemies.length<110){enemy();if(g.t>90&&Math.random()<(g.t>180?.64:.48))enemy()}g.spawn=Math.max(.51,1.32-g.t*.0035)} }else{g.spawn-=dt;if(g.spawn<=0){if(g.enemies.length<35)enemy();g.spawn=g.boss.hp<=0?1.25:g.boss.hp<=g.boss.max/2?2.7:4}}let {x,y}=inputDir(),m=Math.max(1,Math.hypot(x,y));g.dashCd=Math.max(0,g.dashCd-dt);g.moving=Math.hypot(x,y)>.1;if(g.moving){let len=Math.hypot(x,y);g.moveDir={x:x/len,y:y/len};p.dir=Math.atan2(y,x)}if(!dashMove(g,dt))move(p,x/m*g.speed*dt*g.zoneSlow*(sanityPct(g)<=30?.8:1),y/m*g.speed*dt*g.zoneSlow*(sanityPct(g)<=30?.8:1),R);updateAnomaly(g,dt);mindStep(g,dt);p.hit=Math.max(0,p.hit-dt);g.fire=Math.max(0,g.fire-dt);if(g.fire<=0){let target=null,best=350;for(const e of g.enemies){let d=dist(p,e);if(e.hp>0&&d<=best&&clearPath(p,e,2)){target=e;best=d}}if(target){let a=Math.atan2(target.y-p.y,target.x-p.x);p.dir=a;g.shots.push({x:p.x+Math.cos(a)*17,y:p.y+Math.sin(a)*17,vx:Math.cos(a)*620,vy:Math.sin(a)*620,life:.7,pierce:evolved(g,"rifle")?new Set():null});g.fire=(evolved(g,"rifle")?.4:.5)*g.cooldownMult;sfx('rifle')}}
if(!g.nav||g.t>=g.nav.until)g.nav=navField(p);
for(const e of g.enemies){if(e.hp<=0)continue;e.hit=Math.max(0,e.hit-dt);if(e.elder){elderStep(e,g,dt);continue}if(e.special)specialEnemy(e,g,dt);else chase(e,p,dt);for(const other of g.enemies){if(e.state==='windup'||e.state==='charge'||other===e||other.hp<=0)continue;let d=dist(other,e),min=(other.r+e.r)*.75;if(d>0&&d<min)move(e,(e.x-other.x)/d*(min-d)*.15,(e.y-other.y)/d*(min-d)*.15,e.r)}}
fireExtras(g,dt);if(g.pulse>0){g.pulseCd=Math.max(0,g.pulseCd-dt);if(g.pulseCd<=0&&g.enemies.some(e=>e.hp>0&&dist(p,e)<=115)){g.pulseCd=3*g.cooldownMult;g.rings.push({x:p.x,y:p.y,life:.45});for(const e of g.enemies)if(dist(p,e)<=115)damageEnemy(e,24+(g.pulse-1)*8);sfx('pulse')}}
if(g.coil>0){g.coilCd=Math.max(0,g.coilCd-dt);if(g.coilCd<=0){const targets=g.enemies.filter(e=>e.hp>0&&dist(p,e)<=220&&clearPath(p,e,2)).sort((a,b)=>dist(p,a)-dist(p,b)).slice(0,3);if(targets.length){g.coilCd=2*g.cooldownMult;let from=p;for(const e of targets){g.arcs.push({x:from.x,y:from.y,tx:e.x,ty:e.y,life:.22});damageEnemy(e,18+(g.coil-1)*6);from=e}sfx('coil')}}}
for(const b of g.shots){b.life-=dt;if(b.life<=0)continue;let dx=b.vx*dt,dy=b.vy*dt,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/7));for(let i=0;i<n&&b.life>0;i++){b.x+=dx/n;b.y+=dy/n;if(blocked(b.x,b.y,2)){b.life=0;sfx('wall');burst(b.x,b.y,'#83ced4',4);break}for(const e of g.enemies){if(e.hp>0&&!b.pierce?.has(e)&&dist(b,e)<e.r+3){damageEnemy(e,b.power??(20+(g.rifle-1)*5));if(b.pierce)b.pierce.add(e);else{b.life=0;break}}}}}g.enemies=g.enemies.filter(e=>e.hp>0);g.shots=g.shots.filter(b=>b.life>0);
for(const b of g.hostileShots){b.life-=dt;if(b.life<=0)continue;const dx=b.vx*dt,dy=b.vy*dt,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/6));for(let i=0;i<n&&b.life>0;i++){b.x+=dx/n;b.y+=dy/n;if(blocked(b.x,b.y,5)){b.life=0;burst(b.x,b.y,'#ecae72',4);break}if(dist(b,p)<R+5){b.life=0;if(!g.dashActive)hurt(b.damage);break}}}g.hostileShots=g.hostileShots.filter(b=>b.life>0);
if(p.hit<=0&&!g.dashActive){let e=g.enemies.find(e=>!e.special&&dist(p,e)<R+e.r);if(e)hurt(e.damage)}if(p.hp<=0){updateHud();finish(false);return}
for(const tr of g.trails)tr.life-=dt;g.trails=g.trails.filter(tr=>tr.life>0);
for(const o of g.pickups){let d=dist(p,o);if(d<60&&d>20&&clearPath(o,p,2)){const m=Math.min(d-18,140*dt);o.x+=(p.x-o.x)/d*m;o.y+=(p.y-o.y)/d*m}if(dist(p,o)<=25){if(o.lucid)setSanity(g,g.sanity+4);g.xp+=o.value;o.value=0;sfx('xp')}}g.pickups=g.pickups.filter(o=>o.value>0);
for(const r of g.rings)r.life-=dt;g.rings=g.rings.filter(r=>r.life>0);for(const a of g.arcs)a.life-=dt;g.arcs=g.arcs.filter(a=>a.life>0);
for(const a of g.particles){a.life-=dt;a.x+=a.vx*dt;a.y+=a.vy*dt}g.particles=g.particles.filter(a=>a.life>0);g.shake=Math.max(0,g.shake-dt);g.flash=Math.max(0,g.flash-dt);updateHud();if(g.t>=300){finish(g.boss.hp===0);return}if(g.xp>=g.xpNeed)levelUp()}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function sprite(o,player=false){if(inkArt.atlas){inkActor(o,player);return}ctx.save();ctx.translate(Math.round(o.x),Math.round(o.y));rect(-16,8,32,8,'#06080bb8');ctx.rotate(o.dir||0);if(player){rect(-13,-10,24,20,o.hit>0?'#bddce1':'#526b76');rect(-10,-8,16,16,'#8ba2aa');rect(-12,-13,8,7,'#344650');rect(-12,6,8,7,'#344650');rect(0,-7,12,14,'#c2d1d1');rect(7,-5,5,10,'#65d4da');rect(-2,10,22,6,'#1b2e37');rect(14,10,7,4,'#bdc5bd');rect(-10,-8,4,16,'#b0ad80');
 if(game?.accepted){
  rect(-10,-9,20,18,'#8a367d');rect(1,-6,10,12,'#ffafd9');rect(5,-5,3,10,'#1e102c');
  for(let side of [-1,1])for(let j=0;j<7;j++)rect(-9-j*4,side*(9+Math.sin(game.t*5+j*.6)*7)-2,5,5,j%2?'#c06da3':'#f497d7')
 }
 }else if(o.special==='charger'){rect(-18,-13,30,26,'#8b5542');rect(-11,-10,20,20,'#b47a53');rect(6,-13,13,8,'#ce9769');rect(6,5,13,8,'#ce9769');rect(7,-4,10,8,'#edb77d');rect(-11,-5,4,10,'#f68d64')}else if(o.special==='spitter'){rect(-13,-10,26,20,'#6c7853');rect(-9,-13,16,26,'#9a9252');rect(5,-8,14,16,'#acbd74');rect(12,-5,6,10,'#f4e28b');rect(-8,-4,6,8,'#d2e99b')}else if(o.fast){rect(-12,-8,23,16,o.hit?'#dbd6bf':'#7b695f');for(let k=-8;k<=8;k+=8){rect(k,-15,5,9,'#8d7064');rect(k,7,5,9,'#8d7064')}rect(3,-6,11,12,'#a58e79');rect(10,-4,3,3,'#f5b56d');rect(10,2,3,3,'#f5b56d')}else{rect(-12,-11,23,22,o.hit?'#d1e6c7':'#496957');rect(-9,-8,16,16,'#738773');rect(-8,-14,8,7,'#655d56');rect(-8,7,8,7,'#655d56');rect(2,-8,12,16,'#a6b49a');rect(10,-5,3,3,'#e2dd8b');rect(10,2,3,3,'#e2dd8b');rect(-3,-7,4,15,'#526052');rect(-2,10,16,5,'#826e61');}ctx.restore();if(!player&&o.hp<o.max){rect(o.x-14,o.y-23,28,3,'#422d30');rect(o.x-14,o.y-23,28*o.hp/o.max,3,'#a6c399')}}
function draw(){ctx.setTransform(canvas.width/vw,0,0,canvas.height/vh,0,0);ctx.clearRect(0,0,vw,vh);if(!game){inkTitle(performance.now()/1000);return}let p=game?.p||{x:1080,y:530},worldw=vw/scale,worldh=vh/scale;cx=worldw>=W?(W-worldw)/2:clamp(p.x-worldw/2,0,W-worldw);const bottom=($('xpHud').offsetHeight||70)/scale;cy=worldh>=H+bottom?(H+bottom-worldh)/2:clamp(p.y-worldh/2,0,H+bottom-worldh);ctx.save();ctx.scale(scale,scale);let shake=game?.shake&&settings.shake?game.shake*12:0;ctx.translate(-Math.round(cx)+Math.random()*shake,-Math.round(cy)+Math.random()*shake);if(inkArt.deck)inkArena();else{
 ctx.beginPath();for(const [x,y] of deckOutline)ctx.lineTo(x,y);ctx.closePath();ctx.fillStyle='#263734';ctx.fill()
}
if(game){
drawMind(game);for(const q of game.visions){
 ctx.save();ctx.translate(q.x,q.y);ctx.strokeStyle='#f6d6a6';ctx.fillStyle='#0a2824a3';ctx.lineWidth=3;
 ctx.beginPath();ctx.arc(0,0,q.r,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.beginPath();ctx.arc(0,0,q.r*q.left,0,Math.PI*2);ctx.stroke();ctx.restore()
}
if(game.anomaly){const a=game.anomaly,rift=a.type==='rift',col=rift?'#a5eadd':'#ffc36a',pulse=.5+.5*Math.sin(game.t*3);ctx.beginPath();ctx.arc(a.x,a.y,a.r,0,Math.PI*2);ctx.fillStyle=rift?'#12605575':'#dc932342';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=2+pulse*2;ctx.setLineDash([9,7]);ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle=rift?'#96fdebcc':'#fbf4ffbb';ctx.lineWidth=1;for(let j=1;j<=3;j++){ctx.beginPath();ctx.arc(a.x,a.y,a.r*j/4,game.t+j,game.t+j+Math.PI*1.4);ctx.stroke()}ctx.fillStyle=col;ctx.font='12px monospace';ctx.textAlign='center';if(a.arm>game.t){ctx.strokeStyle='#fff0c9';ctx.lineWidth=4;ctx.beginPath();ctx.arc(a.x,a.y,a.r*(a.arm-game.t)/1.15,0,Math.PI*2);ctx.stroke()}
ctx.fillText(a.arm>game.t?'УХОДИ!':rift?'РАЗЛОМ':'ГРАВИТАЦИЯ',a.x,a.y-7);ctx.textAlign='start'}for(const o of game.pickups){if(o.lucid){ctx.strokeStyle='#efffff';ctx.lineWidth=2;ctx.strokeRect(o.x-8,o.y-8,16,16)}rect(o.x-5,o.y-5,10,10,'#0f231c');rect(o.x-3,o.y-4,6,8,'#acdcca');rect(o.x-1,o.y-3,2,5,'#ffffff')}for(const r of game.rings){ctx.strokeStyle='rgba(139,218,193,'+r.life/.45+')';ctx.lineWidth=5;ctx.beginPath();ctx.arc(r.x,r.y,115*(1-r.life/.45),0,Math.PI*2);ctx.stroke()}for(const a of game.arcs){ctx.strokeStyle='#86eaff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo((a.x+a.tx)/2+8,(a.y+a.ty)/2-12);ctx.lineTo(a.tx,a.ty);ctx.stroke()}for(const tr of game.trails){ctx.globalAlpha=tr.life/.18*.6;rect(tr.x-12,tr.y-8,24,16,'#88eaff');ctx.globalAlpha=1}for(const e of game.enemies){if(e.elder){drawElder(e,game.t);continue}if(e.state==='windup'){const a=e.attackDir,length=e.special==='charger'?252:320;ctx.strokeStyle=e.special==='charger'?'#ff6226':'#ffb354';ctx.lineWidth=e.special==='charger'?18:5;ctx.globalAlpha=.35;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(a)*length,e.y+Math.sin(a)*length);ctx.stroke();ctx.globalAlpha=1;ctx.strokeStyle='#ffffff';ctx.lineWidth=2;ctx.setLineDash([7,7]);ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(a)*length,e.y+Math.sin(a)*length);ctx.stroke();ctx.setLineDash([]);rect(e.x-4,e.y-30,8,12,'#ffb75a')}sprite(e)}for(const b of game.hostileShots){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(.785);rect(-8,-8,16,16,'#331509');rect(-6,-6,12,12,'#ff984d');rect(-3,-3,6,6,'#fff');ctx.restore()}drawExtras(game);for(const b of game.shots){ctx.strokeStyle=b.pierce?"#beffdd":b.pellet?"#ffcf89":"#fff1cb";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-b.vx*.018,b.y-b.vy*.018);ctx.stroke();rect(b.x-2,b.y-2,4,4,'#ffffff')}for(const a of game.particles){ctx.globalAlpha=Math.min(1,a.life*3);rect(a.x,a.y,3,3,a.color)}ctx.globalAlpha=1;sprite(p,true)}else{sprite({x:640,y:450,dir:0},true);sprite({x:755,y:410,dir:2,fast:false,hp:40,max:40});sprite({x:530,y:535,dir:-1,fast:true,hp:20,max:20})}ctx.restore();let gr=ctx.createRadialGradient(vw*.5,vh*.5,Math.min(vw,vh)*.22,vw*.5,vh*.5,Math.max(vw,vh)*.75);gr.addColorStop(0,'#0000');gr.addColorStop(1,'#03060c76');ctx.fillStyle=gr;ctx.fillRect(0,0,vw,vh);if(game)drawWhispers(game);if(game&&sanityPct(game)<=30){let v=ctx.createRadialGradient(vw*.5,vh*.5,Math.min(vw,vh)*.25,vw*.5,vh*.5,Math.max(vw,vh)*.66);v.addColorStop(0,'#0000');v.addColorStop(1,'#021815bf');ctx.fillStyle=v;ctx.fillRect(0,0,vw,vh)}if(game?.flash>0&&mode==='playing'){ctx.fillStyle='rgba(185,65,35,'+game.flash*1.35+')';ctx.fillRect(0,0,vw,vh)}}
function frame(now){let dt=Math.min(.045,Math.max(0,(now-last)/1000));last=now;if(mode==='playing'&&game)step(dt);draw();gameAudio.tick(mode,!!game?.moving);requestAnimationFrame(frame)}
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
if(!birthday())menu();requestAnimationFrame(frame);
