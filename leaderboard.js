'use strict';
const ranking={
  nick:'',playerId:'',result:null,
  init(){try{this.nick=localStorage.getItem('vv-nickname')||'';this.playerId=localStorage.getItem('vv-player')||''}catch{}if(!this.playerId){this.playerId=crypto.randomUUID();try{localStorage.setItem('vv-player',this.playerId)}catch{}}},
  valid(s){return /^[\p{L}\p{M}\p{N} _-]{2,20}$/u.test(s.trim().normalize('NFC'))},
  save(s){if(!this.valid(s))return false;this.nick=s.trim().normalize('NFC');try{localStorage.setItem('vv-nickname',this.nick)}catch{}return true},
  score(seconds,kills,won){return kills*100+seconds+(won?1000:0)},
  async get(){const rows=JSON.parse(localStorage.getItem('vv-pages-best-019')||'[]');return rows.sort((a,b)=>b.score-a.score).slice(0,100)},
  async submit(r){const rows=JSON.parse(localStorage.getItem('vv-pages-best-019')||'[]');const score=this.score(r.seconds,r.kills,r.won);const index=rows.findIndex(e=>e.playerId===r.playerId);const old=rows[index];const recordUpdated=!old||score>old.score;const best=recordUpdated?{...r,score}:old;if(recordUpdated){if(index<0)rows.push(best);else rows[index]=best;localStorage.setItem('vv-pages-best-019',JSON.stringify(rows))}return {score,best,recordUpdated}}
};ranking.init();
