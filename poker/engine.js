// Texas Hold'em rules for the Glowroom poker table. Pure logic: no network, no screen.
// The same file runs on the server (every real game) and in the browser (no-signal practice).
import { ITEMS } from './goods.js';
export const RULES = { bonus: 0 }; // 0 is off. Set to 8 and about one hand in 8 at the real-people table gets extra cash from the house
export const SB = 5, BB = 10, SEATS = 6, TURN_MS = 20000, NEXT_MS = 7500, AWAY_MS = 45000, HOUSE = 200, MAXBUY = 1000;
const RN = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jack', 'Queen', 'King', 'Ace'];
const plural = r => (r === 4 ? '6es' : RN[r] + 's').replace('6es', '6s');
export const BOTS = [
  { name: 'Disco Dale', look: 0, loose: .75, aggr: .35 }, { name: 'Mama Groove', look: 1, loose: .35, aggr: .75 },
  { name: 'Velvet Vera', look: 2, loose: .25, aggr: .4 }, { name: 'Big Toe Joe', look: 3, loose: .9, aggr: .6 },
  { name: 'Sideburn Sid', look: 4, loose: .5, aggr: .9 }, { name: 'Platform Pam', look: 5, loose: .55, aggr: .5 },
  { name: 'Shaggy Carl', look: 6, loose: .8, aggr: .2 }, { name: 'Lava Lou', look: 7, loose: .4, aggr: .6 }];
// secure random whole number from 0 to n-1, with no bias
export function rint(n) { const a = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n; do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n }

// ---------- hand ranking: card = rank*4+suit, rank 0 is a two and 12 is an ace ----------
const straight = m => { for (let h = 12; h >= 4; h--) if (((m >> (h - 4)) & 31) === 31) return h; return (m & 0x100F) === 0x100F ? 3 : -1 };
export function rank(cs) {
  const n = new Array(13).fill(0), sm = [0, 0, 0, 0], sc = [0, 0, 0, 0]; let m = 0;
  for (const c of cs) { const r = c >> 2, s = c & 3; n[r]++; m |= 1 << r; sm[s] |= 1 << r; sc[s]++ }
  const pack = (cat, a) => { let v = cat; for (let i = 0; i < 5; i++) v = v * 13 + (a[i] || 0); return v };
  const top = (mask, k, skip = []) => { const o = []; for (let r = 12; r >= 0 && o.length < k; r--) if (mask >> r & 1 && !skip.includes(r)) o.push(r); return o };
  const f = sc.findIndex(x => x >= 5);
  if (f >= 0) { const h = straight(sm[f]); if (h >= 0) return pack(8, [h]) }
  const q = [], t = [], p = [];
  for (let r = 12; r >= 0; r--) { if (n[r] === 4) q.push(r); else if (n[r] === 3) t.push(r); else if (n[r] === 2) p.push(r) }
  if (q.length) return pack(7, [q[0], ...top(m, 1, [q[0]])]);
  if (t.length && (t.length > 1 || p.length)) return pack(6, [t[0], Math.max(t.length > 1 ? t[1] : -1, p.length ? p[0] : -1)]);
  if (f >= 0) return pack(5, top(sm[f], 5));
  const st = straight(m); if (st >= 0) return pack(4, [st]);
  if (t.length) return pack(3, [t[0], ...top(m, 2, t)]);
  if (p.length > 1) return pack(2, [p[0], p[1], ...top(m, 1, [p[0], p[1]])]);
  if (p.length) return pack(1, [p[0], ...top(m, 3, p)]);
  return pack(0, top(m, 5));
}
export function handName(v) {
  const a = []; for (let i = 0; i < 5; i++) { a.unshift(v % 13); v = Math.floor(v / 13) }
  return [() => RN[a[0]] + ' high', () => 'Pair of ' + plural(a[0]), () => 'Two pair, ' + plural(a[0]) + ' and ' + plural(a[1]), () => 'Three ' + plural(a[0]),
    () => 'Straight to the ' + RN[a[0]], () => 'Flush, ' + RN[a[0]] + ' high', () => 'Full house, ' + plural(a[0]) + ' over ' + plural(a[1]), () => 'Four ' + plural(a[0]),
    () => a[0] === 12 ? 'Royal flush' : 'Straight flush'][v]();
}
export function bestFive(cs) { // the five cards that make the hand, for lighting them up
  const want = rank(cs); const n = cs.length;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const five = cs.filter((_, i) => i !== a && i !== b); if (n === 7 && rank(five) === want) return five }
  return cs.slice();
}

