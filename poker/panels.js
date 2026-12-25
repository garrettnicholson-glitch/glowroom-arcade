// Everything that slides over the table: bank machine, bar, card guard case, login treats and the hand chart.
import { ITEMS, GUARDS, PAN, TICKET, level } from './goods.js';
import { rank, equity } from './engine.js';
const $ = id => document.getElementById(id), usd = n => '$' + Number(n).toLocaleString('en-US'), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e };
const btn = (c, x, fn) => { const b = el('button', c, x); b.type = 'button'; b.onclick = fn; return b };
const JOINT = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M12 47 46 21l5 6-35 25q-5 2-4-5z" fill="#fff8e6" stroke="#b9a98a" stroke-width="1.5"/><path d="M12 47l8-6 4 6-8 5q-5 2-4-5z" fill="#d9b46a"/><path d="M46 21l4-3q5 2 5 6l-4 3z" fill="#ff5a1a"/><path d="M50 18q5 1 5 6" fill="none" stroke="#ffe14a" stroke-width="2.5"/><path class="smk" d="M54 15q-6-4 0-8t-1-7" fill="none" stroke="#dfe8ee" stroke-width="3" stroke-linecap="round"/></svg>';
export const picture = key => { const e = el('span', 'pic'); if (ITEMS[key].i === 'joint') e.innerHTML = JOINT; else e.textContent = ITEMS[key].i; return e };
// an emote floats up from the seat that sent it
export function slide(stage, from, to, key, done) { // slides an order down the bar from one seat to another
  const at = s => [s.offsetLeft + s.offsetWidth / 2, s.offsetTop + s.offsetHeight / 2], [x1, y1] = at(from), [x2, y2] = at(to), e = el('div', 'slideby'); e.append(picture(key)); stage.append(e);
  const a = e.animate([{ transform: `translate(${x1}px,${y1}px) translate(-50%,-50%) scale(.6)` }, { transform: `translate(${(x1 + x2) / 2}px,${(y1 + y2) / 2 - 40}px) translate(-50%,-50%) scale(1.5) rotate(10deg)`, offset: .55 }, { transform: `translate(${x2}px,${y2}px) translate(-50%,-50%) scale(1)` }], { duration: 850, easing: 'cubic-bezier(.4,0,.3,1)' });
  const end = () => { e.remove(); done() }; a.onfinish = end; a.oncancel = () => e.remove();
}
export function float(seat, key) {
  const e = el('div', 'float' + (key === 'joint' ? ' smoke' : '')); e.append(picture(key)); e.style.setProperty('--dx', (Math.random() * 50 - 25) + 'px'); seat.append(e); setTimeout(() => e.remove(), 2800);
}
const when = s => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? h + 'h ' + String(m).padStart(2, '0') + 'm' : m ? m + 'm ' + String(s % 60).padStart(2, '0') + 's' : s + 's' };

