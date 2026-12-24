'use strict';

const fieldGuide={
 enemies:[
  {id:'grunt',name:'Заражённый',sprite:'run10',detail:'Преследует в ближнем бою. Опасен в группе, когда перекрывает путь к выходу.',advice:'Двигайтесь по дуге и не давайте группе окружить вас.'},
  {id:'fast',name:'Бегун',sprite:'run12',detail:'Мелкий заражённый с быстрым сближением. Часто догоняет раньше основной группы.',advice:'Оставляйте место для рывка и используйте отталкивание.'},
  {id:'charger',name:'Таранщик',sprite:'run20',detail:'Пригибается, отмечает линию атаки и бросается по ней.',advice:'Сместитесь поперёк намеченной линии до начала рывка.'},
  {id:'spitter',name:'Плюющийся',sprite:'spit0',detail:'Держит дистанцию и выпускает кислоту. Позже стреляет веером из трёх сгустков.',advice:'Уходите с линии выстрела или используйте преграду.'},
  {id:'leech',name:'Паразит',sprite:'beast00',detail:'Заряжает бирюзовый круг. Удар вблизи отнимает здоровье и рассудок.',advice:'Выйдите из круга или пересеките его рывком.'},
  {id:'shellback',name:'Панцирник',sprite:'beast10',detail:'Лобовая броня гасит тяжёлые удары. После тарана ненадолго открывает спину.',advice:'Пропустите таран и атакуйте сбоку или со спины.'},
  {id:'whisperer',name:'Шепчущий',sprite:'beast20',detail:'Ставит настоящую фиолетовую метку среди тусклых копий. Попадание бьёт по здоровью и рассудку.',advice:'Следите за сплошным кругом и выходите из него.'},
  {id:'carrier',name:'Носитель',sprite:'beast30',detail:'Идёт короткими рывками. После гибели рядом могут вылупиться мелкие паразиты.',advice:'Не стойте на месте гибели, если рядом много врагов.'},
  {id:'brood',name:'Выводок',sprite:'beast01',detail:'Мелкие и быстрые паразиты, которых выпускает Носитель.',advice:'Группируйте их для удара по площади или отбрасывания.'},
  {id:'jammer',name:'Глушитель',sprite:'jammer',frame:4,detail:'Фиолетовое кольцо предупреждает об импульсе. Попадание наносит урон и замедляет на 35%.',advice:'Выйдите из кольца, укройтесь за стеной или сорвите заряд оглушением.'},
  {id:'warden',name:'Страж',sprite:'mini00',detail:'Мини-босс с ударом по кругу и лучом. После победы открывает Медблок и Грузовой отсек.',advice:'Запомните границы круга и луча. После атаки используйте окно уязвимости.'},
  {id:'choir',name:'Хор',sprite:'mini10',detail:'Мини-босс с метками под игроком и веером снарядов. После победы открывает Реактор.',advice:'Меняйте направление перед срабатыванием меток и проходите между снарядами.'},
  {id:'elder',name:'Иш-Ваал',sprite:'run32',detail:'Финальный босс обычного забега. Сменяет три фазы и открывает уязвимое ядро после атак.',advice:'Сохраняйте рывок для сложных связок и используйте паузы между атаками.'},
  {id:'phantom',name:'Фантом',diagram:'phantom',detail:'Появляется при рассудке 50 и ниже, проходит сквозь переборки и наносит урон при контакте.',advice:'Уклонитесь или развейте его рывком.'},
  {id:'hunter',name:'Охотник',diagram:'hunter',detail:'Появляется при нулевом рассудке и преследует сквозь стены.',advice:'Восстановите хотя бы немного рассудка, чтобы он исчез.'},
 ],
 events:[
  {id:'distress',detail:'Потратьте 12 рассудка и уничтожьте 5, 7 или 8 врагов за 20 секунд. Цель зависит от времени забега.',advice:'За выполнение получите 35 XP и до 10 HP.'},
  {id:'altar',detail:'Отдайте 25 рассудка за +10% к базовому урону до конца забега.',advice:'Сверьте остаток рассудка перед активацией: цена может сменить активный билд.'},
  {id:'cache',detail:'Заплатите 12 HP за случайную награду: до 20 HP, до 20 рассудка или 30 XP.',advice:'Контейнер доступен при запасе здоровья выше 12 HP.'},
  {id:'reactor',detail:'Отдайте 12 рассудка. На 15 секунд интервал атак сокращается на 15%, а фоновая потеря рассудка растёт на 50%.',advice:'Активируйте, когда короткое окно частых атак поможет против группы или босса.'},
 ],
 hazards:[
  {id:'rift',name:'Разлом',diagram:'rift',detail:'Бирюзовая трещина выжигает рассудок и периодически ранит внутри круга.',advice:'Уходите из круга, пока трещина заряжается.'},
  {id:'gravity',name:'Притяжение',diagram:'gravity',detail:'Янтарный вихрь тянет к центру. Внутри зоны замедляет и наносит урон.',advice:'Двигайтесь наружу, при необходимости рывком.'},
  {id:'voidMark',name:'Метка Бездны',diagram:'voidMark',detail:'При рассудке 30 и ниже под героем могут появляться светящиеся трещины с отложенным ударом.',advice:'Покиньте отмеченное место до вспышки.'},
  {id:'cryo',name:'Утечка хладагента',diagram:'cryo',detail:'Аварийная зона Медблока. После предупреждения замедляет и ранит внутри круга.',advice:'Обходите зону, пока она не рассеется.'},
  {id:'steam',name:'Выброс пара',diagram:'steam',detail:'Опасная область в Грузовом отсеке. Урон начинается после предупреждения.',advice:'Смените маршрут, когда видите заряжающийся круг.'},
  {id:'arc',name:'Перегрузка',diagram:'arc',detail:'Электрический выброс в Реакторе. Выбор режима питания отключает новые перегрузки в отсеке.',advice:'Не стойте в кольце во время разряда.'},
 ],
};

