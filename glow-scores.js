/* Glowroom shared scoreboard. One small script used by every game.
   Needs glow-config.js loaded first. With no config it falls back to this-device-only scores.
   API (all optional-chain safe: window.GlowScores && GlowScores.submit(...)):
     GlowScores.submit({game, score, mode, label})  -> shows "enter initials" + top 10, resolves when closed
     GlowScores.board({game, mode, label})          -> shows top 10 only, resolves when closed
     GlowScores.top(game, mode, n)                  -> Promise of [{initials, score}]; a mode ending in * (like "obsidian-*") matches every mode with that start
     GlowScores.modes(game)                         -> Promise of the modes that have scores, most-played first
     GlowScores.champions()                         -> Promise of {game:{initials,score}}, best score per game in any mode
     GlowScores.daily(game)                         -> {day, mode, seed, rng(salt)}: today's challenge. Everyone gets the same seed until midnight
                                                       Ontario time; submit with that mode and it lands on today's own board
     GlowScores.mine(game)                          -> the best score this device has finished a run with (0 if none)
   game must be a folder id: clover-glen, little-lumberjack, solar-drift, bramble, dragon-eater,
   epoch-warfront, moonlight-pop, star-eater, terms-and-collisions, neon-nova-84, puppy-adventure. mode is optional text like "hard" (max 24 chars). */