// ---------- table ----------
export const newTable = kind => ({ kind, n: 0, k: 0, seq: 0, phase: 'idle', seats: Array(SEATS).fill(null), board: [], deck: [], btn: -1, turn: -1, deadline: 0, cur: 0, minRaise: BB, raises: 0, nextAt: 0, frames: [], deltas: [] });
const playing = s => s.phase !== 'idle' && s.phase !== 'done';
const live = x => x && x.in && !x.folded, can = x => live(x) && !x.allin;
const nxt = (s, i, ok) => { for (let d = 1; d <= SEATS; d++) { const j = (i + d + SEATS) % SEATS; if (ok(s.seats[j])) return j } return -1 };
const pot = s => s.seats.reduce((t, x) => t + (x && x.in ? x.total : 0), 0) + (s.orphan || 0);
function snap(s) {
  return { n: s.n, p: s.phase, b: s.board.slice(), pot: s.phase === 'done' ? 0 : pot(s), btn: s.btn, bo: s.bonus || 0, t: s.turn, dl: s.deadline, cur: s.cur,
    seats: s.seats.map(x => x && { n: x.name, l: x.look, bot: !!x.bot, st: x.stack, bt: x.bet, in: !!x.in, f: !!x.folded, a: !!x.allin, gone: !!x.gone, g: x.guard || null, it: x.item && s.n - x.itemN < 6 ? x.item : null, add: x.add || 0, sk: x.streak || 0, c: x.show ? x.cards : null }) };
}
function emit(s, e) { s.frames.push({ q: ++s.seq, e, s: snap(s) }); if (s.frames.length > 90) s.frames.splice(0, s.frames.length - 90) }

export function sit(s, p, now) {
  const had = s.seats.findIndex(x => x && x.pid && x.pid === p.pid);
  if (had >= 0) { s.seats[had].gone = false; s.seats[had].idle = 0; return had }
  const order = [0, 3, 1, 4, 2, 5], i = order.find(j => !s.seats[j]);
  if (i === undefined) return -1;
  s.seats[i] = { pid: p.pid || null, name: p.name, look: p.look, guard: p.guard || null, bot: p.bot || null, stack: p.stack, bet: 0, total: 0, in: false, cards: [], idle: 0 };
  emit(s, { t: 'sit', i });
  if (s.kind === 'real' && s.phase === 'idle') s.nextAt = now + 3000;
  return i;
}
export function fillBots(s, want) {
  while (s.seats.filter(x => x && x.bot).length < want) {
    const used = s.seats.filter(x => x && x.bot).map(x => x.name), free = BOTS.filter(b => !used.includes(b.name));
    const b = free[rint(free.length)]; if (sit(s, { name: b.name, look: b.look, bot: { loose: b.loose, aggr: b.aggr }, stack: HOUSE }, 0) < 0) return;
  }
}
export function leave(s, i, now) {
  const x = s.seats[i]; if (!x) return;
  if (playing(s) && live(x)) { x.gone = true; if (s.turn === i) act(s, i, 'fold', 0, now) }
  else drop(s, i);
}
function drop(s, i) { // a folded player's chips stay in the pot after they get up
  const x = s.seats[i]; if (playing(s) && x.in && x.total) { s.orphan = (s.orphan || 0) + x.total; (s.orphans = s.orphans || []).push(x.total); s.deltas.push({ pid: x.pid, d: x.stack - x.start }) }
  s.seats[i] = null; emit(s, { t: 'left', i }); if (!s.seats.some(y => y && y.pid)) s.chat = []; // empty table, clean slate
}
function clean(s) { for (let i = 0; i < SEATS; i++) { const x = s.seats[i]; if (x && (x.gone || (x.stack < 1 && !x.add)) && !(x.pid && s.kind === 'bots')) drop(s, i) } }