const guideSections={
 enemies:'Враги',
 events:'События',
 hazards:'Аномалии и угрозы',
};

function openFieldGuide(section='enemies',focusSection=false){
 mode='fieldGuide';
 clearInput();
 visibleGame(false);
 html('<h2>Бестиарий</h2>');
 const nav=document.createElement('nav');
 nav.className='guideNav';
 nav.setAttribute('aria-label','Разделы бестиария');
 nav.append(btn('Назад',menu));
 for(const [id,label] of Object.entries(guideSections)){
  const button=btn(label,()=>openFieldGuide(id,true),id===section);
  button.setAttribute('aria-pressed',String(id===section));
  nav.append(button);
 }
 panel.append(nav);
 if(section==='events'){
  const note=document.createElement('p');
  note.className='statNote';
  note.textContent='Встаньте в круг на 1,5 секунды. Событие действует ограниченное время, бой продолжается.';
  panel.append(note);
 }
 const grid=document.createElement('div');
 grid.className='guideGrid';
 for(const entry of fieldGuide[section])grid.append(fieldGuideCard(entry,section));
 panel.append(grid);
 overlay.scrollTop=0;
 if(focusSection)nav.querySelector('[aria-pressed="true"]')?.focus();
}

function fieldGuideCard(entry,section){
 const name=entry.name??encounterDefs[entry.id].name;
 const card=document.createElement('article');
 card.className='guideCard';
 const art=document.createElement('canvas');
 art.className='guidePortrait';
 art.width=192;
 art.height=144;
 art.setAttribute('role','img');
 art.setAttribute('aria-label',name);
 if(entry.sprite){
  art.dataset.sprite=entry.sprite;
  art.dataset.frame=entry.frame??'';
  paintGuideSprite(art);
 }else{
  const pen=art.getContext('2d');
  if(pen){
   pen.translate(96,72);
   if(section==='events')drawEncounterProp(pen,entry.id,.65);
   else paintGuideHazard(pen,entry.diagram);
  }
 }
 const title=document.createElement('h3');
 title.textContent=name;
 const detail=document.createElement('p');
 detail.textContent=entry.detail;
 const advice=document.createElement('p');
 advice.className='guideAdvice';
 advice.textContent=entry.advice;
 card.append(art,title,detail,advice);
 return card;
}

