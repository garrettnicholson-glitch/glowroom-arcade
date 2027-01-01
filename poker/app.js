import { makeHost, memoryDb, NAME, BAD } from './host.js';
import { rank, handName, TURN_MS } from './engine.js';
import { face, makeArt } from './art.js';
import * as snd from './sound.js';
import { makeShow } from './hype.js';
import { ITEMS, GUARDS, level, pull } from './goods.js';
import { makeSlots } from './slots.js';
import { makePanels, float, slide, picture } from './panels.js';
const $ = id => document.getElementById(id), usd = n => '$' + Number(n).toLocaleString('en-US'), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e };
const store = { get() { try { return JSON.parse(localStorage.getItem('glow-poker')) } catch (e) { return null } }, set(v) { try { localStorage.setItem('glow-poker', JSON.stringify(v)) } catch (e) { } } };
const cfg = window.GLOW_SCORES || {}, HEAD = { apikey: cfg.key, Authorization: 'Bearer ' + cfg.key, 'Content-Type': 'application/json' };
let me = store.get(), money = me ? me.money ?? 1000 : 1000, local = null, buyin = 200, prof = { hands: 0, money: 1000, stats: {}, pan: 0, pan_in: 1, atm_in: 1 };

// ---------- talking to the dealer ----------
async function post(path, body, ms = 12000) {
  const a = new AbortController(), t = setTimeout(() => a.abort(), ms); let r, j;
  try { r = await fetch(cfg.url + path, { method: 'POST', headers: HEAD, body: JSON.stringify(body), signal: a.signal }); j = await r.json() } catch (e) { throw Object.assign(new Error('No connection. Check your signal and try again.'), { net: true }) } finally { clearTimeout(t) }
  if (!r.ok) throw Object.assign(new Error((j && j.error) || 'The table is closed right now. Try again in a minute.'), { net: r.status === 404 || r.status >= 500, code: r.status }); return j;
}
const deal = async q => { if (local) { try { return await local.host({ ...q, code: local.code }) } catch (e) { throw new Error(e.say || e.message) } } return post('/functions/v1/poker', { ...q, code: me && me.code }) };
const rpc = (fn, b) => post('/rest/v1/rpc/' + fn, b || {}, 7000);
function keep() { if (me && !local) { me.money = money; store.set(me) } }

// ---------- front door ----------
const nm = $('nm'); nm.oninput = () => { nm.value = nm.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3); $('err').textContent = '' };
function door() {
  $('cash').textContent = usd(money); $('purseL').textContent = me ? 'Bankroll, level ' + level(prof) : 'You start with'; $('nmL').hidden = !!me; $('showcode').hidden = !me; $('dSend').hidden = !me || !!local; $('botinfo').textContent = !me || prof.house_left == null ? "Lose and it's on the house. Win and you keep it, up to $500 a day." : prof.house_left > 0 ? "Lose and it's on the house. You can still win " + usd(prof.house_left) + ' today.' : "You cleaned out the house today. Play for fun, it pays again tomorrow."; $('dTreats').parentNode.hidden = !me; $('dTreats').classList.toggle('dot', ui.ready());
  if (me) nm.value = me.name; else if (!nm.value) try { nm.value = (JSON.parse(localStorage.getItem('glow-initials')) || '').slice(0, 3) } catch (e) { }
  const B = $('buy'); B.textContent = ''; B.append(el('span', '', 'Bring')); const opts = [200, 500, 1000]; if (money < 200) opts[0] = money; if (buyin > money) buyin = opts[0];
  opts.forEach(v => { const b = el('button', v === buyin ? 'on' : '', usd(v)); b.type = 'button'; b.disabled = v > money || v < 10; b.onclick = () => { buyin = v; door() }; B.append(b) });
}
async function refresh() {
  if (!$('room').hidden) return; door();
  try {
    const [l, top, m] = await Promise.all([rpc('poker_lobby'), rpc('poker_top', { p_n: 10 }), me ? rpc('poker_me', { p_code: me.code }) : null]);
    if (m && $('door').hidden === false) { money = m.money; know(m); me.name = m.name; keep(); if (document.activeElement !== nm) door(); else $('cash').textContent = usd(money) }
    const n = l.real.length; $('goreal').classList.toggle('lit', n > 0); $('realinfo').textContent = n ? (n === 1 ? l.real[0] + ' is sitting there right now.' : l.real.join(', ') + ' are playing right now.') + ' What you lose, they keep.' : 'What you lose, they keep. Nobody is there yet: sit down and the arcade lights up.';
    const O = $('top'); O.textContent = ''; let marked = false; top.forEach((r, i) => { const mine = !marked && m && r.name === m.name && r.money === m.money && m.hands > 0, li = el('li', mine ? 'me' : ''); if (mine) marked = true; li.append(el('i', '', i + 1), el('b', '', r.name), el('span', '', usd(r.money))); O.append(li) }); if (!top.length) O.append(el('li', '', 'Nobody has played a hand yet.'));
    if (m && !greeted && $('room').hidden && !busy) { greeted = true; if (ui.ready()) ui.treats() }
  } catch (e) { if (!$('top').children.length) $('top').append(el('li', '', 'The board shows up when you have a signal.')) }
}
async function ensure() {
  const n = nm.value.toUpperCase(); if (!NAME.test(n) || BAD.includes(n)) { nm.focus(); throw new Error(BAD.includes(n) ? 'Try three different letters.' : 'Pick three letters first.') }
  if (!me) { const r = await post('/functions/v1/poker', { op: 'new', name: n }); me = { code: r.code, name: r.name }; money = r.money; know(r.me); keep(); try { localStorage.setItem('glow-initials', JSON.stringify(n)) } catch (e) { } }
  else if (me.name !== n) { const r = await deal({ op: 'rename', name: n }); me.name = r.name; keep() }
}
let busy = false;
async function enter(kind) {
  if (busy) return; busy = true; snd.wake(); $('err').textContent = ''; local = null; const b = $(kind === 'bots' ? 'gobots' : 'goreal'); b.style.opacity = .6;
  try {
    let r; try { await ensure(); r = await deal({ op: 'sit', kind, buyin }) } catch (e) {
      if (!(e.net && kind === 'bots')) throw e; // no signal: deal a practice game on this device
      const db = memoryDb(), host = makeHost(db), p = await host({ op: 'new', name: NAME.test(nm.value) ? nm.value : 'YOU' }); local = { host, code: p.code }; r = await deal({ op: 'sit', kind });
    }
    open(kind, r);
  } catch (e) { $('err').textContent = e.message; $('err').scrollIntoView({ block: 'center' }); if (e.message.includes('does not exist')) { me = null; door() } } finally { busy = false; b.style.opacity = '' }
}
$('gobots').onclick = () => enter('bots'); $('goreal').onclick = () => enter('real');
$('showcode').onclick = () => { const b = $('showcode'); b.textContent = 'Your code: ' + me.code + '. Keep it private: whoever has it has your money.'; try { navigator.clipboard.writeText(me.code).catch(() => { }) } catch (e) { } };
$('usecode').onclick = async () => { const v = (prompt('Type the player code from your other device') || '').trim().toUpperCase(); if (!v) return; try { const m = await rpc('poker_me', { p_code: v }); if (!m) throw new Error('That player code does not exist.'); me = { code: v, name: m.name }; money = m.money; know(m); keep(); nm.value = m.name; $('err').textContent = ''; refresh() } catch (e) { $('err').textContent = e.message } };