export function startHand(s, now) {
  if (playing(s)) return false;
  clean(s);
  for (const x of s.seats) if (x && x.add) { x.stack += x.add; x.add = 0 } // trips to the bank machine land between hands
  if (s.kind === 'bots') {
    for (const x of s.seats) if (x && (x.stack < BB * 4 || x.stack > HOUSE * 2)) x.stack = HOUSE; // the house tops up short stacks and banks tall ones
    fillBots(s, 4);
  }
  const ready = s.seats.filter(Boolean).length;
  s.board = []; s.orphan = 0; s.orphans = [];
  if (ready < 2) { if (s.phase !== 'idle') { s.phase = 'idle'; s.turn = -1; for (const x of s.seats) if (x) { x.in = false; x.show = false; x.bet = x.total = 0 } emit(s, { t: 'wait' }) } return false }
  s.n++; s.frames = s.frames.slice(-25);
  const d = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = rint(i + 1);[d[i], d[j]] = [d[j], d[i]] } s.deck = d;
  for (const x of s.seats) if (x) Object.assign(x, { in: true, bet: 0, total: 0, folded: false, allin: false, acted: false, show: false, start: x.stack, cards: [d.pop(), d.pop()] });
  s.btn = nxt(s, s.btn, Boolean);
  const sb = ready === 2 ? s.btn : nxt(s, s.btn, Boolean), bb = nxt(s, sb, Boolean);
  s.phase = 'pre'; s.cur = BB; s.minRaise = BB; s.raises = 0; s.turn = -1; s.drama = 0;
  if (s.kind === 'real') { if (s.bonus) s.bonus = Math.min(200, s.bonus + 25); else if (RULES.bonus && rint(RULES.bonus) === 0) s.bonus = 50 } // nobody claimed it? it grows
  put(s.seats[sb], SB); put(s.seats[bb], BB);
  emit(s, { t: 'deal', sb, bb });
  advance(s, bb, now); return true;
}
function put(x, n) { n = Math.min(n, x.stack); x.stack -= n; x.bet += n; x.total += n; if (!x.stack) x.allin = true; return n }
function advance(s, from, now) {
  const L = s.seats.filter(live); s.turn = -1;
  if (L.length === 1) return settle(s, now);
  const C = L.filter(can);
  const owes = x => C.length === 1 ? x.bet < Math.max(0, ...L.filter(y => y !== x).map(y => y.bet)) : (!x.acted || x.bet < s.cur);
  const i = nxt(s, from, x => can(x) && owes(x));
  if (i < 0) return street(s, now);
  s.turn = i; s.k++; s.deadline = now + TURN_MS; emit(s, { t: 'turn', i });
}
function street(s, now) {
  const C = s.seats.filter(can);
  for (const x of s.seats) if (x) { x.bet = 0; x.acted = false }
  s.cur = 0; s.minRaise = BB; s.raises = 0;
  if (C.length <= 1 && s.seats.some(x => live(x) && !x.show)) { for (const x of s.seats) if (live(x)) x.show = true; emit(s, { t: 'reveal' }); s.drama = 2000 }
  if (s.phase === 'river') return settle(s, now);
  s.phase = { pre: 'flop', flop: 'turn', turn: 'river' }[s.phase];
  s.deck.pop(); for (let i = s.phase === 'flop' ? 3 : 1; i--;) s.board.push(s.deck.pop());
  emit(s, { t: 'street', p: s.phase }); if (C.length <= 1) s.drama = (s.drama || 0) + 2300; // an all in is shown slowly, so the next hand waits for it
  if (C.length <= 1) return street(s, now);
  advance(s, s.btn, now);
}
export function legal(s, i) {
  const x = s.seats[i]; if (s.turn !== i || !x) return null;
  const max = x.bet + x.stack, others = s.seats.some((y, j) => j !== i && can(y));
  return { owe: Math.min(x.stack, Math.max(0, s.cur - x.bet)), raise: (!x.acted || s.cur - x.at >= s.minRaise) && max > s.cur && others, min: Math.min(max, s.cur + s.minRaise), max, bet: x.bet };
}
export function act(s, i, type, amt, now) {
  const L = legal(s, i); if (!L) return 'It is not your turn.';
  const x = s.seats[i]; let e;
  if (type === 'fold') { x.folded = true; e = { t: 'act', i, a: 'fold' } }
  else if (type === 'call') { const p = put(x, L.owe); e = { t: 'act', i, a: p ? 'call' : 'check', v: p } }
  else if (type === 'raise') {
    if (!L.raise) return 'You can only call or fold here.';
    let to = Math.floor(Number(amt)); if (!Number.isFinite(to)) return 'That is not a bet.';
    to = Math.min(to, L.max); if (to < L.min) return 'The smallest raise is to $' + L.min + '.';
    const open = s.cur === 0;
    if (to - s.cur >= s.minRaise) { s.minRaise = to - s.cur; for (const y of s.seats) if (y && y !== x) y.acted = false }
    put(x, to - x.bet); s.cur = to; s.raises++; e = { t: 'act', i, a: open ? 'bet' : 'raise', v: to };
  } else return 'Unknown move.';
  x.acted = true; x.at = s.cur; s.turn = -1; // `at`: the bet this player last answered. Short all ins only reopen raising once they add up to a full raise.
  if (x.allin && type !== 'fold') e.allin = true;
  emit(s, e); advance(s, i, now); return null;
}
// the bank machine: moves more of your own bankroll onto the table. `cash` is everything the player owns.
export function atm(s, i, amt, cash, now) {
  const x = s.seats[i], inHand = playing(s) && x.in;
  if (s.kind === 'bots') { if (x.stack + (x.add || 0) >= HOUSE) return 'The house only covers you up to $' + HOUSE + '.'; amt = HOUSE - x.stack - (x.add || 0) }
  else { const room = cash - (inHand ? x.start : x.stack) - (x.add || 0); if (room < 1) return 'Your whole bankroll is already on the table.'; amt = Math.min(room, Math.floor(Number(amt)) || 0); if (amt < 1) return 'Pick an amount.' }
  if (inHand) x.add = (x.add || 0) + amt; else { x.stack += amt; if (s.phase === 'idle') s.nextAt = Math.max(s.nextAt, now + 2000) }
  emit(s, { t: 'atm', i, v: amt, later: inHand }); return null;
}
// `to` is a seat number, 'all' for a round, or nothing for yourself
export function emote(s, i, key, now, to) {
  const x = s.seats[i], it = Object.hasOwn(ITEMS, key) && ITEMS[key]; if (!it) return 'They are out of that.';
  if (now - (x.emAt || 0) < 1200) return null; x.emAt = now;
  if (to === i) to = undefined;
  if (to !== undefined && to !== 'all' && !(Number.isInteger(to) && s.seats[to])) return 'They just got up.';
  const order = (j, to) => { // seat j orders, for itself or for somebody else
    const get = to === 'all' ? s.seats.map((y, k) => k).filter(k => s.seats[k]) : [to === undefined ? j : to];
    if (it.hold) for (const k of get) { s.seats[k].item = key; s.seats[k].itemN = s.n }
    emit(s, to === undefined ? { t: 'emote', i: j, e: key } : { t: 'emote', i: j, e: key, to });
  };
  order(i, to); if (it.hold && x.pid) s.deltas.push({ pid: x.pid, d: 0, x: true, s: to === undefined ? { drink: 1 } : { drink: 1, bought: to === 'all' ? Math.max(1, s.seats.filter(Boolean).length - 1) : 1 } });
  if (Number.isInteger(to) && s.seats[to].bot) { if (rint(10) < 6) order(to, i); return null } // computers usually get you back
  if (s.kind === 'bots' && it.hold) { const b = s.seats.map((y, j) => j).filter(j => s.seats[j] && s.seats[j].bot); if (b.length && rint(10) < 6) { order(b[rint(b.length)]) } }
  return null;
}
// written messages. No word filter on purpose: it's a table of friends.
const BACK = ['Big talk for a short stack.', 'Shut up and deal.', 'My grandma bluffs better.', 'Say it with chips.', 'I can hear you sweating.', 'You gonna bet or write a book?', 'That hurts. Call.', 'Buy me a beer and say that again.', 'Cool story. Raise.', "You're scaring the disco ball."];
export function chat(s, i, text, now) {
  const x = s.seats[i], m = String(text).replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, c => c === '\u200d' ? c : ' ').replace(/\s+/g, ' ').trim().slice(0, 140); if (!m) return 'Type something first.';
  if (now - (x.chAt || 0) < 700) return 'Slow down a second.'; x.chAt = now;
  const add = (j, m) => { (s.chat = s.chat || []).push({ q: ++s.seq, i: j, n: s.seats[j].name, m }); if (s.chat.length > 40) s.chat.shift() };
  add(i, m); if (s.kind === 'bots' && rint(10) < 6) { const b = s.seats.map((y, j) => j).filter(j => s.seats[j] && s.seats[j].bot); if (b.length) add(b[rint(b.length)], BACK[rint(BACK.length)]) }
  return null;
}
function settle(s, now) {
  const L = s.seats.map((x, i) => ({ x, i })).filter(o => live(o.x)), solo = L.length === 1, wins = {}, names = {};
  const paid = s.seats.filter(x => x && x.in).map(x => x.total).concat(s.orphans || []);
  if (!solo) for (const o of L) { o.x.show = true; o.v = rank(o.x.cards.concat(s.board)) } else L[0].v = 0;
  let main = null; const levels = [...new Set(L.map(o => o.x.total))].sort((a, b) => a - b), topLevel = levels[levels.length - 1]; let prev = 0;
  for (const lv of levels) {
    let amt = paid.reduce((t, p) => t + Math.min(p, lv) - Math.min(p, prev), 0);
    if (lv === topLevel) amt += paid.reduce((t, p) => t + Math.max(0, p - lv), 0);
    const elig = L.filter(o => o.x.total >= lv), givers = paid.filter(p => p > prev).length;
    prev = lv;
    if (givers === 1) { elig[0].x.stack += amt; elig[0].x.total -= amt; continue } // nobody matched this part: straight back
    const best = Math.max(...elig.map(o => o.v)), w = elig.filter(o => o.v === best).sort((a, b) => (a.i - s.btn - 1 + 2 * SEATS) % SEATS - (b.i - s.btn - 1 + 2 * SEATS) % SEATS);
    if (!main) main = w;
    const each = Math.floor(amt / w.length); let odd = amt - each * w.length;
    for (const o of w) { const get = each + (odd-- > 0 ? 1 : 0); o.x.stack += get; wins[o.i] = (wins[o.i] || 0) + get; names[o.i] = solo ? '' : handName(o.v) }
  }
  let bo = 0; if (s.bonus && s.board.length && main) { // the house bonus goes to the best hand once there's been a flop
    bo = s.bonus; s.bonus = 0; const each = Math.floor(bo / main.length); let odd = bo - each * main.length; for (const o of main) { const get = each + (odd-- > 0 ? 1 : 0); o.x.stack += get; wins[o.i] += get }
  }
  for (let i = 0; i < SEATS; i++) { const x = s.seats[i]; if (x && x.in) x.streak = wins[i] ? (x.streak || 0) + 1 : 0 }
  s.phase = 'done'; s.turn = -1; s.nextAt = now + NEXT_MS + (s.drama || 0); s.deck = [];
  for (const x of s.seats) if (x && x.in && x.pid) { // against the computers you only ever win; at the real table it counts both ways
    const net = x.stack - x.start; const i = s.seats.indexOf(x), o = wins[i] && L.find(o => o.i === i), cat = o && !solo ? Math.floor(o.v / 371293) : -1, st = {}; // 371293 = 13^5
    if (o) { st.win = 1; if (s.kind === 'real') st.rwin = 1; if (x.allin && !solo) st.allin = 1; if (cat === 6) st.boat = 1; if (cat >= 7) st.quad = 1 }
    if (new Date(now).getUTCMonth() === 11) st.snow = 1;
    s.deltas.push({ pid: x.pid, d: s.kind === 'bots' ? Math.max(0, net) : net, s: st });
  }
  for (const x of s.seats) if (x) x.bet = 0;
  emit(s, { t: 'win', bo, w: Object.keys(wins).map(i => ({ i: +i, v: wins[i], h: names[i], c: solo ? [] : bestFive(s.seats[i].cards.concat(s.board)) })) });
}

