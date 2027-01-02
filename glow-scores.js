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
     GlowScores.streak()                            -> {n, best, today}: days in a row with a daily run finished on this device
     GlowScores.chase({game, mode, score})          -> while a run is on, says who you just passed on the real board and who is next. score is a
                                                       function giving the score right now; return null once the run is over and it stops
     GlowScores.tickets()                           -> claw machine tickets on this device; tickets(5) adds five, tickets(-5) spends five if there are enough
                                                       (false if not). Finishing a run earns some by itself
     GlowScores.photo({canvas, name, line, crop, bg}) -> shows a framed snapshot of the canvas with buttons to share or save it
   After a score is saved the card offers "Challenge a friend": a link like star-eater/play.html?beat=4200&by=GAR&m=daily-2026-12-22.
   Whoever opens it sees the score to beat, and the card tells them if they beat it.
   game must be a folder id: clover-glen, little-lumberjack, solar-drift, bramble, dragon-eater,
   epoch-warfront, moonlight-pop, star-eater, terms-and-collisions, neon-nova-84, puppy-adventure, goose-boss, draw-a-world. mode is optional text like "hard" (max 24 chars). */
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
 // ---- tickets for the claw machine in the hub ----
 function tickets(n){var t=lsGet('glow-tix',null);t=typeof t==='number'&&t>=0?Math.floor(t):10;if(!n)return t;if(t+n<0)return false;lsSet('glow-tix',Math.min(9999,t+n));return t+n}
 // 3 for finishing a run, 2 more for your best yet, 5 more for the first go at a daily run each day. Posting the same score twice pays once.
 function earn(game,mode,score){var k=game+'|'+mode+'|'+score;if(lsGet('glow-tix-last','')===k)return 0;lsSet('glow-tix-last',k);
  var n=3+(mine(game)&&score>mine(game)?2:0)+(mode.indexOf('daily-')===0&&lsGet('glow-daily-'+game,'')!==mode.slice(6)?5:0);tickets(n);return n}
 function remember(game,mode,score){if(score>mine(game))lsSet('glow-mine-'+game,score);if(mode.indexOf('daily-')===0){lsSet('glow-daily-'+game,mode.slice(6));streakAdd(mode.slice(6))}}
 // ---- days in a row with a daily run ----
 function dayBefore(d){return new Date(Date.parse(d+'T12:00:00Z')-864e5).toISOString().slice(0,10)}
 function streakAdd(d){var s=lsGet('glow-streak',null)||{};if(s.d===d||s.d>d)return;var n=s.d===dayBefore(d)?(s.n||0)+1:1;lsSet('glow-streak',{d:d,n:n,b:Math.max(n,s.b||0)})}
 function streak(){var s=lsGet('glow-streak',null)||{},t=today(),on=s.d===t;return{n:on||s.d===dayBefore(t)?s.n||0:0,best:s.b||0,today:on}}
 // ---- challenge a friend ----
 var BASE=(function(){try{return new URL('.',document.currentScript.src).href}catch(e){return ''}})();
 var rival=(function(){try{ // the game usually runs in a frame, so the link's details are on the page around it
  var q=new URLSearchParams((window.parent!==window?window.parent:window).location.search),n=q.get('beat')||'',by=(q.get('by')||'').toUpperCase(),m=q.get('m')||'';
  if(!/^\d{1,9}$/.test(n)||!+n||!/^[A-Z]{3}$/.test(by)||BAD[by]||!/^[a-z0-9 _-]{0,24}$/i.test(m))return null;return{score:+n,by:by,mode:m}}catch(e){return null}})();
 function modeWord(m){if(!m)return '';if(m.indexOf('daily-')===0)return m.slice(6)===today()?"today's run":'the '+m.slice(6)+' daily run';return m.replace(/-/g,' ')}
 if(rival)addEventListener('load',function(){setTimeout(function(){
  var t=el('div',null,rival.by+' scored '+fmt(rival.score)+(rival.mode?' ('+modeWord(rival.mode)+')':'')+'. Beat it!');
  t.setAttribute('role','status');t.style.cssText='position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:99998;width:max-content;max-width:88vw;box-sizing:border-box;padding:10px 18px;border-radius:16px;background:#150d26;border:2px solid #ffe27a;color:#ffe27a;font:800 15px/1.3 system-ui,sans-serif;text-align:center;pointer-events:none;box-shadow:0 0 24px #ffe27a66;transition:opacity .6s';
  document.body.appendChild(t);setTimeout(function(){t.style.opacity=0},6000);setTimeout(function(){t.remove()},6800)},500)});
 function shareBtn(o,ini,score){
  var b=el('button','gs-btn alt','Challenge a friend');b.type='button';
  b.onclick=function(){
   var url=BASE+o.game+'/play.html?beat='+score+'&by='+ini+(o.mode?'&m='+encodeURIComponent(o.mode):''),text=ini+' scored '+fmt(score)+' in '+(o.label||'the Glowroom Arcade')+'. Can you beat it?';
   function show(){b.replaceWith(function(){var i=el('input');i.readOnly=true;i.value=url;i.style.cssText='width:100%;box-sizing:border-box;margin:8px 0;padding:12px;font:14px system-ui;color:#fff;background:#07040d;border:2px solid #6fd8ff;border-radius:10px';i.onfocus=function(){i.select()};return i}())}
   function copy(){try{navigator.clipboard.writeText(text+' '+url).then(function(){b.textContent='Link copied!'},show)}catch(e){show()}}
   if(navigator.share)navigator.share({title:'Glowroom Arcade',text:text,url:url}).catch(function(e){if(!e||e.name!=='AbortError')copy()});else copy();
  };return b;
 }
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
   var tix=score>0?earn(game,mode,score):0;if(score>0)remember(game,mode,score);
   var c=openCard(),card=c.card;
   card.appendChild(el('h2',null,o.label||'Your score'));card.appendChild(el('div','gs-big',fmt(score)));
   var duel=rival&&rival.mode===mode?rival:null;
   if(duel)card.appendChild(el('div','gs-note',score>duel.score?'You beat '+duel.by+' ('+fmt(duel.score)+')!':duel.by+' still leads with '+fmt(duel.score)+'.'));
   if(score<=0){card.textContent='';renderBoard(card,game,mode,o.label,null,null,done,c.close);return}
   if(tix)card.appendChild(el('div','gs-note','+'+tix+' \uD83C\uDF9F\uFE0F for the claw machine'));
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
     if(mode.indexOf('daily-')===0){var st=streak();if(st.n>1)card.appendChild(el('div','gs-note',st.n+' days in a row!'))}
     renderBoard(card,game,mode,o.label,ini,score,done,c.close);card.appendChild(shareBtn({game:game,mode:mode,label:o.label},ini,score));
    });
   }
   save.onclick=go;inp.onkeydown=function(e){if(e.key==='Enter')go()};
   setTimeout(function(){try{inp.focus();inp.select()}catch(e){}},50);
  });
 }
 // ---- live rivals: who is next on the board while you play ----
 var hunt=0,pillT=0;
 function pill(head,next){
  var o=document.getElementById('gs-pill');if(o)o.remove();clearTimeout(pillT);
  var t=el('div');t.id='gs-pill';t.setAttribute('role','status');t.style.cssText='position:fixed;left:50%;top:24%;transform:translate(-50%,-8px);z-index:99997;width:max-content;max-width:86vw;box-sizing:border-box;padding:7px 16px;border-radius:14px;background:rgba(21,13,38,.88);color:#fff;border:1.5px solid #ff7be5;font:700 14px/1.3 system-ui,-apple-system,sans-serif;text-align:center;pointer-events:none;opacity:0;transition:opacity .25s,transform .25s';
  var b=el('div',null,head);b.style.cssText='color:#ffe27a;font-weight:800';t.appendChild(b);if(next)t.appendChild(el('div',null,next));
  document.body.appendChild(t);requestAnimationFrame(function(){t.style.opacity=1;t.style.transform='translate(-50%,0)'});
  pillT=setTimeout(function(){t.style.opacity=0;setTimeout(function(){t.remove()},300)},2800);
 }
 function chase(o){
  var id=++hunt,mode=o.mode||'',me=lsGet('glow-initials','')||'',t0=Date.now(),last=0;
  top(o.game,mode,10).then(function(res){
   if(id!==hunt)return;
   var rows=res.rows.filter(function(r){return r.score>0});
   if(rival&&rival.mode===mode&&!rows.some(function(r){return r.initials===rival.by&&r.score===rival.score}))rows.push({initials:rival.by,score:rival.score});
   rows.sort(function(a,b){return b.score-a.score});
   var at=rows.length,said=false; // at = how many people are still ahead
   var iv=setInterval(function(){
    if(id!==hunt){clearInterval(iv);return}
    var s=null;try{s=o.score()}catch(e){}
    if(s==null){clearInterval(iv);return}
    if(document.hidden||document.querySelector('.gs-back'))return;
    var now=Date.now(),n=at;while(n>0&&s>rows[n-1].score)n--;
    var nx=n>0?rows[n-1]:null,next=nx?'Next: '+(nx.initials===me?'your own ':nx.initials+' ')+fmt(nx.score):'';
    if(!said)at=n; // the first few seconds only set the starting place
    if(!said&&now-t0<3500)return;
    if(!said){said=true;last=now;
     if(nx)pill(nx.initials===me?'Beat your own '+fmt(nx.score):nx.initials+' is next: '+fmt(nx.score));
     else if(res.online)pill(mode.indexOf('daily-')===0?'First run today. Set the score!':'No scores here yet. Set the first!');
     return}
    if(n<at&&now-last>4200){last=now;var was=rows[n];at=n;
     pill(n===0?'You\u2019re #1!':was.initials===me?'You beat your own best! #'+(n+1):'Passed '+was.initials+'! You\u2019re #'+(n+1),next)}
   },600);
  });
 }
 // ---- snapshots ----
 function photo(o){
  var src=o.canvas,z=o.crop||{x:0,y:0,w:src.width,h:src.height},w=Math.min(z.w,src.width),h=Math.min(z.h,src.height),sx=Math.max(0,Math.min(src.width-w,z.x)),sy=Math.max(0,Math.min(src.height-h,z.y)),k=Math.min(1,1400/Math.max(w,h)),pw=Math.round(w*k),ph=Math.round(h*k),m=Math.round(Math.max(pw,ph)*.035),cap=Math.round(Math.max(pw,ph)*.11);
  var c=el('canvas');c.width=pw+m*2;c.height=ph+m+cap;var g=c.getContext('2d');g.fillStyle='#fffaf0';g.fillRect(0,0,c.width,c.height);if(o.bg){g.fillStyle=o.bg;g.fillRect(m,m,pw,ph)}g.drawImage(src,sx,sy,w,h,m,m,pw,ph);
  g.fillStyle='#2b2238';g.textAlign='center';g.textBaseline='middle';g.font='800 '+Math.round(cap*.36)+'px system-ui,sans-serif';g.fillText(o.line||'',c.width/2,m+ph+cap*.38,c.width-m*2);
  g.fillStyle='#8a7f99';g.font='600 '+Math.round(cap*.2)+'px system-ui,sans-serif';g.fillText('Glowroom Arcade \u00b7 '+(o.name||''),c.width/2,m+ph+cap*.74,c.width-m*2);
  return new Promise(function(done){
   var q=openCard(),img=el('img'),msg=el('div','gs-msg'),url=c.toDataURL('image/jpeg',.9),file=null;
   img.src=url;img.alt=o.line||'Snapshot';img.style.cssText='display:block;max-width:100%;max-height:52vh;margin:0 auto 8px;border-radius:6px;box-shadow:0 6px 22px #000a;-webkit-touch-callout:default';
   c.toBlob(function(b){try{file=new File([b],'glowroom-'+(o.name||'photo').toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.jpg',{type:'image/jpeg'})}catch(e){}},'image/jpeg',.9);
   var go=el('button','gs-btn','Share or save'),x=el('button','gs-btn alt','Close');go.type=x.type='button';
   function save(){var a=el('a');a.href=url;a.download=file?file.name:'glowroom.jpg';document.body.appendChild(a);a.click();a.remove();msg.textContent='Saved. You can also hold the picture to save it.'}
   go.onclick=function(){if(file&&navigator.canShare&&navigator.canShare({files:[file]}))navigator.share({files:[file],title:'Glowroom Arcade'}).catch(function(e){if(!e||e.name!=='AbortError')save()});else save()};
   x.onclick=function(){q.close();done()};
   q.card.appendChild(img);q.card.appendChild(msg);q.card.appendChild(go);q.card.appendChild(x);
  });
 }
 window.GlowScores={tickets:tickets,chase:chase,photo:photo,streak:streak,daily:daily,mine:mine,submit:submit,board:board,modes:modes,champions:champions,top:function(g,m,n){return top(g,m,n).then(function(r){return r.rows})}};
})();
