import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
const db=new DatabaseSync(':memory:');
db.exec(await readFile('drizzle/0000_leaderboard.sql','utf8'));
let d1Shape=true;
const env={DB:{prepare(sql){const stmt=db.prepare(sql);const command=(params=[])=>({all:async()=>({results:stmt.all(...params)}),first:async()=>stmt.get(...params),run:async()=>{const result=stmt.run(...params);return d1Shape?{meta:{changes:result.changes}}:result},bind:(...p)=>command(p)});return command()}}};
const source=await readFile('dist/server/index.js','utf8');
const w=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;
const req=(path,body,extraHeaders={})=>w.fetch(new Request('https://example.test'+path,body?{method:'POST',headers:{'content-type':'application/json',...extraHeaders},body:JSON.stringify(body)}:{}),env);
assert.equal((await req('/')).status,200);assert.equal((await req('/v04/')).status,200);
assert.equal((await (await req('/api/leaderboard')).json()).entries.length,0);
db.prepare('INSERT INTO leaderboard (player_id,nickname,score,seconds,kills,level,won,updated_at) VALUES (?,?,?,?,?,?,?,?)').run('33333333-3333-3333-3333-333333333333','Legacy',1234,34,12,3,0,'2026-12-20T00:00:00Z');
assert.equal((await(await req('/api/leaderboard')).json()).entries[0].score,1234);
let a={build:'0.19.0-dev.1',playerId:'11111111-1111-1111-1111-111111111111',nickname:'Tester',seconds:80,kills:30,level:4,won:false};
const submit=async payload=>{const res=await req('/api/leaderboard',payload);assert.equal(res.status,200);return res.json()};
let saved=await submit(a);assert.equal(saved.score,3080);assert.equal(saved.best.score,3080);assert.equal(saved.recordUpdated,true);
saved=await submit({...a,kills:1});assert.equal(saved.score,180);assert.equal(saved.best.score,3080);assert.equal(saved.recordUpdated,false);
saved=await submit(a);assert.equal(saved.best.score,3080);assert.equal(saved.recordUpdated,false);
saved=await submit({...a,kills:31});assert.equal(saved.best.score,3180);assert.equal(saved.recordUpdated,true);
d1Shape=false; // Local Node SQLite adapter uses a different return shape.
saved=await submit({...a,kills:31});assert.equal(saved.recordUpdated,false);
console.log('EH-011: first, lower, equal and higher records; D1 and SQLite result shapes passed');
let b={...a,playerId:'22222222-2222-2222-2222-222222222222',nickname:'Друг',seconds:300,kills:50,level:8,won:true};
saved=await submit(b);assert.equal(saved.recordUpdated,true);assert.equal(saved.best.score,6300);
const entries=(await(await req('/api/leaderboard')).json()).entries;assert.equal(entries.length,3);assert.equal(entries[0].nickname,'Друг');assert.equal(entries[0].score,6300);assert.equal(entries[1].score,3180);assert.equal(entries[2].score,1234);
assert.equal((await req('/api/leaderboard',{...a,nickname:'<script>'})).status,400);
assert.equal((await req('/api/leaderboard',{...a,seconds:500})).status,400);
console.log('leaderboard smoke passed: persistent SQL best record, ranking, validation, archive');
assert.equal((await (await req('/api/leaderboard',{...a,seconds:300,kills:40})).json()).best.score,4300);
assert.equal((await req('/api/leaderboard',{...a,seconds:299,won:true})).status,400);
const before=(await(await req('/api/leaderboard')).json()).entries;
for(const bad of [{...a,build:undefined,kills:1000},{...a,build:'0.16.5',kills:1000},{...a,build:'0.16.6',kills:1000},{...a,build:'0.17.0-beta.1',kills:1000}]){
 assert.equal((await req('/api/leaderboard',bad)).status,409);
}
for(const page of ['/v041/','/v165/','/pixel/']){
 assert.equal((await req('/api/leaderboard',{...a,kills:1000},{referer:'https://example.test'+page})).status,409)
}
assert.deepEqual((await(await req('/api/leaderboard')).json()).entries,before);
assert.equal((await req('/api/leaderboard',a,{referer:'https://example.test/index.html'})).status,200);
for(const path of ['/v041/','/v164/','/v165/']){
 const page=await (await req(path)).text();assert.match(page,/archive=166/);
 const game=await (await req(path+'game.js')).text();
 assert.match(game,/Архивная сборка · результат не отправляется в рейтинг/);
 assert.doesNotMatch(game,/ranking\.submit\(/);
 const client=await(await req(path+'leaderboard.js')).text();assert.doesNotMatch(client,/method:'POST'/);
}
console.log('EH-009: outdated/missing build and archive referers rejected; historical scores unchanged; archive results read-only');
const manifestResponse=await req('/manifest.webmanifest');
assert.match(manifestResponse.headers.get('content-type'),/^application\/manifest\+json/);
const manifest=await manifestResponse.json();assert.equal(manifest.start_url,'/');assert.equal(manifest.name,'NECRONAUT: VOIDVEIN');
for(const icon of manifest.icons){
 const r=await req(icon.src);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/png');
 const bytes=Buffer.from(await r.arrayBuffer());assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(bytes.readUInt32BE(16),Number(icon.sizes.split('x')[0]));
}
const sw=await req('/sw.js');assert.equal(sw.status,200);assert.equal(sw.headers.get('cache-control'),'no-cache');
const swSource=await sw.text();const files=swSource.slice(swSource.indexOf('const FILES='),swSource.indexOf('const paths='));
for(const [,path] of files.matchAll(/'([^']+)'/g))assert.equal((await req(path)).status,200,path);
for(const path of ['/','/pixel/']){const html=await(await req(path)).text();assert.match(html,path==='/'?/app-shell\.js\?v=190d1compact/:/app-shell\.js\?v=166/);assert.match(html,/manifest\.webmanifest/)}
console.log('PWA assets: manifest MIME, icon dimensions, service worker cache policy and all shell resources passed');