// ---------- the computer players ----------
export function equity(cards, board, opp, sims) {
  const seen = new Set(cards.concat(board)), rest = []; for (let c = 0; c < 52; c++) if (!seen.has(c)) rest.push(c);
  let w = 0; const need = 5 - board.length;
  for (let k = 0; k < sims; k++) {
    const m = need + opp * 2; for (let i = 0; i < m; i++) { const j = i + Math.floor(Math.random() * (rest.length - i));[rest[i], rest[j]] = [rest[j], rest[i]] }
    const b = board.concat(rest.slice(0, need)), me = rank(cards.concat(b)); let tie = 1, lost = false;
    for (let o = 0; o < opp && !lost; o++) { const v = rank([rest[need + o * 2], rest[need + o * 2 + 1], ...b]); if (v > me) lost = true; else if (v === me) tie++ }
    if (!lost) w += 1 / tie;
  }
  return w / sims;
}
export function botMove(s, i) {
  const x = s.seats[i], L = legal(s, i), { loose, aggr } = x.bot, opp = s.seats.filter(y => live(y) && y !== x).length;
  const eq = equity(x.cards, s.board, opp, 110), str = eq * (opp + 1), P = pot(s), r = Math.random();
  const size = f => { let to = s.cur + Math.round(P * f / 5) * 5; to = Math.max(L.min, Math.min(L.max, to)); return to > L.max * .8 ? L.max : to };
  if (!L.owe) return L.raise && (str > 1.65 - aggr * .35 ? r < .75 : r < aggr * .16) ? ['raise', size(.4 + Math.random() * .5)] : ['call', 0];
  if (L.raise && s.raises < 3 && str > 1.95 - aggr * .25 && r < .35 + aggr * .4) return ['raise', size(.6 + Math.random() * .6)];
  const odds = L.owe / (P + L.owe), big = L.owe > x.stack * .4 ? .07 : 0;
  if (eq > odds + .05 - loose * .07 + big) return ['call', 0];
  if (s.phase === 'pre' && L.owe <= BB && r < loose) return ['call', 0];
  return ['fold', 0];
}