// ---------- the room ----------
const art = makeArt($('still'), $('fx')), stage = $('stage'); let show = null, kind = 'bots', V = null, S = null, queue = [], running = false, mine = {}, seq = 0, skew = 0, pollT = 0, beatT = 0, nextT = 0, shown = 1000, after = null, sid = 0, sending = false;
const seats = Array.from({ length: 6 }, () => { const e = el('div', 'seat'); e.hidden = true; e.innerHTML = '<div class="hc"></div><div class="av"></div><div class="plate"><span></span><b></b></div>'; const bet = el('div', 'bet'), gd = el('div', 'gd'), hold = el('div', 'hold'); bet.hidden = true; e.append(gd, hold); stage.append(e, bet); return { e, bet, gd, hold, gk: '', ik: '', hc: e.children[0], av: e.children[1], nm: e.querySelector('span'), st: e.querySelector('b'), key: '', look: -1 } });
const POS = [[0, 1], [-.98, .42], [-.88, -.6], [0, -1], [.88, -.6], [.98, .42]];
const slot = i => (i - (V && V.me >= 0 ? V.me : 0) + 6) % 6;
function place() {
  const t = art.table; if (!t) return; $('mid').style.top = t.y + t.b * .0 + 'px';
  seats.forEach((s, i) => { const k = slot(i), [x, y] = POS[k], meS = k === 0, px = t.x + x * t.a, py = meS ? Math.min(art.h - s.e.offsetHeight + 34, t.y + t.b * .98 - 26) : t.y + y * t.b + (k === 3 ? 14 : 0); s.e.style.left = Math.max(44, Math.min(art.w - 44, px)) + 'px'; s.e.style.top = py + 'px'; s.e.classList.toggle('me', meS); s.e.classList.toggle('rt', k > 3); s.e.classList.toggle('low', k === 1 || k === 5); s.e.classList.toggle('edgeL', !meS && px < art.w * .3); s.e.classList.toggle('edgeR', !meS && px > art.w * .7);
    s.bx = k === 3 ? t.x + 66 : t.x + x * t.a * .54; s.by = t.y + y * t.b * (meS ? .42 : k === 3 ? .78 : .66) + (k === 1 || k === 5 ? t.b * .08 : 0); if (!s.bet.hidden) { s.bet.style.left = s.bx + 'px'; s.bet.style.top = s.by + 'px' } });
}
new ResizeObserver(() => { art.size(); place() }).observe(stage);
const SUIT = [['♠', ''], ['♥', 'r'], ['♦', 'b'], ['♣', 'g']], RK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], WORD = ['spades', 'hearts', 'diamonds', 'clubs'];
function card(c) { if (c == null) return el('div', 'card back'); const [s, k] = SUIT[c & 3], e = el('div', 'card ' + k); e.append(el('span', '', RK[c >> 2]), el('i', '', s)); e.setAttribute('role', 'img'); e.setAttribute('aria-label', RK[c >> 2] + ' of ' + WORD[c & 3]); return e }
function put(box, cs, hits) { // only touches cards that changed, so old ones don't flip again
  cs.forEach((c, i) => { const o = box.children[i], k = String(c); if (!o || o.dataset.k !== k) { const n = card(c); n.dataset.k = k; n.classList.add('new'); o ? o.replaceWith(n) : box.append(n) } }); while (box.children.length > cs.length) box.lastChild.remove();
  box.classList.toggle('dimc', !!hits); [...box.children].forEach((e, i) => e.classList.toggle('hit', !!hits && hits.includes(cs[i])));
}
function render(s, hits) {
  S = s; const my = V.me, winSet = hits && hits.flatMap(w => w.c), showWin = winSet && winSet.length ? winSet : null;
  s.seats.forEach((x, i) => {
    const u = seats[i]; u.e.hidden = !x; if (!x) { u.bet.hidden = true; return }
    if (u.look !== x.l) { u.look = x.l; u.av.innerHTML = face(x.l) } u.nm.textContent = i === my ? (local ? 'You' : me.name) : x.n; u.st.textContent = x.a && s.p !== 'done' ? 'All in' : usd(x.st);
    const cs = i === my ? (x.in && mine[s.n]) || [] : x.in && !x.f ? x.c || (s.p === 'idle' ? [] : [null, null]) : []; put(u.hc, cs, showWin && (i === my || x.c) ? showWin : null);
    if (u.gk !== (x.g || '')) { u.gk = x.g || ''; const g = GUARDS.find(g => g[0] === x.g); u.gd.textContent = g ? g[1] : '' } if (u.ik !== (x.it || '')) { u.ik = x.it || ''; u.hold.textContent = ''; if (ITEMS[x.it]) u.hold.append(picture(x.it)) }
    u.e.classList.toggle('show', !!x.c); u.e.classList.toggle('out', !x.in && s.p !== 'idle' || x.f); u.e.classList.toggle('turn', s.t === i); u.e.classList.toggle('win', !!hits && hits.some(w => w.i === i));
    let d = u.e.querySelector('.dl'); if (s.btn === i && s.n) { if (!d) { d = el('div', 'dl', 'D'); d.title = 'Dealer'; u.e.append(d) } } else if (d) d.remove();
    if (x.bt) { if (u.bv !== x.bt) { u.bv = x.bt; u.bet.textContent = usd(x.bt); u.bet.append(stack(x.bt)) } if (u.bet.hidden) { u.bet.hidden = false; u.bet.style.opacity = 1 } u.bet.style.left = u.bx + 'px'; u.bet.style.top = u.by + 'px' } else u.bet.hidden = true;
  });
  put($('board'), s.b, showWin); show.pot(s.pot || 0); show.heat(s); show.odds(s);
  s.seats.forEach((x, i) => { const n = x && x.sk >= 2 ? x.sk : 0, u = seats[i]; if (u.sk === n) return; u.sk = n; let f = u.e.querySelector('.streak'); if (!n) { if (f) f.remove(); return } if (!f) { f = el('div', 'streak'); u.e.append(f) } f.textContent = '🔥' + n; f.title = n + ' hands in a row' });
  if (!hits) { const m = mine[s.n], x = s.seats[my]; $('tell').textContent = m && x && x.in && !x.f && s.b.length ? handName(rank(m.concat(s.b))) : '' }
  { const m = mine[s.n], x = s.seats[my], on = m && x && x.in && !x.f && s.p !== 'done'; ui.chart(on ? m : null, s.b, s.seats.filter((y, i) => y && i !== my && y.in && !y.f).length) }
  place();
}
// somebody ordered: for themselves it floats up, for somebody else it slides over to them first
function serve(e, s) {
  const it = ITEMS[e.e]; if (!it) return; const name = i => i === V.me ? 'you' : s.seats[i] ? s.seats[i].n : 'them', cap = t => t[0].toUpperCase() + t.slice(1);
  if (e.to === undefined) { float(seats[e.i].e, e.e); if (it.say) say(e.i, it.say); return }
  const all = e.to === 'all', get = all ? s.seats.map((x, i) => i).filter(i => s.seats[i] && i !== e.i) : [e.to];
  say(e.i, all ? (it.hold ? 'Round on me!' : it.i === 'joint' ? '' : it.i) : 'For ' + name(e.to), true); if (all) float(seats[e.i].e, e.e);
  for (const k of get) slide(stage, seats[e.i].e, seats[k].e, e.e, () => { if (!seats[k].e.hidden) { float(seats[k].e, e.e); if (!all && it.hold) say(k, it.say) } });
  if (e.i !== V.me && get.includes(V.me)) { const t = ITEMS[e.e].n.toLowerCase(), from = e.i; toast(cap(name(e.i)) + (it.hold ? (all ? ' bought a round: ' + t + ' for everybody.' : ' bought you ' + (/^(wings|rye)/.test(t) ? t : 'a ' + t) + '.') : ' sent you ' + it.i), it.hold ? 'Get them back' : 'Send it back', () => call({ op: 'emote', e: e.e, to: from }).catch(x => toast(x.message))) }
}
// chips by value, biggest at the bottom, like a dealer would cut them
const CHIP = [[500, '#7a2bd0'], [100, '#16041b'], [25, '#0a8448'], [5, '#e5157a'], [1, '#1660c8']];
function stack(v) { const e = el('div', 'chips'); let n = 0; for (const [d, c] of CHIP) for (; v >= d && n < 7; v -= d, n++) { const i = el('i'); i.style.setProperty('--c', c); e.prepend(i) } return e }
function fly(v, x1, y1, x2, y2, late) { const f = el('div', 'fly'); f.append(stack(v)); f.style.transform = `translate(${x1 - 11}px,${y1 - 12}px)`; stage.append(f); f.offsetWidth; setTimeout(() => { f.style.transform = `translate(${x2 - 11}px,${y2 - 12}px)`; f.style.opacity = 0 }, late || 20); setTimeout(() => f.remove(), 800 + (late || 0)) }
const potAt = () => { const p = $('pot'), m = $('mid'); return [m.offsetLeft, m.offsetTop - m.offsetHeight / 2 + p.offsetHeight / 2] };
function sweep() { if (!S) return; const [x, y] = potAt(); let any = false; S.seats.forEach((z, i) => { if (z && z.bt) { any = true; fly(z.bt, seats[i].bx, seats[i].by, x, y) } }); if (any) snd.play('chip') }
function boom(t) { document.querySelectorAll('#boom').forEach(e => e.remove()); const b = el('div', '', t); b.id = 'boom'; stage.append(b); setTimeout(() => b.remove(), 2000) }
const lights = s => stage.classList.toggle('allin', s.p !== 'done' && s.p !== 'idle' && s.seats.some(x => x && x.in && !x.f && x.a));
function say(i, text, hot) { const u = seats[i].e; u.querySelectorAll('.say').forEach(x => x.remove()); const b = el('div', 'say' + (hot ? ' hot' : ''), text); u.append(b); setTimeout(() => b.remove(), 1500) }
const wait = ms => new Promise(r => setTimeout(r, ms));
async function drain() {
  if (running) return; running = true; const id = sid;
  while (queue.length && id === sid) {
    const { e, s } = queue.shift(), x = s.seats[V.me], fast = document.hidden || queue.length > 45 ? 0 : x && x.in && !x.f ? 1 : .55; let ms = 0;
    if (e.t === 'deal') { $('tell').textContent = ''; const was = S ? S.bo || 0 : 0; render(s); if (fast) { const [px, py] = potAt(); show.deal(s, px, py) } else snd.play('card'); if (s.bo) { if (s.bo !== was) show.bonus(s.bo, true); else show.bonus(s.bo) } else show.bonus(0); ms = 950 }
    else if (e.t === 'act') { render(s); say(e.i, e.a === 'fold' ? 'Fold' : e.a === 'check' ? 'Check' : e.allin ? 'All in!' : e.a === 'call' ? 'Call ' + usd(e.v) : e.a === 'bet' ? 'Bet ' + usd(e.v) : 'Raise to ' + usd(e.v), e.allin || e.a === 'raise' || e.a === 'bet'); snd.play(e.a === 'fold' ? 'fold' : e.a === 'check' ? 'check' : 'chip'); ms = e.i === V.me ? 260 : 620; if (e.allin) { boom('All in!'); show.say('All in!', true); show.shake(); ms = Math.max(ms, 900) } }
    else if (e.t === 'street') { const slow = fast && s.seats.filter(y => y && y.in && !y.f).length > 1 && s.seats.every(y => !y || !y.in || y.f || y.c); sweep(); if (slow) { await show.suspense(e.p); if (id !== sid) return } render(s); if (slow) show.slam(e.p); else snd.play('card'); ms = slow ? 900 : 800 }
    else if (e.t === 'reveal') { render(s); snd.play('card'); ms = 1600 }
    else if (e.t === 'turn') { render(s); ms = s.seats[e.i] && s.seats[e.i].bot ? 420 : 0 }
    else if (e.t === 'emote') { render(s); serve(e, s); snd.play(e.e === 'joint' ? 'puff' : 'pop') }
    else if (e.t === 'atm') { render(s); say(e.i, '🏧 +' + usd(e.v), true); snd.play('atm') }
    else if (e.t === 'win') { const [px, py] = potAt(); sweep(); render(s, e.w); for (const w of e.w) { const u = seats[w.i].e; for (let k = 0; k < Math.min(5, 1 + w.v / 60); k++) fly(w.v, px + k * 9 - 18, py, u.offsetLeft + u.offsetWidth / 2, u.offsetTop + u.offsetHeight / 2, 380 + k * 70) } won(e.w, s, e.bo || 0); ms = 900 } else if (e.t === 'left' || e.t === 'sit' || e.t === 'wait') { render(s); if (e.t === 'sit' && kind === 'real' && e.i !== V.me) say(e.i, 'Evening.') }
    lights(s); if (ms * fast) await wait(ms * fast);
  }
  running = false; if (id === sid) settled();
}
function won(w, s, bo) {
  const m = w.find(x => x.i === V.me), b = w.slice().sort((a, b) => b.v - a.v)[0]; if (!b) return;
  $('tell').textContent = w.length > 1 && w[0].v === w[1].v ? 'Split pot: ' + b.h : (m && m === b ? 'You take ' : s.seats[b.i].n + ' takes ') + usd(b.v) + (b.h ? ' with ' + (/^(Pair|Straight|Flush|Full|Royal)/.test(b.h) ? 'a ' : /^Ace/.test(b.h) ? 'an ' : /high$/.test(b.h) ? 'a ' : '') + b.h.charAt(0).toLowerCase() + b.h.slice(1).replace(/\b(aces?|kings?|queens?|jacks?)\b/gi, t => t[0].toUpperCase() + t.slice(1).toLowerCase()) : '');
  { const c = /^(Three|Straight|Flush|Full|Four|Royal)/.test(b.h || '') && (b.h.startsWith('Three') ? 'Trips!' : b.h.startsWith('Four') ? 'Quads!' : b.h.split(/,| to /)[0] + '!'); if (c) { boom(c); show.say(c.replace('Trips', 'Three of a kind').replace('Quads', 'Four of a kind'), true) } }
  show.bonus(0); show.win(b.v, m === b, s.seats[b.i].n, bo); { const f = s.seats.find((x, i) => x && x.sk >= 3 && w.some(y => y.i === i)); if (f && f.sk % 2) setTimeout(() => show.say(f.sk + ' in a row. Somebody is on fire!'), 2600) }
  if (m) { snd.play('win'); const u = seats[V.me].e; art.celebrate(u.offsetLeft + u.offsetWidth / 2, u.offsetTop, Math.min(140, 24 + m.v / 4)) } else if (s.seats[V.me] && s.seats[V.me].in && !s.seats[V.me].f) snd.play('lose');
}
function settled() { // everything has been shown: now the buttons and the money can change
  if (!V) return; lights(V.now); render(V.now, S && V.phase === 'done' && lastWin(V)); bank(); const L = V.legal; $('play').hidden = !L; $('wait').hidden = !!L; clearTimeout(nextT); $('nexth').hidden = true;
  $('pre').hidden = $('bust').hidden = true; newGuards(); slots.show(!L);
  if (L && pre && pre.n === V.n) { const p = pre.p; setPre(null); return move(p === 'cf' && L.owe ? 'fold' : 'call') } if (L) setPre(null);
  if (L) { $('bc').textContent = L.owe ? (L.owe >= S.seats[V.me].st ? 'Call all in' : 'Call ' + usd(L.owe)) : 'Check'; $('bf').disabled = !L.owe; $('br').disabled = !L.raise; const A = $('amt'), was = after === V.k ? +$('br').dataset.v : L.min; A.min = L.min; A.max = L.max; A.step = 1; A.disabled = $('less').disabled = $('more').disabled = !L.raise || L.min >= L.max; $('size').style.opacity = L.raise ? 1 : .35; amount(was); if (after !== V.k) { after = V.k; snd.play(kind === 'real' ? 'yours' : 'turn'); if (kind === 'real') buzz([90, 60, 90]) } }
  else if (V.phase === 'done' && kind === 'bots') { $('waitT').textContent = ''; $('nexth').hidden = false; nextT = setTimeout(next, 6500) }
  else $('waitT').textContent = V.phase === 'idle' ? (S.seats.filter(Boolean).length > 1 ? 'Shuffling up.' : 'Waiting for somebody to sit down. The arcade is lit up so they can find you.') : V.phase === 'done' ? 'Next hand coming up.' : S.seats[V.me] && !S.seats[V.me].in ? 'You are in from the next hand.' : S.t >= 0 ? 'Waiting on ' + S.seats[S.t].n + '.' : '';
  if (!L && kind === 'real') { const x = S.seats[V.me]; if (x && x.in && !x.f && !x.a && V.phase !== 'done' && V.phase !== 'idle') $('pre').hidden = false; if (x && V.phase === 'done' && !x.st && !x.add) { $('waitT').textContent = 'Cleaned out!'; $('bust').hidden = false } }
}
let winKeep = {}; const lastWin = v => winKeep[v.n] || [];
function bank() { if (!local && kind === 'bots') { $('kind').textContent = houseText(); if (prof.house_left === 0 && !dry) toast('You cleaned out the house for today! It pays again tomorrow. Your buddies still pay out.'); dry = prof.house_left === 0 } const b = $('money'); if (money !== shown) { b.className = money > shown ? 'up' : 'dn'; setTimeout(() => b.className = '', 1200) } shown = money; b.textContent = usd(money) }
function amount(v) { if (!V || !V.legal) return; const L = V.legal; v = Math.max(L.min, Math.min(L.max, Math.round(v))); if (L.max - v < 3) v = L.max; $('amt').value = v; $('br').dataset.v = v; $('br').textContent = v >= L.max ? 'All in ' + usd(v) : (S.cur ? 'Raise to ' : 'Bet ') + usd(v) }
// dragging snaps to round numbers; the ends still reach the exact smallest and biggest bet
$('amt').oninput = e => { const v = +e.target.value, L = V && V.legal; if (!L) return; const st = L.max - L.min > 1500 ? 25 : 5; amount(v <= L.min + 2 ? L.min : v >= L.max - 2 ? L.max : Math.round(v / st) * st) };
for (const [id, d] of [['less', -1], ['more', 1]]) { let t; const b = $(id), go = () => amount(+$('br').dataset.v + d * 10), stop = () => clearTimeout(t); b.onclick = e => { if (!e.detail) go() }; b.onpointerdown = e => { if (b.disabled) return; go(); let w = 350; const rep = () => { go(); w = Math.max(45, w * .75); t = setTimeout(rep, w) }; t = setTimeout(rep, w); try { b.setPointerCapture(e.pointerId) } catch (x) { } }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = stop }
let pre = null; function setPre(p) { pre = p && V ? { p, n: V.n } : null; for (const b of $('pre').children) b.setAttribute('aria-pressed', !!pre && b.dataset.p === pre.p) } $('pre').onclick = e => { const p = e.target.dataset.p; if (p) setPre(pre && pre.p === p ? null : p) };
 $('size').onclick = e => { const f = e.target.dataset.f; if (f == null || !V.legal || !V.legal.raise) return; amount(f === 'all' ? V.legal.max : f === '0' ? V.legal.min : Math.round((S.cur + f * (S.pot + V.legal.owe)) / 5) * 5) };