export function makePanels(app) { // app: { prof, money, online, seat, kind, call(q), reward(what), celebrate }
  const dlg = $('sheet'), body = $('sheetB'); let show = null, tick = 0;
  function open(title, draw) { $('sheetT').textContent = title; show = draw; draw(); if (!dlg.open) dlg.showModal(); clearInterval(tick); tick = setInterval(() => show && show.live && show.live(), 1000) }
  function close() { if (dlg.open) dlg.close() } dlg.onclose = () => { show = null; clearInterval(tick) }; $('sheetX').onclick = close; dlg.onclick = e => { if (e.target === dlg) close() };
  const note = (t, bad) => { const n = body.querySelector('.note'); if (n) { n.textContent = t; n.classList.toggle('bad', !!bad) } };
  const run = async (fn, b) => { if (b) b.disabled = true; try { await fn() } catch (e) { note(e.message, true) } if (b) b.disabled = false };

  function atm() {
    open('Bank machine', () => {
      const s = app.seat(), p = app.prof(), money = app.money(); body.textContent = ''; const scr = el('div', 'atm'); body.append(scr);
      if (app.kind() === 'bots') { scr.append(el('p', 'big', 'House credit'), el('p', '', 'Nothing comes out of your bankroll here. The house tops your chips back up to $200.')); body.append(btn('go2', 'Top me up', e => run(async () => { await app.call({ op: 'atm' }); close() }, e.target))) }
      else {
        const room = Math.max(0, money - (s ? s.st + s.bt + (s.add || 0) : 0)); scr.append(el('p', '', 'Left in your bankroll'), el('p', 'big', usd(room)), el('p', '', 'Service charge: your dignity.'));
        const g = el('div', 'cash'); const opts = [...new Set([200, 500, 1000].filter(v => v < room))]; for (const v of opts) g.append(btn('', usd(v), e => take(v, e.target))); if (room >= 1) g.append(btn('', 'All of it', e => take(room, e.target))); body.append(g);
        if (money < 50) body.append(btn('go2', p.atm_in > 0 ? 'Spot me again in ' + when(p.atm_in) : 'Spot me $200', e => run(async () => { await app.reward('atm'); await app.call({ op: 'atm', amount: 200 }); close() }, e.target)));
      }
      if (app.online()) body.append(btn('link', '💸 Send money to a broke buddy', send));
      body.append(el('p', 'note', app.playing() ? "You're in a hand, so the chips land when the next one is dealt." : ''));
    });
    const take = (v, b) => run(async () => { await app.call({ op: 'atm', amount: v }); close() }, b);
  }
  function send() { // a buddy under $100 gets money straight out of your bankroll
    let list = null, msg = '', bad = false;
    function draw() {
      body.textContent = ''; const have = app.free();
      body.append(el('p', 'sub', 'Anybody under $100 shows up here. It comes out of your bankroll' + (have < app.money() ? ' (not the chips on the table)' : '') + '. You can send ' + usd(have) + '.'));
      if (!list) body.append(el('p', 'sub', 'Checking who is broke…')); else if (!list.length) body.append(el('p', 'sub', 'Nobody is broke right now. Check back after somebody gets cleaned out.'));
      else for (const p of list) { const row = el('div', 'buddy'), g = el('div', 'cash'); row.append(el('b', '', p.name), el('span', '', 'has ' + usd(p.money))); for (const v of [50, 100, 250]) { const b = btn('', usd(v), () => go(p, v, b)); b.disabled = v > have; g.append(b) } row.append(g); body.append(row) }
      const n = el('p', 'note', msg); n.classList.toggle('bad', bad); body.append(n);
    }
    const load = async () => { try { list = await app.rpc('poker_broke', { p_code: app.code() }) } catch (e) { list = []; msg = 'No signal. Try again in a bit.'; bad = true } if (show === draw) draw() };
    const go = (p, v, b) => { if (!confirm('Send ' + usd(v) + ' to ' + p.name + '?')) return; run(async () => { const r = await app.rpc('poker_send', { p_code: app.code(), p_to: p.id, p_amount: v }); if (r.say) throw new Error(r.say); app.sent(r); msg = 'Sent ' + usd(v) + ' to ' + r.to + '. They have ' + usd(r.their) + ' now.'; bad = false; list = null; if (show === draw) draw(); load() }, b) };
    open('Send money', draw); load();
  }
  function bar(to) { // `to` is who it's for: a seat number, 'all', or nobody (yourself)
    open('The bar', function draw() {
      body.textContent = ''; const who = app.others(); if (to !== 'all' && !who.some(w => w.i === to)) to = undefined;
      const f = el('div', 'for'); f.setAttribute('role', 'group'); f.setAttribute('aria-label', 'Who is it for?'); const pick = (v, t, pic) => { const b = btn(v === to ? 'on' : '', '', () => { to = v; draw() }); b.setAttribute('aria-pressed', v === to); const p = el('span', 'mug'); if (pic) p.innerHTML = pic; else p.textContent = v === 'all' ? '🍻' : '🙋'; b.append(p, el('span', '', t)); f.append(b) };
      pick(undefined, 'Me'); for (const w of who) pick(w.i, w.n, w.pic); if (who.length) pick('all', 'Whole table');
      const t = who.find(w => w.i === to), tab = (app.prof().stats || {}).bought || 0; body.append(f, el('p', 'sub', (to === 'all' ? 'A round for the whole table.' : t ? 'Send one to ' + t.n + '.' : 'Get yourself something, or tap somebody to buy for them.') + (tab ? ' You have bought ' + tab + ' so far.' : ''))); const a = el('div', 'menu'), b = el('div', 'faces');
      for (const k in ITEMS) { const it = ITEMS[k], x = btn('', '', () => { app.call({ op: 'emote', e: k, to }).catch(e => app.toast(e.message)); close() }); x.append(picture(k)); if (it.hold) { x.append(el('span', '', it.n)); a.append(x) } else { x.setAttribute('aria-label', it.n); b.append(x) } }
      body.append(a, b);
    });
  }
  function cases() {
    open('Card guards', function draw() {
      const p = app.prof(); body.textContent = ''; body.append(el('p', 'sub', 'Win one, then tap it to put it on your cards. You are level ' + level(p) + '.')); const g = el('div', 'case');
      for (const [id, pic, name, how, have, need] of GUARDS) {
        const n = Math.min(need, have(p)), got = n >= need, on = p.guard === id, b = btn('cell' + (got ? ' got' : '') + (on ? ' on' : ''), '', () => got ? run(async () => { await app.call({ op: 'guard', guard: on ? null : id }); draw() }) : note(name + ': ' + how.charAt(0).toLowerCase() + how.slice(1) + '. ' + (need > 1 ? 'You are at ' + (id === 'crown' ? usd(n) : n) + '.' : 'Not yet.')));
        b.append(el('span', 'fig', pic), el('b', '', name), el('small', '', on ? 'On your cards' : got ? 'Tap to use' : how)); if (!got && need > 1) { const m = el('i', 'bar'); m.style.setProperty('--w', n / need * 100 + '%'); b.append(m) } g.append(b);
      }
      body.append(el('p', 'note', ''), g);
    });
  }
  let base = 0; const left = k => { const p = app.prof(); return Math.max(0, (p[k] || 0) - (Date.now() - base) / 1000) };
  function treats() {
    let msg = '';
    const draw = () => {
      const p = app.prof(), ready = left('pan_in') <= 0; body.textContent = ''; body.append(el('p', 'sub', "Mama Groove's special brownies. One piece every 8 hours, cash baked into each. Finish the pan and the golden ticket is yours."));
      const pan = el('div', 'pan' + (ready ? ' ready' : '')); pan.append(el('div', 'tix', usd(TICKET))); for (let i = 0; i < PAN; i++) pan.append(el('span', i < p.pan ? 'gone' : 'piece')); body.append(pan);
      const b = btn('go2', '', () => run(async () => { const r = await app.reward('brownie'); msg = r.ticket ? 'Golden ticket! ' + usd(r.got) + ' and a new card guard.' : 'You found ' + usd(r.got) + ' in it.'; app.celebrate(); draw() }, b)); body.append(b);
      const live = () => { const r = left('pan_in'); b.disabled = r > 0; b.textContent = r > 0 ? 'Next piece in ' + when(r) : 'Eat a piece' }; live(); draw.live = live;
      if (p.gift) { const g = btn('go2 xmas', 'Open today’s stocking 🎄', () => run(async () => { const r = await app.reward('gift'); msg = 'Santa left you ' + usd(r.got) + '.'; app.celebrate(); draw() }, g)); body.append(g) }
      if (p.money < 50 && left('atm_in') <= 0) { const g = btn('go2', 'Cleaned out? Spot me $200', () => run(async () => { const r = await app.reward('atm'); msg = usd(r.got) + '. Try to make it last.'; draw() }, g)); body.append(g) }
      body.append(el('p', 'note', msg));
    };
    open('Welcome back', draw);
  }
  const ready = () => { const p = app.prof(); return app.online() && !!p && (left('pan_in') <= 0 || !!p.gift) };

  // the hand chart down the side, with your hand lit and your odds
  const rail = $('rail'), list = $('ranks'); const RANKS = ['Royal flush', 'Straight flush', 'Four of a kind', 'Full house', 'Flush', 'Straight', 'Three of a kind', 'Two pair', 'One pair', 'High card']; RANKS.forEach(r => list.append(el('li', '', r)));
  let key = ''; function chart(mine, board, opp) {
    let at = -1, odds = null; if (mine && mine.length) { if (board.length) { const v = rank(mine.concat(board)), c = Math.floor(v / 371293); at = c === 8 && Math.floor(v / 28561) % 13 === 12 ? 0 : 9 - c } else at = mine[0] >> 2 === mine[1] >> 2 ? 8 : 9 }
    [...list.children].forEach((l, i) => l.classList.toggle('on', i === at)); const k = [mine, board, opp].join('|'); if (rail.hidden || k === key && at >= 0) return; key = k;
    if (at >= 0 && opp > 0) odds = Math.round(equity(mine, board, opp, 500) * 100); $('odds').textContent = odds == null ? '' : odds + '% to win'; $('meter').style.setProperty('--w', (odds || 0) + '%');
  }
  const pref = () => { try { return localStorage.getItem('glow-poker-rail') } catch (e) { return null } };
  function railSet(on, save) { rail.hidden = !on; $('bHands').setAttribute('aria-pressed', on); key = ''; if (save) try { localStorage.setItem('glow-poker-rail', on ? '1' : '0') } catch (e) { } }
  railSet(pref() ? pref() === '1' : innerWidth >= 1250);
  return { atm, send, bar, cases, treats, close, sheet: (t, draw) => open(t, () => draw(body)), chart, ready, synced() { base = Date.now(); if (show && show.live) show.live() }, rail: () => railSet(rail.hidden, true), get open() { return dlg.open } };
}
