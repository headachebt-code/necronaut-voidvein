const ASSETS = __ASSETS__;
const RANKED_BUILD='0.17.0-beta.1';
const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const playerPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const namePattern=/^[\p{L}\p{M}\p{N} _-]{2,20}$/u;
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
function validate(v){
 if(!v||typeof v!=='object'||typeof v.playerId!=='string'||!playerPattern.test(v.playerId)||typeof v.nickname!=='string')return null;
 const nickname=v.nickname.trim().normalize('NFC');
 if(!namePattern.test(nickname)||!int(v.seconds,0,300)||!int(v.kills,0,1500)||!int(v.level,1,100)||typeof v.won!=='boolean'||(v.won&&v.seconds!==300))return null;
 return {playerId:v.playerId,nickname,seconds:v.seconds,kills:v.kills,level:v.level,won:v.won,score:v.kills*100+v.seconds+(v.won?1000:0)};
}
export default {
 async fetch(request,env){
   const url=new URL(request.url),path=url.pathname;
   if(path==='/api/leaderboard'){
      if(!env.DB)return json({error:'Таблица временно недоступна'},503);
      try{
        if(request.method==='GET'){
          const {results}=await env.DB.prepare('SELECT nickname,score,seconds,kills,level,won FROM leaderboard ORDER BY score DESC, kills DESC, seconds DESC, level DESC, updated_at ASC, player_id ASC LIMIT 50').all();
          return json({entries:results});
        }
        if(request.method==='POST'){
          if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return json({error:'Неверный формат'},415);
          const declared=Number(request.headers.get('content-length')||0);if(declared>2048)return json({error:'Запрос слишком большой'},413);
          let raw;try{raw=await request.text();if(raw.length>2048)return json({error:'Запрос слишком большой'},413)}catch{return json({error:'Неверный запрос'},400)}
          let payload;try{payload=JSON.parse(raw)}catch{return json({error:'Некорректные данные результата'},400)}
          const referer=request.headers.get('referer');
          let archive=false;
          if(referer){try{const from=new URL(referer);archive=from.origin===url.origin&&!['/','/index.html'].includes(from.pathname)}catch{}}
          if(archive||payload?.build!==RANKED_BUILD)return json({error:'Сборка не участвует в рейтинге',code:'BUILD_OUTDATED'},409);
          const v=validate(payload);if(!v)return json({error:'Некорректные данные результата'},400);
          const write=await env.DB.prepare('INSERT INTO leaderboard (player_id,nickname,score,seconds,kills,level,won) VALUES (?,?,?,?,?,?,?) ON CONFLICT(player_id) DO UPDATE SET nickname=excluded.nickname,score=excluded.score,seconds=excluded.seconds,kills=excluded.kills,level=excluded.level,won=excluded.won,updated_at=CURRENT_TIMESTAMP WHERE excluded.score>leaderboard.score').bind(v.playerId,v.nickname,v.score,v.seconds,v.kills,v.level,v.won?1:0).run();
          const best=await env.DB.prepare('SELECT nickname,score,seconds,kills,level,won FROM leaderboard WHERE player_id=?').bind(v.playerId).first();
          // D1 returns meta.changes; the local SQLite adapter returns changes.
          const recordUpdated=(write.meta?.changes??write.changes)>0;
          return json({score:v.score,best,recordUpdated});
        }
        return json({error:'Метод не поддерживается'},405);
      }catch(e){return json({error:'Не удалось обратиться к таблице'},503)}
   }
   if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});
   let key=path.endsWith('/')?path+'index.html':path;
   if(!ASSETS[key]&&ASSETS[key+'/index.html'])return Response.redirect(new URL(path+'/',url),302);
   const a=ASSETS[key];if(!a)return new Response('Not found',{status:404});
   return new Response(request.method==='HEAD'?null:a.base64?Uint8Array.from(atob(a.base64),c=>c.charCodeAt(0)):a.body,{headers:{'content-type':a.type,'cache-control':(key.endsWith('.html')||key==='/sw.js'||key.endsWith('.webmanifest'))?'no-cache':'public, max-age=60','x-content-type-options':'nosniff'}});
 }
};