function take(r) {
  if (r.clock) skew = r.clock - Date.now(); if (!local) know(r.me); if (!r.table) return lost(r); if (r.table.seq < seq) return; V = r.table; hear(V.chat); if (!local) money = r.money; else money = r.money; keep();
  if (V.mine.length) mine[V.n] = V.mine; for (const f of V.frames) if (f.q > seq) { if (f.e.t === 'win') winKeep = { [f.s.n]: f.e.w }; queue.push(f) } seq = Math.max(seq, V.seq); if (!running) drain();
}
function lost(r) { money = r.money ?? money; const broke = money < 10; shut(broke ? "You're cleaned out. Beat the computers to build it back up." : 'You got up from the table. Sit back down any time.') }
async function send(q) { if (sending) return; sending = true; const id = sid; $('play').hidden = true; $('wait').hidden = false; $('waitT').textContent = ''; $('nexth').hidden = true; clearTimeout(nextT); slots.show(true); try { const r = await deal({ kind, since: seq, ...q }); if (id === sid) take(r) } catch (e) { if (id === sid) { toast(e.message); if (e.net && !local) { const t = () => deal({ op: 'poll', kind, since: seq }).then(r => id === sid && take(r)).catch(() => id === sid && setTimeout(t, 3000)); setTimeout(t, 1500) } else settled() } } finally { sending = false } }
const move = (type, amount) => V && V.legal && send({ op: 'act', k: V.k, type, amount });
$('bf').onclick = () => move('fold'); $('bc').onclick = () => move('call'); $('br').onclick = () => move('raise', +$('br').dataset.v);
const next = () => V && V.phase === 'done' && !document.hidden ? send({ op: 'next', n: V.n }) : nextT = setTimeout(next, 2000); $('nexth').onclick = next;
addEventListener('keydown', e => { if ((e.target.tagName === 'INPUT' && e.target.type !== 'range') || $('room').hidden || !V || !V.legal || $('play').hidden || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(); if (k === 'f' && V.legal.owe) move('fold'); else if (k === 'c') move('call'); else if (k === 'r' && V.legal.raise) move('raise', +$('br').dataset.v) });

function open(k, r) {
  said = []; heardQ = 0; fresh = true; chatShow(false); $('bChat').classList.remove('dot'); lines();
  sid++; kind = k; queue = []; running = false; sending = false; mine = {}; winKeep = {}; seq = 0; after = null; V = S = null; $('door').hidden = true; $('room').hidden = false; $('play').hidden = true; $('wait').hidden = false; $('waitT').textContent = ''; $('nexth').hidden = true; $('tell').textContent = ''; toast();
  shown = local ? r.money : money; $('money').textContent = usd(shown); $('kind').textContent = local ? "Practice: no signal, so it won't be saved" : k === 'bots' ? houseText() : 'For keeps'; art.size(); show.intro();
  if (r.table.phase !== 'done' && !r.table.frames.some(f => f.e.t === 'deal') && k === 'bots') r.table.frames = []; seq = 0; take(r); const id = sid;
  if (k === 'real') { const poll = async () => { if (id !== sid) return; if (!sending && !document.hidden) try { const q = await deal({ op: 'poll', kind, since: seq }); if (id === sid && !sending) take(q) } catch (e) { } if (id === sid) pollT = setTimeout(poll, V && V.phase === 'idle' ? 2500 : 1400) }; pollT = setTimeout(poll, 1400) }
  else if (!local) { const told = {}; const beat = async () => { if (id !== sid) return; if (!document.hidden) try { await rpc('poker_me', { p_code: me.code, p_here: true }); const l = await rpc('poker_lobby'); const who = l.real.join(', '); if (id === sid && who && !told[who] && money >= 10) { told[who] = 1; toast(who + (l.real.length > 1 ? ' are' : ' is') + ' at the real table.', 'Join', async () => { await quit(); enter('real') }) } } catch (e) { } if (id === sid) beatT = setTimeout(beat, 15000) }; beatT = setTimeout(beat, 4000) }
}
async function quit() { if (local) { shut(); return } const k = kind; shut(); try { await deal({ op: 'leave', kind: k }) } catch (e) { } refresh() }
function shut(msg) { ui.close(); show.stop(); slots.stop(); setPre(null); chatShow(false); const was = local; sid++; clearTimeout(pollT); clearTimeout(beatT); clearTimeout(nextT); queue = []; running = false; local = null; V = null; $('room').hidden = true; $('door').hidden = false; if (was) money = me ? me.money ?? 1000 : 1000; else keep(); door(); $('err').textContent = msg || ''; refresh() }
// ---------- sidebar, bar, bank machine, treats ----------
const call = async q => { const id = sid, inRoom = !$('room').hidden, r = await deal({ ...q, kind: inRoom ? kind : 'real', since: seq }); if (!local) know(r.me); if (inRoom && id === sid && r.table) take(r); else if (inRoom && id === sid && q.op !== 'guard') throw new Error('You are not at the table any more.') };
show = makeShow({ art, snd, stage, seats, buzz: p => buzz(p) });
const ui = makePanels({ call, others: () => !S || !V ? [] : S.seats.map((x, i) => x && i !== V.me && !x.gone && { i, n: x.n, pic: face(x.l) }).filter(Boolean), prof: () => prof, money: () => money, online: () => !local && !!me, code: () => me && me.code, rpc, free: () => { const s = kind === 'real' && !$('room').hidden && S && V && S.seats[V.me]; return Math.max(0, money - (s ? s.st + s.bt + (s.add || 0) : 0)) },
  sent(r) { money = r.money; know(r.me); keep(); if (!$('room').hidden) bank(); else door() }, kind: () => kind, seat: () => S && V && S.seats[V.me], playing: () => !!(V && kind === 'real' && V.phase !== 'idle' && V.phase !== 'done'), toast: m => toast(m),
  async reward(what) { const r = await deal({ op: 'reward', what }); money = r.money; know(r.me); keep(); if (!$('room').hidden) bank(); door(); return r.got },
  celebrate() { snd.wake(); snd.play('win'); if (!$('room').hidden) art.celebrate(art.w / 2, art.h / 2, 60) } });
const houseText = () => prof.house_left == null ? 'House money' : prof.house_left > 0 ? usd(prof.house_left) + ' left today' : 'Just for fun today';
// ---------- written messages ----------
let said = [], heardQ = 0, fresh = true;
function lines() { const L = $('chatL'); L.textContent = ''; for (const c of [...said].reverse()) { const li = el('li', V && c.i === V.me ? 'mine' : ''); li.append(el('b', '', V && c.i === V.me ? 'You' : c.n), document.createTextNode(c.m)); L.append(li) } if (!said.length) L.append(el('li', 'none', 'Nobody has said anything yet.')) }
function hear(list) {
  const got = (list || []).filter(c => c.q > heardQ), old = fresh; fresh = false; if (!got.length) return; heardQ = got[got.length - 1].q; said = said.concat(got).slice(-40); lines(); if (old) return; // what was said before you sat down goes in the list only
  for (const c of got) { const u = seats[c.i].e; u.querySelectorAll('.talk').forEach(x => x.remove()); const b = el('div', 'talk', c.m); u.append(b); setTimeout(() => b.remove(), Math.min(9000, 3500 + c.m.length * 60)); if (c.i !== V.me) { snd.play('pop'); if ($('chat').hidden) $('bChat').classList.add('dot') } }
}
function chatShow(on) { $('chat').hidden = !on; $('bChat').setAttribute('aria-expanded', on); if (on) { $('bChat').classList.remove('dot'); lines(); $('chatI').focus() } else $('chatI').blur() }
$('bChat').onclick = () => chatShow($('chat').hidden); $('chatX').onclick = () => chatShow(false); $('chat').onkeydown = e => { if (e.key === 'Escape') { chatShow(false); $('bChat').focus() } };
let sayBusy = false; $('chatF').onsubmit = async e => { e.preventDefault(); const I = $('chatI'), text = I.value.trim(); if (!text || sayBusy) return; sayBusy = true; I.value = ''; try { await call({ op: 'chat', text }) } catch (x) { if (!I.value) I.value = text; toast(x.message) } sayBusy = false };
let greeted = false, dry = false; function know(m) { if (m && m.stats) { prof = m; ui.synced() } }
function newGuards() { if (local) return; const have = GUARDS.filter(g => g[4](prof) >= g[5]).map(g => g[0]); let old = []; try { old = JSON.parse(localStorage.getItem('glow-poker-guards')) || [] } catch (e) { } const fresh = have.filter(x => !old.includes(x)); if (!fresh.length) return; try { localStorage.setItem('glow-poker-guards', JSON.stringify(have)) } catch (e) { } const g = GUARDS.find(g => g[0] === fresh[0]); toast(fresh.length > 1 ? 'You won ' + fresh.length + ' card guards!' : 'New card guard: ' + g[2] + ' ' + g[1], 'Look', ui.cases) }
$('bAtm').onclick = $('bust').onclick = ui.atm; $('dSend').onclick = ui.send; $('bBar').onclick = () => ui.bar(); seats.forEach((u, i) => { u.e.onclick = () => { if (V) i === V.me ? ui.cases() : ui.bar(i) } }); $('bHands').onclick = () => { ui.rail(); if (S) render(S, V && V.phase === 'done' && !running ? lastWin(V) : null) }; $('dTreats').onclick = ui.treats;
const slots = makeSlots({ snd: k => snd.play(k), sheet: (t, d) => ui.sheet(t, d), async spin(bet) {
    if (local) { const p = pull(n => Math.floor(Math.random() * n)); return { r: p.r, paid: bet * p.mult } } // practice: nothing is saved
    const r = await rpc('poker_pull', { p_code: me.code, p_stake: bet }); if (r.say) throw new Error(r.say); spun = r; return r;
  }, paid(r, three, bet) { if (spun) { money = spun.money; know(spun.me); spun = null; keep() } if ($('room').hidden) return; bank(); if (three && bet) art.celebrate(art.w / 2, art.h * .8, r.paid >= 250 ? 140 : 50); if (bet && three && r.paid >= bet * 15) boom(r.r[0] === 'eagle' ? 'Jackpot!' : usd(r.paid) + '!') } });
let spun = null;
const slotBtn = () => { $('bSlots').setAttribute('aria-pressed', slots.on); $('ctl').classList.toggle('sl', slots.on) }; try { slots.toggle(localStorage.getItem('glow-poker-slots') === '1') } catch (e) { } slotBtn();
$('bSlots').onclick = () => { slots.toggle(); slotBtn(); try { localStorage.setItem('glow-poker-slots', slots.on ? '1' : '0') } catch (e) { } const turn = !$('play').hidden; slots.show(!turn); if (slots.on && turn) toast('Screaming Eagle is loaded. It pops up as soon as your turn is done.') }; $('dCase').onclick = ui.cases;
$('up').onclick = quit;
addEventListener('pagehide', () => { if (V && !local && kind === 'bots') try { fetch(cfg.url + '/functions/v1/poker', { method: 'POST', keepalive: true, headers: HEAD, body: JSON.stringify({ op: 'leave', kind, code: me.code }) }) } catch (e) { } });
// money a buddy sent: checked now and then, and shown once
let inboxT; async function inbox() { clearTimeout(inboxT); inboxT = setTimeout(inbox, 20000); if (local || !me || document.hidden) return; try { const l = await rpc('poker_inbox', { p_code: me.code }); if (!l || !l.length) return; const t = l.reduce((a, x) => a + x.amount, 0), who = [...new Set(l.map(x => x.from))].join(' & '); toast(who + ' sent you ' + usd(t) + '! 💸'); ui.celebrate(); if ($('room').hidden) refresh() } catch (e) { } }
setTimeout(inbox, 2500); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(inbox, 800) });
let toastT; function toast(m, btn, fn) { const t = $('toast'); clearTimeout(toastT); t.hidden = !m; if (!m) return; t.textContent = m; if (btn) { const b = el('button', '', btn); b.type = 'button'; b.onclick = () => { t.hidden = true; fn() }; t.append(b) } toastT = setTimeout(() => t.hidden = true, btn ? 12000 : 3500) }
for (const [id, k] of [['mus', 'music'], ['snd', 'sound']]) { const b = $(id), ui = () => { b.classList.toggle('off', !snd.on[k]); b.setAttribute('aria-pressed', snd.on[k]) }; b.onclick = () => { snd.toggle(k); ui() }; ui() }
function buzz(p) { if (navigator.vibrate) try { navigator.vibrate(p) } catch (e) { } }
let lastN = 0; setInterval(() => { // the last ten seconds of your turn get loud
  const mineNow = kind === 'real' && !local && V && V.legal && S && S.t === V.me && !$('play').hidden && !$('room').hidden && !sending, ms = mineNow ? S.dl - Date.now() - skew : 99999, n = Math.max(0, Math.ceil(ms / 1000)), hot = n <= 8;
  $('room').classList.toggle('panic', hot); $('room').classList.toggle('last', n <= 5); $('count').hidden = !hot; if (!hot) { lastN = 0; return }
  $('count').style.setProperty('--w', Math.max(0, ms / 80) + '%'); if (n === lastN) return; lastN = n; $('count').textContent = n ? 'Your turn! ' + n : "Time's up"; if (n) { snd.alarm(n); buzz(n <= 3 ? [120, 60, 120, 60, 120] : n <= 5 ? [150, 80, 150] : n === 8 ? [200, 80, 200] : 90) }
}, 100);
setInterval(() => { if (!V || !S || S.t < 0 || $('room').hidden) return; seats[S.t].e.style.setProperty('--p', kind === 'real' ? Math.max(0, Math.min(1, (S.dl - Date.now() - skew) / TURN_MS)) : 1) }, 100);
setInterval(() => { if (!document.hidden) refresh() }, 12000); refresh();