// moves the table along as far as it can go without a person: computers, timeouts, people who left, the next hand
export function tick(s, now, seen) {
  if (s.kind === 'real') for (const x of s.seats) if (x && x.pid && now - (seen[x.pid] || 0) > AWAY_MS) x.gone = true;
  for (let guard = 0; guard < 200; guard++) {
    if (playing(s)) {
      const i = s.turn, x = s.seats[i]; if (!x) return;
      if (x.bot) { const [a, v] = botMove(s, i); if (act(s, i, a, v, now)) act(s, i, 'call', 0, now) }
      else if (x.gone) act(s, i, 'fold', 0, now);
      else if (s.kind === 'real' && now > s.deadline) { if (++x.idle >= 3) x.gone = true; act(s, i, legal(s, i).owe ? 'fold' : 'call', 0, now) }
      else return;
    } else {
      if (s.kind !== 'real' || now < s.nextAt) return;
      if (s.phase === 'idle') clean(s);
      if (!startHand(s, now)) return;
    }
  }
}
// what one player is allowed to see: their own two cards, never the deck or anyone else's
export function view(s, pid, since, all) { // all: just sat down, so send the recent messages too
  const me = s.seats.findIndex(x => x && x.pid === pid), x = s.seats[me];
  return { kind: s.kind, me, n: s.n, k: s.k, phase: s.phase, nextAt: s.nextAt, mine: x && x.in ? x.cards : [], legal: me >= 0 ? legal(s, me) : null, seq: s.seq, now: snap(s), frames: s.frames.filter(f => f.q > (since || 0)), chat: (s.chat || []).filter(c => all || c.q > (since || 0)) };
}