(function(){
 'use strict';
 // every game loads this file, so this stops a long press from highlighting text anywhere in the arcade (typing boxes still work)
 var ns=document.createElement('style');ns.textContent='*{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}input,textarea{-webkit-user-select:text;user-select:text}';document.head.appendChild(ns);
 var BAD={ASS:1,SEX:1,FUK:1,FCK:1,FUC:1,CUM:1,TIT:1,DIK:1,DCK:1,FAG:1,NIG:1,KKK:1,WTF:1};
 function cfg(){var c=window.GLOW_SCORES||{};return c.url&&c.key?{url:String(c.url).replace(/\/+$/,''),key:c.key}:null}
 function lsGet(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
 function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
 function localKey(g,m){return 'glow-scores-'+g+'-'+(m||'')}
 function localTop(g,m,n){return (lsGet(localKey(g,m),[])).slice(0,n||10)}
 function localAdd(g,m,ini,sc){var a=lsGet(localKey(g,m),[]);a.push({initials:ini,score:sc});a.sort(function(x,y){return y.score-x.score});lsSet(localKey(g,m),a.slice(0,10))}
 function timeout(ms){var c=new AbortController();setTimeout(function(){c.abort()},ms);return c.signal}
 function headers(c,extra){var h={apikey:c.key,Authorization:'Bearer '+c.key};for(var k in extra)h[k]=extra[k];return h}
 // ---- daily challenge: one seed a day for everyone, on Ontario time ----
 function today(){try{return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}catch(e){return new Date(Date.now()-5*36e5).toISOString().slice(0,10)}}
 function hash(t){var h=2166136261;for(var i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
 function rng(seed){var a=seed>>>0;return function(){a=(a+0x6D2B79F5)|0;var t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
 function daily(game){var d=today(),seed=hash(game+'|'+d);return{day:d,mode:'daily-'+d,seed:seed,rng:function(salt){return rng(hash(seed+'|'+(salt==null?'':salt)))}}}
 function mine(game){return Number(lsGet('glow-mine-'+game,0))||0}
 function remember(game,mode,score){if(score>mine(game))lsSet('glow-mine-'+game,score);if(mode.indexOf('daily-')===0)lsSet('glow-daily-'+game,mode.slice(6))}
 function dedupe(rows,n){var seen={},out=[];for(var i=0;i<rows.length&&out.length<n;i++){var r=rows[i];if(seen[r.initials])continue;seen[r.initials]=1;out.push({initials:r.initials,score:Number(r.score)})}return out}
 function top(game,mode,n){
  n=n||10;var c=cfg();
  var wild=mode&&mode.slice(-1)==='*';
  if(!c)return Promise.resolve({rows:wild?[]:localTop(game,mode,n),online:false});
  var q=c.url+'/rest/v1/scores?select=initials,score&game=eq.'+encodeURIComponent(game)+'&mode='+(wild?'like.':'eq.')+encodeURIComponent(mode||'')+'&order=score.desc&limit=60';
  return fetch(q,{headers:headers(c),signal:timeout(6000)}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(rows){return{rows:dedupe(rows,n),online:true}}).catch(function(){return{rows:wild?[]:localTop(game,mode,n),online:false}});
 }
 function post(game,mode,ini,score){
  var c=cfg();if(!c)return Promise.resolve(false);
  return fetch(c.url+'/rest/v1/scores',{method:'POST',headers:headers(c,{'Content-Type':'application/json',Prefer:'return=minimal'}),body:JSON.stringify({game:game,mode:mode||'',initials:ini,score:Math.round(score)}),signal:timeout(6000)}).then(function(r){return r.ok}).catch(function(){return false});
 }
 function modes(game){
  var c=cfg();
  function fromLocal(){var out=[],pre='glow-scores-'+game+'-';try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k.indexOf(pre)===0&&k.indexOf(pre+'daily-')!==0&&lsGet(k,[]).length)out.push(k.slice(pre.length))}}catch(e){}return out}
  if(!c)return Promise.resolve(fromLocal());
  return fetch(c.url+'/rest/v1/scores?select=mode&game=eq.'+encodeURIComponent(game)+'&limit=1000',{headers:headers(c),signal:timeout(6000)}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(rows){var n={},o=[];rows.forEach(function(r){n[r.mode]=(n[r.mode]||0)+1});for(var m in n)if(m.indexOf('daily-')!==0)o.push(m);o.sort(function(a,b){return n[b]-n[a]});return o}).catch(function(){return fromLocal()});
 }
 function champions(){
  var c=cfg();if(!c)return Promise.resolve({});
  return fetch(c.url+'/rest/v1/champions?select=game,initials,score',{headers:headers(c),signal:timeout(6000)}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(rows){var o={};rows.forEach(function(r){o[r.game]={initials:r.initials,score:Number(r.score)}});return o}).catch(function(){return{}});
 }
 var css='.gs-back{position:fixed;inset:0;z-index:99999;background:rgba(7,4,13,.94);display:grid;place-items:center;padding:16px;font-family:system-ui,-apple-system,sans-serif;color:#fff;-webkit-user-select:none;user-select:none}'+
 '.gs-card{box-sizing:border-box;width:min(380px,100%);max-height:100%;overflow:auto;background:#150d26;border:2px solid #ff7be5;border-radius:18px;box-shadow:0 0 40px #b13cff66;padding:18px 16px;text-align:center}'+
 '.gs-card h2{margin:0 0 4px;font-size:15px;letter-spacing:.14em;color:#ff7be5;text-transform:uppercase}'+
 '.gs-big{font-size:38px;font-weight:900;color:#ffe27a;margin:2px 0 10px}'+
 '.gs-in{width:150px;font:900 38px/1.2 ui-monospace,Menlo,monospace;letter-spacing:.3em;text-align:center;text-transform:uppercase;color:#fff;background:#07040d;border:2px solid #6fd8ff;border-radius:12px;padding:6px 0 6px .3em}'+
 '.gs-msg{min-height:20px;margin:8px 0;font-size:13px;color:#ffd6f7}'+
 '.gs-btn{min-height:50px;padding:0 22px;margin:4px;font:800 17px system-ui,sans-serif;border:0;border-radius:14px;cursor:pointer;color:#12091c;background:#ffcf88;box-shadow:0 4px 0 #0007}'+
 '.gs-btn.alt{background:#2e2252;color:#fff}'+
 '.gs-list{list-style:none;margin:10px 0 6px;padding:0;text-align:left}'+
 '.gs-list li{display:flex;justify-content:space-between;padding:6px 10px;border-radius:8px;font:700 17px ui-monospace,Menlo,monospace}'+
 '.gs-list li:nth-child(odd){background:#ffffff0d}.gs-list li.me{background:#ffe27a33;color:#ffe27a}'+
 '.gs-note{font-size:12px;opacity:.7;margin-top:6px}';
 function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
 function fmt(n){return Number(n).toLocaleString('en-US')}
 function openCard(){
  if(!document.getElementById('gs-style')){var s=el('style');s.id='gs-style';s.textContent=css;document.head.appendChild(s)}
  var back=el('div','gs-back'),card=el('div','gs-card');back.appendChild(card);document.body.appendChild(back);
  return{back:back,card:card,close:function(){back.remove()}};
 }
 function renderBoard(card,game,mode,label,myIni,myScore,done,close){
  var h=el('h2',null,(label||'High scores'));var list=el('ul','gs-list'),note=el('div','gs-note','Loading…'),btn=el('button','gs-btn','OK');btn.type='button';
  card.appendChild(h);card.appendChild(list);card.appendChild(note);card.appendChild(btn);
  btn.onclick=function(){close();done()};
  top(game,mode,10).then(function(res){
   note.textContent=res.online?'Everyone who plays the arcade':'Scores on this device only';
   var rows=res.rows;list.textContent='';
   if(!rows.length){list.appendChild(el('li',null,'No scores yet. Be first!'));return}
   var mark=false;
   rows.forEach(function(r,i){var li=el('li',(!mark&&myIni&&r.initials===myIni&&r.score===myScore)?'me':'');if(li.className==='me')mark=true;li.appendChild(el('span',null,(i+1)+'. '+r.initials));li.appendChild(el('span',null,fmt(r.score)));list.appendChild(li)});
  });
 }
 function board(o){return new Promise(function(done){var c=openCard();renderBoard(c.card,o.game,o.mode||'',o.label,null,null,done,c.close)})}
 function submit(o){
  return new Promise(function(done){
   var score=Math.max(0,Math.round(Number(o.score)||0)),mode=o.mode||'',game=o.game;
   if(score>0)remember(game,mode,score);
   var c=openCard(),card=c.card;
   card.appendChild(el('h2',null,o.label||'Your score'));card.appendChild(el('div','gs-big',fmt(score)));
   if(score<=0){card.textContent='';renderBoard(card,game,mode,o.label,null,null,done,c.close);return}
   card.appendChild(el('div',null,'Enter your 3 letters'));
   var inp=el('input','gs-in');inp.type='text';inp.maxLength=3;inp.autocomplete='off';inp.autocapitalize='characters';inp.spellcheck=false;inp.setAttribute('aria-label','Three letter initials');inp.value=(lsGet('glow-initials','')||'').slice(0,3);
   var msg=el('div','gs-msg'),save=el('button','gs-btn','Save score'),skip=el('button','gs-btn alt','Skip');save.type=skip.type='button';
   inp.oninput=function(){inp.value=inp.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,3)};
   card.appendChild(inp);card.appendChild(msg);card.appendChild(save);card.appendChild(skip);
   skip.onclick=function(){c.close();done()};
   function go(){
    var ini=inp.value;
    if(!/^[A-Z]{3}$/.test(ini)){msg.textContent='Pick exactly 3 letters.';inp.focus();return}
    if(BAD[ini]){msg.textContent='Try different letters.';inp.focus();return}
    save.disabled=true;msg.textContent='Saving…';lsSet('glow-initials',ini);
    post(game,mode,ini,score).then(function(ok){
     if(!ok)localAdd(game,mode,ini,score);
     card.textContent='';card.appendChild(el('div','gs-note',ok?'Saved!':(cfg()?'Offline: saved on this device':'Saved on this device')));
     renderBoard(card,game,mode,o.label,ini,score,done,c.close);
    });
   }
   save.onclick=go;inp.onkeydown=function(e){if(e.key==='Enter')go()};
   setTimeout(function(){try{inp.focus();inp.select()}catch(e){}},50);
  });
 }
 window.GlowScores={daily:daily,mine:mine,submit:submit,board:board,modes:modes,champions:champions,top:function(g,m,n){return top(g,m,n).then(function(r){return r.rows})}};
})();