function refreshGuideSprites(){
 if(mode==='fieldGuide'){
  for(const portrait of panel.querySelectorAll('[data-sprite]'))paintGuideSprite(portrait);
 }
}

function paintGuideSprite(portrait){
 const textures=runtime?.textures;
 const key=portrait.dataset.sprite;
 if(!textures?.exists(key))return;
 const frame=textures.getFrame(key,portrait.dataset.frame===''?undefined:Number(portrait.dataset.frame));
 const pen=portrait.getContext('2d');
 if(!frame||!pen)return;
 const {image}=frame.source;
 const ratio=Math.min(128/frame.cutWidth,128/frame.cutHeight);
 const w=Math.round(frame.cutWidth*ratio),h=Math.round(frame.cutHeight*ratio);
 pen.clearRect(0,0,portrait.width,portrait.height);
 pen.imageSmoothingEnabled=false;
 pen.drawImage(image,frame.cutX,frame.cutY,frame.cutWidth,frame.cutHeight,(portrait.width-w)/2,(portrait.height-h)/2,w,h);
}

const guideHazardArt={
 phantom:{color:'#a5c7ba',glyph:'ghost'},
 hunter:{color:'#e799b2',glyph:'ghost'},
 rift:{color:'#75deb1',glyph:'crack'},
 gravity:{color:'#eab36b',glyph:'vortex'},
 voidMark:{color:'#bd88e5',glyph:'crack'},
 cryo:{color:'#94ddf7',glyph:'vapor'},
 steam:{color:'#e2b89b',glyph:'vapor'},
 arc:{color:'#eed18c',glyph:'crack'},
};

function paintGuideHazard(pen,id){
 const {color,glyph}=guideHazardArt[id];
 pen.strokeStyle=color;
 pen.fillStyle=color;
 pen.lineWidth=2;
 if(glyph==='ghost'){
  pen.globalAlpha=.25;
  pen.fillRect(-20,-40,40,69);
  pen.fillRect(-26,-25,52,43);
  pen.globalAlpha=1;
  pen.fillRect(-12,-22,7,4);
  pen.fillRect(6,-22,7,4);
  for(let i=0;i<7;i++)pen.fillRect(i*7-24,20+(i%3)*5,4,13);
  return;
 }
 pen.globalAlpha=.7;
 pen.beginPath();
 pen.ellipse(0,9,62,44,0,0,Math.PI*2);
 pen.stroke();
 pen.globalAlpha=1;
 if(glyph==='crack'){
  pen.beginPath();
  pen.moveTo(-46,30);
  pen.lineTo(-19,10);
  pen.lineTo(-26,-5);
  pen.lineTo(9,0);
  pen.lineTo(22,-26);
  pen.lineTo(48,-32);
  pen.moveTo(9,0);
  pen.lineTo(29,18);
  pen.lineTo(44,16);
  pen.stroke();
 }else if(glyph==='vortex'){
  for(let i=0;i<40;i++){
   const a=i*.42,r=5+i;
   pen.fillRect(Math.cos(a)*r,Math.sin(a)*r*.77+8,3,3);
  }
 }else{
  for(const column of [-23,0,23]){
   for(let row=0;row<6;row++){
    pen.globalAlpha=1-row*.13;
    pen.fillRect(column+(row%3-1)*5,18-row*9,12-row,7);
   }
  }
 }
}
