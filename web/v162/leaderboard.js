'use strict';
const ranking={
  nick:'',playerId:'',result:null,
  init(){try{this.nick=localStorage.getItem('vv-nickname')||'';this.playerId=localStorage.getItem('vv-player')||''}catch{}if(!this.playerId){this.playerId=crypto.randomUUID();try{localStorage.setItem('vv-player',this.playerId)}catch{}}},
  valid(s){return /^[\p{L}\p{M}\p{N} _-]{2,20}$/u.test(s.trim().normalize('NFC'))},
  save(s){if(!this.valid(s))return false;this.nick=s.trim().normalize('NFC');try{localStorage.setItem('vv-nickname',this.nick)}catch{}return true},
  score(seconds,kills,won){return kills*100+seconds+(won?1000:0)},
  async get(){const res=await fetch('/api/leaderboard',{cache:'no-store'});if(!res.ok)throw Error('Рейтинг недоступен');return(await res.json()).entries},
  async submit(){throw Error('Архивная сборка не участвует в рейтинге')}
};ranking.init();
