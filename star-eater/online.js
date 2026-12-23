/* Star Eater online: a waiting room and a live match for up to 6 real players, with computer stars filling the galaxy.
   One phone (the "host") runs the match and sends everyone what happened a few times a second; the others send where they steer.
   If the host leaves or drops, the next player's phone takes over from the last thing it heard.
   Everything received is another browser's word, so numbers are clamped, names are cleaned and nothing is ever used as HTML unescaped. */
(() => {
'use strict';
const S = window.SE_HOOK; if (!S || !window.GlowLink) return;
const LOBBY = 'glowroom-star-eater', MAXP = 6, BOTS = 24, ND = 420, NI = 9, C = W / 2, AR = 1900, PH = Math.PI * 2;
const COLLAPSE = 80, CLOSE = 55, KINDS = ['shield', 'warp', 'magnet', 'nova'];
// updates a second, by number of players: keeps a full match near 60 live messages a second (the free plan allows 100 for the whole arcade)
const RATE = [8, 8, 10, 8, 6, 5, 5], INRATE = [5, 5, 6, 5, 4, 4, 3];
const link = GlowLink(), now = () => performance.now(), $ = i => document.getElementById(i);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const int = (v, lo, hi) => { v = Math.round(+v); return v >= lo ? (v <= hi ? v : hi) : lo; };
const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => (b % 36).toString(36)).join('');
const okId = s => typeof s === 'string' && /^[a-z0-9]{8}$/.test(s);
const BADN = /ASS|SEX|FUK|FUC|FCK|CUM|TIT|DIK|DCK|FAG|NIG|KKK|SHIT|CUNT|RAPE/;
const clean = n => { n = String(n == null ? '' : n).toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 10); return n && !BADN.test(n.replace(/ /g, '')) ? n : ''; };
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const HUES = [45, 195, 320, 130, 15, 265], ID = rid(8);
let name = '';
try { name = clean(localStorage.getItem('glow-name')) || clean((JSON.parse(localStorage.getItem('glow-poker')) || {}).name); } catch (e) {}
if (!name) name = 'STAR ' + (10 + Math.floor(Math.random() * 90));

// ================= waiting room =================
let inLobby = false, ready = false, deadline = 0, annT = 0, busy = null, nudged = false, lastN = 0;
const wait = new Map(); // everyone else in the waiting room: id -> {name, ready, seen, first}
const everyone = () => [...(inLobby ? [{ id: ID, name, ready }] : []), ...[...wait].map(([id, p]) => ({ id, name: p.name, ready: p.ready }))].sort((a, b) => a.id < b.id ? -1 : 1);
const leading = () => inLobby && everyone()[0].id === ID;
const announce = () => { annT = now(); link.send(LOBBY, 'w', { i: ID, n: name, r: ready ? 1 : 0 }); };
function onLobby(ev, p) {
  if (!okId(p.i) || p.i === ID) return;
  if (ev === 'w') {
    let q = wait.get(p.i); const fresh = !q;
    if (fresh) { if (wait.size >= 30) return; q = {}; wait.set(p.i, q); }
    q.name = clean(p.n) || 'GUEST'; q.ready = !!p.r; q.seen = now();
    if (fresh && inLobby) { S.tn(660, .14, 'triangle', .06); S.tn(990, .2, 'triangle', .05, .1); setTimeout(announce, Math.random() * 300); }
    if (fresh && !M && playing && !nudged) { nudged = true; S.say('<b>' + q.name + '</b> is waiting to play online'); }
    paint();
  } else if (ev === 'b') { wait.delete(p.i); paint(); }
  else if (ev === 'c') { if (inLobby && !leading() && wait.has(p.i)) { const s = int(p.s, 0, 20000); deadline = s ? now() + s : 0; paint(); } }
  else if (ev === 'm') { busy = { left: int(p.l, 0, 300), n: int(p.n, 1, MAXP), at: now() }; paint(); }
  else if (ev === 'g') {
    if (!Array.isArray(p.p) || p.p.length < 2 || p.p.length > MAXP || !okId(p.id)) return;
    const list = []; for (const q of p.p) { if (!Array.isArray(q) || !okId(q[0]) || list.some(z => z.id === q[0])) return; list.push({ id: q[0], name: clean(q[1]) || 'GUEST' }); }
    const mine = list.some(q => q.id === ID), known = wait.has(p.i) && list[0].id === p.i;
    for (const q of list) wait.delete(q.id);
    if (mine && inLobby && known) begin(p.id, int(p.sd, 0, 4294967295), list); else paint();
  }
}
function lobbyTick() {
  const t = now(); let ch = false;
  for (const [id, q] of wait) if (t - q.seen > 7500) { wait.delete(id); ch = true; }
  if (busy && t - busy.at > 9000) { busy = null; ch = true; }
  if (inLobby && !document.hidden) {
    if (t - annT > 2000) announce();
    const all = everyone(), n = all.length;
    if (leading()) {
      const was = deadline;
      if (n < 2) deadline = 0;
      else {
        if (!deadline) deadline = t + 15000;
        if (n > lastN && lastN > 1) deadline = Math.max(deadline, t + 6000);
        if (all.every(q => q.ready)) deadline = Math.min(deadline, t + 3000);
      }
      lastN = n;
      if (deadline !== was || t - (lobbyTick.c || 0) > 2000) { lobbyTick.c = t; if (n > 1) link.send(LOBBY, 'c', { i: ID, s: Math.max(0, Math.round(deadline - t)) }); }
      if (deadline && t >= deadline && link.open(LOBBY)) {
        const rest = all.filter(q => q.id !== ID).sort((a, b) => b.ready - a.ready).slice(0, MAXP - 1), list = [{ id: ID, name }, ...rest.map(q => ({ id: q.id, name: q.name }))];
        const room = rid(8), sd = Math.floor(Math.random() * 4294967295);
        link.send(LOBBY, 'g', { i: ID, id: room, sd, p: list.map(q => [q.id, q.name]) });
        for (const q of list) wait.delete(q.id);
        begin(room, sd, list); return;
      }
    } else lastN = n;
    ch = true;
  }
  if (ch) paint();
}
function enterLobby() {
  if (M) return; if (playing) return;
  $('menu').style.display = 'none'; panel.dataset.v = 'lobby'; inLobby = true; ready = false; deadline = 0; lastN = 0; nudged = true;
  link.join(LOBBY, onLobby); announce(); paint();
}
function leaveLobby() { if (inLobby) link.send(LOBBY, 'b', { i: ID }); inLobby = false; deadline = 0; panel.dataset.v = ''; $('menu').style.display = 'flex'; paint(); }

// ================= the match =================
let M = null;
const rad2 = m => Math.sqrt(Math.max(0, m)) * 4;
function begin(room, seed, list) {
  inLobby = false; deadline = 0; panel.dataset.v = '';
  const mine = list.findIndex(p => p.id === ID), r = rng(seed), spot = k => { const a = r() * PH, q = Math.sqrt(r()) * k; return [C + Math.cos(a) * q, C + Math.sin(a) * q]; };
  M = { room, list, mine, n: list.length, host: 0, isHost: mine === 0, epoch: 0, q: 0, t: -3, last: now(), acc: 0, sendT: 0, inT: 0, busyT: 0, buf: [], off: null, hist: [], heard: now(), t0: now(), downAt: 0,
    ev: [], inp: [], out: [], res: null, resAt: 0, dirty: new Set(), roll: 0, count: 4, closed: false, final: false, spect: false, done: false, sentIn: null, r: AR };
  stars = []; dust = []; items = []; parts = []; rings = [];
  const mkS = (o) => ({ x: C, y: C, vx: 0, vy: 0, m: 40, hue: 0, bot: false, name: '', pw: {}, rot: r() * 6, tx: 0, ty: 0, t: 0, prey: null, lc: 0, boost: false, dead: false, rt: 0, k: 0, bm: 40, ...o });
  const turn = r() * PH;
  list.forEach((p, i) => { const a = turn + i / list.length * PH; stars.push(mkS({ x: C + Math.cos(a) * 1200, y: C + Math.sin(a) * 1200, hue: HUES[i], name: p.name, hum: true, pw: { shield: 4 } })); M.inp.push({ a: 0, k: 0, b: false, ts: 0, at: now() }); });
  const pool = names.slice(); 
  for (let i = 0; i < BOTS; i++) { let p, tries = 0; do p = spot(AR - 100); while (tries++ < 20 && stars.slice(0, M.n).some(s => Math.hypot(s.x - p[0], s.y - p[1]) < 420)); stars.push(mkS({ x: p[0], y: p[1], m: Math.pow(r(), 2.2) * 130 + 10, hue: r() * 360, bot: true, name: pool.splice(Math.floor(r() * pool.length), 1)[0] })); }
  for (let i = 0; i < ND; i++) { const p = spot(AR - 20); dust.push({ x: Math.round(p[0]), y: Math.round(p[1]), hue: r() * 360, m: .6 + r() * .8 }); }
  for (let i = 0; i < NI; i++) { const p = spot(AR - 200); items.push({ x: Math.round(p[0]), y: Math.round(p[1]), k: KINDS[Math.floor(r() * 4)], ph: r() * 6 }); }
  me = stars[mine]; cam.x = me.x; cam.y = me.y; cam.z = 1; boost = false; playing = true; S.enter(frame, quitAsk, lbHtml); music();
  link.join('gse-' + room, onRoom);
  if (M.isHost) hostJoin(); else { link.join('gseu-' + room + '-' + mine, () => {}); link.leave(LOBBY); }
  S.setZone({ on: true, r: AR, cx: C, cy: C, final: false });
  paint();
}
function hostJoin() { M.list.forEach((p, i) => { if (i !== M.mine) link.join('gseu-' + M.room + '-' + i, (ev, p2) => onInput(i, ev, p2)); }); link.join(LOBBY, onLobby); }
function onInput(i, ev, p) { if (!M || !M.isHost || ev !== 'i') return; const q = M.inp[i]; q.a = int(p.a, -400, 400) / 100; q.k = int(p.k, 0, 10) / 10; q.b = !!p.b; q.ts = int(p.t, 0, 1e7); q.at = now(); q.on = true; }
const gone = i => M.out.some(o => o === i);

// ---- movement, the same on every phone so your own star answers your finger at once ----
function move(s, dx, dy, b, dt) {
  b = b && s.m > 25; const r = rad2(s.m), sp = 380 / Math.pow(Math.max(r, 1), .28) * (s.hum ? 1.3 : .92) * (b ? 1.9 : 1) * (s.pw.warp > 0 ? 1.6 : 1), rf = s.hum ? 14 : 5;
  s.vx += (dx * sp - s.vx) * Math.min(1, dt * rf); s.vy += (dy * sp - s.vy) * Math.min(1, dt * rf);
  s.x = Math.max(0, Math.min(W, s.x + s.vx * dt)); s.y = Math.max(0, Math.min(W, s.y + s.vy * dt)); s.boost = b;
  if (b && Math.random() < .4) parts.push({ x: s.x - dx * r, y: s.y - dy * r, vx: -dx * 150 + (Math.random() - .5) * 80, vy: -dy * 150 + (Math.random() - .5) * 80, l: .5, M: .5, hue: s.hue, s: 2 + Math.random() * 2 });
}
function steer(s) { const d = Math.hypot(mx, my), k = Math.min(1, d / (rad2(s.m) * cam.z * .45 + 18)); return { a: Math.atan2(my, mx), k: d ? k : 0, b: boost }; }

// ---- host: the real rules ----
function place(s, near) { let best = null, bd = -1; const R1 = Math.max(200, M.r - 150); for (let k = 0; k < 14; k++) { const a = Math.random() * PH, q = Math.sqrt(Math.random()) * R1, x = C + Math.cos(a) * q, y = C + Math.sin(a) * q; let d = 1e9; for (const o of stars) if (o !== s && !o.dead && (near || o.hum)) d = Math.min(d, Math.hypot(o.x - x, o.y - y) - rad2(o.m)); if (d > bd) { bd = d; best = [x, y]; } } s.x = best[0]; s.y = best[1]; s.vx = s.vy = 0; }
// New dust never appears underneath a star (a giant would live off it for ever) and none comes back in the showdown.
function reDust(i) {
  const d = dust[i], was = d.x; let x = 0, y = 0;
  if (!M.final) for (let k = 0; k < 5; k++) { const a = Math.random() * PH, q = Math.sqrt(Math.random()) * M.r * .95, X = Math.round(C + Math.cos(a) * q), Y = Math.round(C + Math.sin(a) * q); if (!stars.some(s => !s.dead && Math.hypot(s.x - X, s.y - Y) < rad2(s.m) + 60)) { x = X; y = Y; break; } }
  if (x || was) { d.x = x; d.y = y; M.dirty.add(i); } // 0,0 is far outside the ring: put away
}
function event(...e) { M.ev.push(e); show(e); }
function kill(s, by) {
  s.dead = true; s.boost = false; s.pw = {}; const i = stars.indexOf(s);
  if (s.hum) { if (M.closed) { if (!gone(i)) M.out.push(i); } else { s.rt = 3; s.back = true; } } else s.rt = M.closed ? 1e9 : 1.5 + Math.random() * 3;
}
function think(s, dt) {
  s.t -= dt; if (s.lc > 0) s.lc -= dt; const r = rad2(s.m);
  if (s.prey) { if (s.prey.dead || s.t <= 0) s.prey = null; else { s.tx = s.prey.x; s.ty = s.prey.y; } }
  if (s.t <= 0) {
    s.t = .2 + Math.random() * .3; s.prey = null; s.want = false; let best = null, bs = -1, flee = null, fd = 1e9;
    for (const o of stars) { if (o === s || o.dead) continue; const d = Math.hypot(o.x - s.x, o.y - s.y), ro = rad2(o.m); if (o.m > s.m * 1.12 && d < r * 4 + ro * 3 && d < fd) { fd = d; flee = o; } else if (s.m > o.m * 1.15 && d < 600 && !(o.pw.shield > 0)) { const sc = o.m / (d + 50); if (sc > bs) { bs = sc; best = o; } } }
    if (flee) { const a = Math.atan2(s.y - flee.y, s.x - flee.x); s.tx = s.x + Math.cos(a) * 300; s.ty = s.y + Math.sin(a) * 300; s.want = fd < r * 2.5 && s.m > 40; }
    else if (best) { s.tx = best.x; s.ty = best.y; if (s.m > 40 && s.lc <= 0 && Math.hypot(best.x - s.x, best.y - s.y) - r - rad2(best.m) < 150) { s.want = true; s.prey = best; s.t = .7; s.lc = 3 + Math.random() * 3; } }
    else { let bd = 1e9; for (let i = 0; i < 40; i++) { const d = dust[Math.floor(Math.random() * ND)], q = Math.hypot(d.x - s.x, d.y - s.y); if (q < bd) { bd = q; s.tx = d.x; s.ty = d.y; } } }
    if (Math.hypot(s.x - C, s.y - C) > M.r - r - 60) { s.tx = C; s.ty = C; s.want = M.closed && s.m > 45; s.prey = null; }
  }
  const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy) || 1; move(s, dx / d, dy / d, s.want, dt);
}
function sim(dt) {
  const T = M.t += dt; if (T < 0) return;
  if (!M.closed && T >= COLLAPSE) M.closed = true;
  if (M.closed) M.r = Math.max(M.final ? 130 : 330, M.r - (M.final ? 25 : (AR - 330) / CLOSE) * dt); if (M.closed && M.r <= 330) M.final = true;
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    if (s.dead) { if (!gone(i) && (s.hum ? s.back : !M.closed) && (s.rt -= dt) <= 0) { const back = s.hum ? 40 + Math.min(110, s.bm * .12) : 10 + Math.random() * 60; Object.assign(s, { dead: false, back: false, m: back, pw: s.hum ? { shield: 3 } : {} }); place(s, true); event(4, i); } continue; }
    if (s.hum) { const q = M.inp[i]; let k = q.k, b = q.b; if (i === M.mine) { const z = steer(s); q.a = z.a; k = z.k; b = z.b; } else if (now() - q.at > 3000) { k = 0; b = false; if (now() - q.at > 12000) { left(i); continue; } } move(s, Math.cos(q.a) * k, Math.sin(q.a) * k, b, dt); }
    else think(s, dt);
    if (s.boost) s.m -= s.m * .12 * dt; if (s.m > 60) s.m -= s.m * .0015 * dt; s.rot += dt * (.5 + 20 / rad2(s.m));
    for (const k in s.pw) if ((s.pw[k] -= dt) <= 0) delete s.pw[k];
    const r = rad2(s.m), reach = s.pw.magnet > 0 ? r + 170 : r;
    for (let j = 0; j < ND; j++) { const d = dust[j], ax = d.x - s.x, ay = d.y - s.y; if (ax * ax + ay * ay < reach * reach) { s.m += d.m * (s.hum ? 1.8 : 1); reDust(j); } }
    if (!M.final) for (const it of items) if (Math.hypot(it.x - s.x, it.y - s.y) < r + 24) {
      const k = KINDS.indexOf(it.k); event(3, i, k);
      if (it.k === 'nova') { const q = r * 3 + 300; for (const o of stars) if (o !== s && !o.dead) { const ox = o.x - s.x, oy = o.y - s.y, d = Math.hypot(ox, oy) || 1; if (d < q) { o.vx += ox / d * 1100; o.vy += oy / d * 1100; o.x += ox / d * 60; o.y += oy / d * 60; } } } else s.pw[it.k] = 7;
      const a = Math.random() * PH, q = Math.sqrt(Math.random()) * M.r * .85; it.x = Math.round(C + Math.cos(a) * q); it.y = Math.round(C + Math.sin(a) * q); it.k = KINDS[Math.floor(Math.random() * 4)]; }
    if (Math.hypot(s.x - C, s.y - C) > M.r) { s.m -= (s.m * .08 + 5) * dt * (M.final ? 2 : 1); if (i === M.mine) M.outside = true; }
    if (M.final && M.r <= 131) s.m -= (s.m * .12 + 3) * dt; // nobody can sit it out: the smallest burn away first
    if (s.m < 5) { s.m = 5; event(5, i); kill(s); }
    if (s.hum && s.m > s.bm) s.bm = s.m;
  }
  for (const a of stars) for (const b of stars) { if (a === b || a.dead || b.dead || b.pw.shield > 0 || a.m <= b.m * 1.12) continue;
    if (Math.hypot(a.x - b.x, a.y - b.y) < rad2(a.m) - rad2(b.m) * .3) { const big = b.m > a.m * .5 ? 1 : 0; a.m += b.m * .85; if (a.hum) a.k++; if (a.hum && a.m > a.bm) a.bm = a.m; event(1, stars.indexOf(a), stars.indexOf(b), Math.round(b.m), big); kill(b, a); } }
  if (M.closed) { for (let j = 0; j < 60; j++) { const i = (M.sweep = ((M.sweep || 0) + 1) % ND), d = dust[i]; if (Math.hypot(d.x - C, d.y - C) > M.r) reDust(i); } for (const it of items) if (Math.hypot(it.x - C, it.y - C) > M.r * .93) { const a = Math.random() * PH, q = Math.random() * M.r * .8; it.x = Math.round(C + Math.cos(a) * q); it.y = Math.round(C + Math.sin(a) * q); } }
  const inIt = []; for (let i = 0; i < M.n; i++) if (!gone(i)) inIt.push(i);
  if (!M.res && inIt.length <= 1) { const order = [...inIt, ...M.out.slice().reverse()]; M.res = order.map(i => [i, Math.round(stars[i].bm * 10), stars[i].k]); M.resAt = now(); }
}
function left(i) { if (!M || gone(i)) return; M.out.unshift(i); M.quit = (M.quit || new Set()).add(i); const s = stars[i]; if (!s.dead) { s.dead = true; } if (M.isHost) event(6, i); }
function snapshot() {
  const s = []; for (const o of stars) { const p = o.pw; s.push(Math.round(o.x), Math.round(o.y), Math.round(o.m * 10), (o.dead ? 0 : 1) | (o.boost ? 2 : 0) | (p.shield > 0 ? 4 : 0) | (p.warp > 0 ? 8 : 0) | (p.magnet > 0 ? 16 : 0)); }
  const d = []; for (const i of M.dirty) { d.push(i, dust[i].x, dust[i].y); if (d.length >= 360) break; } for (let k = 0; k < d.length; k += 3) M.dirty.delete(d[k]);
  const y = [M.roll]; for (let k = 0; k < 24; k++) { const o = dust[M.roll]; y.push(o.x, o.y); M.roll = (M.roll + 1) % ND; }
  const it = []; for (const o of items) it.push(o.x, o.y, KINDS.indexOf(o.k));
  const u = [], k = []; for (let i = 0; i < M.n; i++) { u.push(stars[i].k, Math.round(stars[i].bm * 10)); const q = M.inp[i]; k.push(q.on ? Math.round(q.ts + now() - q.at) : 0); }
  const o = { e: M.epoch, h: M.mine, q: ++M.q, t: Math.round(M.t * 1000), r: Math.round(M.r), c: (M.closed ? 1 : 0) | (M.final ? 2 : 0), s, d, y, it, v: M.ev.splice(0, 30), u, k, o: M.out }; if (M.res) o.z = M.res; return o;
}

// ---- everyone else: listen ----
function onRoom(ev, p) {
  if (!M) return;
  if (ev === 'x') { const i = int(p.i, 0, 99); if (i >= M.n || i === M.mine) return; if (p.l) left(i); if (i === M.host && !M.isHost) { M.heard = -1e9; } return; }
  if (ev !== 's') return;
  const e = int(p.e, 0, 999), h = int(p.h, 0, 99); if (h >= M.n || h === M.mine) return;
  if (e < M.epoch || (e === M.epoch && h !== M.host && !(h < M.host))) return;
  if (M.isHost) { M.isHost = false; M.list.forEach((q, i) => { if (i !== M.mine) link.leave('gseu-' + M.room + '-' + i); }); link.join('gseu-' + M.room + '-' + M.mine, () => {}); link.leave(LOBBY); }
  if (e !== M.epoch || h !== M.host) { M.epoch = e; M.host = h; M.buf = []; M.off = null; M.q = 0; }
  const n = stars.length, a = p.s; if (!Array.isArray(a) || a.length !== n * 4 || !(+p.q > M.q)) return;
  M.q = int(p.q, 0, 1e7); const at = now(), t = int(p.t, -9999, 1e6); M.heard = at; M.t = t / 1000; M.r = int(p.r, 100, AR); M.closed = !!(p.c & 1); M.final = !!(p.c & 2);
  const f = new Array(n); for (let i = 0; i < n; i++) f[i] = { x: int(a[i * 4], 0, W), y: int(a[i * 4 + 1], 0, W), m: int(a[i * 4 + 2], 0, 1e7) / 10, f: int(a[i * 4 + 3], 0, 63) };
  const off = at - t; M.off = M.off == null ? off : off < M.off ? off : M.off + (off - M.off) * .02; M.buf.push({ t, f }); if (M.buf.length > 8) M.buf.shift();
  const dst = (i, x, y) => { const d = dust[i]; if (d) { d.x = int(x, 0, W); d.y = int(y, 0, W); } };
  if (Array.isArray(p.y)) for (let k = 1, i = int(p.y[0], 0, ND - 1); k + 1 < p.y.length && k < 60; k += 2, i = (i + 1) % ND) dst(i, p.y[k], p.y[k + 1]);
  if (Array.isArray(p.d)) for (let k = 0; k + 2 < p.d.length && k < 400; k += 3) dst(int(p.d[k], 0, ND - 1), p.d[k + 1], p.d[k + 2]);
  if (Array.isArray(p.it) && p.it.length === NI * 3) items.forEach((o, i) => { o.x = int(p.it[i * 3], 0, W); o.y = int(p.it[i * 3 + 1], 0, W); o.k = KINDS[int(p.it[i * 3 + 2], 0, 3)]; });
  if (Array.isArray(p.u)) for (let i = 0; i < M.n; i++) { stars[i].k = int(p.u[i * 2], 0, 9999); stars[i].bm = int(p.u[i * 2 + 1], 0, 1e7) / 10; }
  if (Array.isArray(p.o)) M.out = p.o.slice(0, M.n).map(i => int(i, 0, M.n - 1));
  for (let i = 0; i < n; i++) { const s = stars[i], q = f[i], alive = !!(q.f & 1); if (s.dead && alive) { s.dead = false; s.x = q.x; s.y = q.y; s.vx = s.vy = 0; s.m = q.m; s.pw = {}; if (i === M.mine) M.hist = []; for (const b of M.buf) b.f[i] = b.f[i].f & 1 ? b.f[i] : q; } else if (!alive) s.dead = true;
    for (const [bit, k] of [[4, 'shield'], [8, 'warp'], [16, 'magnet']]) if (q.f & bit) { if (!(s.pw[k] > 0)) s.pw[k] = k === 'shield' && (t < 4000 || s.m < 160 && !s.sh) ? 3 : 7; } else delete s.pw[k]; }
  if (Array.isArray(p.v)) for (const e2 of p.v.slice(0, 30)) if (Array.isArray(e2)) show(e2.slice(0, 5).map(v => int(v, 0, 1e7)));
  // my own star: compare where the host had me with where I was at that same moment, and ease out the difference
  const mineS = stars[M.mine], q = f[M.mine], ack = Array.isArray(p.k) ? int(p.k[M.mine], 0, 1e7) : 0;
  if (!mineS.dead && (q.f & 1)) { mineS.tm = q.m; const h0 = ack && M.hist.length ? M.hist.reduce((b, z) => Math.abs(z[0] - ack) < Math.abs(b[0] - ack) ? z : b) : null, ex = q.x - (h0 ? h0[1] : mineS.x), ey = q.y - (h0 ? h0[2] : mineS.y), d = Math.hypot(ex, ey), g = d > 420 ? 1 : .3; mineS.x += ex * g; mineS.y += ey * g; for (const z of M.hist) { z[1] += ex * g; z[2] += ey * g; } }
  if (Array.isArray(p.z) && !M.res) { const seen = new Set(), z = p.z.slice(0, MAXP).filter(o => Array.isArray(o)).map(o => [int(o[0], 0, M.n - 1), int(o[1], 0, 1e8), int(o[2], 0, 9999)]).filter(o => !seen.has(o[0]) && seen.add(o[0])); if (z.length) { M.res = z; M.resAt = at; } }
}
function takeOver() {
  M.isHost = true; M.epoch++; const old = M.host; M.host = M.mine; M.q = 0; const f = M.buf.length ? M.buf[M.buf.length - 1].f : null;
  if (f) stars.forEach((s, i) => { if (i !== M.mine) { s.x = f[i].x; s.y = f[i].y; } s.m = f[i].m || s.m; s.vx = s.vy = 0; s.t = Math.random() * .3; s.prey = null; s.want = false; if (s.dead) { s.rt = 1 + Math.random() * 2; s.back = s.hum; } });
  M.inp = M.list.map(() => ({ a: 0, k: 0, b: false, ts: 0, at: now() })); M.last = now(); M.acc = 0; M.dirty.clear(); M.ev = [];
  link.leave('gseu-' + M.room + '-' + M.mine); hostJoin(); S.say('<b>' + stars[old].name + '</b> dropped. Carrying on.');
}
// can the match go on? called every frame on a listener's phone
function watchHost() {
  if (!link.open('gse-' + M.room)) { M.heard = Math.max(M.heard, now() - 1200); return; } // my own signal is the problem
  const quiet = now() - M.heard; if (quiet < 2600 || M.res || now() - M.t0 < 9000 && M.heard === M.t0 && quiet < 8000) return;
  let p = 0; for (let i = 0; i < M.n; i++) { if (i === M.host && i !== M.mine || gone(i)) continue; if (i === M.mine) { if (quiet > 2600 + p * 1700 && quiet < 1e8 || quiet >= 1e8 && p === 0) takeOver(); else if (quiet >= 1e8) M.heard = now() - 2600; return; } p++; }
}

// ---- what happened, on every phone ----
const who = i => stars[i] ? '<b>' + stars[i].name + '</b>' : '';
function show(e) {
  const [k, i, j, m, big] = e, s = stars[i]; if (!s) return; const mine = i === M.mine;
  if (k === 1) { const b = stars[j]; if (!b) return; boom(b.x, b.y, b.hue, rad2(m), !!big); b.dead = true;
    if (mine) { S.SF.eat(); S.say('Devoured ' + who(j)); if (b.hum) { S.banner('GOTCHA', 'you ate ' + b.name); S.SF.streak(4); } }
    else if (j === M.mine) { S.SF.die(); M.spect = M.closed; S.banner(M.closed ? 'OUT' : 'EATEN', 'by ' + s.name + (M.closed ? '' : ' · back in 3 seconds')); }
    else if (s.hum || b.hum) S.say(who(i) + ' ate ' + who(j)); }
  else if (k === 3) { if (KINDS[j] === 'nova') { boom(s.x, s.y, 40, 40, true); rings.push({ x: s.x, y: s.y, r: 60, hue: 30, l: 1 }); } else rings.push({ x: s.x, y: s.y, r: 30, hue: 200, l: .6 }); if (mine) { S.SF.item(KINDS[j]); S.say('<b>' + S.PT[KINDS[j]].n + '</b> activated'); } }
  else if (k === 4) { if (mine) { S.say('Back in! Shield for 3 seconds'); } rings.push({ x: s.x, y: s.y, r: 20, hue: s.hue, l: .8 }); }
  else if (k === 5) { boom(s.x, s.y, s.hue, 30, false); s.dead = true; if (mine) { S.SF.die(); S.banner(M.closed ? 'OUT' : 'BURNED UP', M.closed ? 'the collapse got you' : 'stay inside the ring'); } else if (s.hum) S.say(who(i) + ' burned up'); }
  else if (k === 6) { s.dead = true; S.say(who(i) + ' left'); }
}

// ================= every frame =================
function listen(dt) {
  watchHost(); if (M.isHost) return;
  const t = now(), gap = 1000 / RATE[M.n], at = M.off == null ? 0 : t - M.off - gap * 1.35, b = M.buf;
  let i1 = b.findIndex(q => q.t >= at); const B = i1 < 0 ? b[b.length - 1] : b[i1], A0 = i1 < 0 ? b[b.length - 2] : b[i1 - 1];
  if (B) for (let i = 0; i < stars.length; i++) { if (i === M.mine) continue; const s = stars[i], q = B.f[i], p = A0 && A0.f[i]; let x = q.x, y = q.y, m = q.m;
    if (p && Math.hypot(q.x - p.x, q.y - p.y) < 500) { const f = Math.min(1.8, Math.max(0, (at - A0.t) / Math.max(1, B.t - A0.t))); x = p.x + (q.x - p.x) * f; y = p.y + (q.y - p.y) * f; m = p.m + (q.m - p.m) * Math.min(1, f); }
    s.vx = (x - s.x) / Math.max(dt, .001); s.vy = (y - s.y) / Math.max(dt, .001); s.x = x; s.y = y; s.m = Math.max(1, m); s.boost = !!(q.f & 2);
    if (s.boost && !s.dead && Math.random() < .4) { const v = Math.hypot(s.vx, s.vy) || 1, r = rad2(s.m); parts.push({ x: x - s.vx / v * r, y: y - s.vy / v * r, vx: -s.vx / v * 150, vy: -s.vy / v * 150, l: .5, M: .5, hue: s.hue, s: 3 }); } }
  const s = stars[M.mine], rel = Math.round(t - M.t0);
  if (!s.dead) {
    const z = steer(s); if (M.t >= 0) move(s, Math.cos(z.a) * z.k, Math.sin(z.a) * z.k, z.b, dt); if (s.tm) s.m += (s.tm - s.m) * Math.min(1, dt * 9);
    M.hist.push([rel, s.x, s.y]); if (M.hist.length > 90) M.hist.shift();
    const r = rad2(s.m); for (const d of dust) if (Math.abs(d.x - s.x) < r && Math.hypot(d.x - s.x, d.y - s.y) < r) d.x = d.y = -9999; // looks eaten now; the host confirms in a moment
    const o = { a: Math.round(z.a * 100), k: Math.round(z.k * 10), b: z.b ? 1 : 0, t: rel }, l = M.sentIn; M.inT -= dt;
    if (M.inT <= 0 && (!l || l.b !== o.b || Math.abs(l.k - o.k) > 1 || Math.abs(Math.atan2(Math.sin((l.a - o.a) / 100), Math.cos((l.a - o.a) / 100))) > .06 || o.t - l.t > 900)) { if (link.send('gseu-' + M.room + '-' + M.mine, 'i', o)) { M.inT = 1 / INRATE[M.n]; M.sentIn = o; } }
  } else if (!gone(M.mine) && (M.inT -= dt) <= 0) { M.inT = 1; link.send('gseu-' + M.room + '-' + M.mine, 'i', { a: 0, k: 0, b: 0, t: rel }); } // still here, waiting to come back
  for (const s2 of stars) { s2.rot += dt * (.5 + 20 / rad2(s2.m || 1)); for (const k in s2.pw) s2.pw[k] = Math.max(.1, s2.pw[k] - dt); }
}
function hosting(t) {
  if (!link.open('gse-' + M.room) && t - M.t0 > 4000) { M.last = t; return; } // my signal is out: wait, or the others would carry on without me
  M.acc = Math.min(.25, M.acc + (t - M.last) / 1000); M.last = t; M.outside = false; while (M.acc >= 1 / 40) { M.acc -= 1 / 40; sim(1 / 40); }
  if (t >= M.sendT) { M.sendT = Math.max(M.sendT + 1000 / RATE[M.n], t - 50); link.send('gse-' + M.room, 's', snapshot()); }
  if (t >= M.busyT) { M.busyT = t + 5000; link.send(LOBBY, 'm', { i: ID, n: M.n, l: Math.max(5, Math.round(COLLAPSE + CLOSE + 15 - M.t)) }); }
}
function frame(dt) {
  if (!M) return; const t = now(), w0 = M.closed;
  if (M.isHost) hosting(t); else { M.t += dt; M.last = t; listen(dt); } if (!M) return;
  const mineS = stars[M.mine], up = link.open('gse-' + M.room);
  if (!up && t - M.t0 > 4000) { if (!M.downAt) M.downAt = t; if (t - M.downAt > 16000) return finish('Lost the connection.'); } else M.downAt = 0;
  // count in, collapse, watching
  const c = Math.ceil(-M.t); if (M.t < 0 && c !== M.count && c <= 3) { M.count = c; S.banner(String(c), c === 3 ? M.n + ' players' : 'eat small, dodge big'); S.tn(330, .15, 'square', .04); } else if (M.t >= 0 && M.count) { M.count = 0; S.banner('GO', 'last player standing wins'); S.tn(660, .3, 'square', .05); }
  if (M.closed && !M.shut) { M.shut = 1; S.banner('COLLAPSE', 'no more second chances'); S.SF.collapse(); } if (M.final && !M.fin) { M.fin = 1; S.banner('SHOWDOWN', 'biggest star outlasts the rest'); S.SF.fin(); }
  const alive = stars.slice(0, M.n).filter(s => !s.dead).sort((a, b) => b.m - a.m); if (gone(M.mine)) { if (alive.length) me = alive[0]; boost = false; M.spect = true; } else { me = mineS; M.spect = false; }
  S.setZone({ on: true, r: M.r, final: M.final }); egame = M.final;
  const outside = !mineS.dead && Math.hypot(mineS.x - C, mineS.y - C) > M.r; S.fx(dt, outside, !mineS.dead && boost && mineS.m > 25, mineS.dead ? 0 : mineS.m);
  S.left(!up && t - M.t0 > 4000 ? '⚠ Reconnecting…' : M.spect ? 'Watching ' + me.name : outside ? '⚠ GET BACK INSIDE' : M.closed ? alive.length + (alive.length === 1 ? ' player left' : ' players left') : M.t < 0 ? 'Get ready' : 'Collapse in ' + Math.max(0, Math.ceil(COLLAPSE - M.t)) + 's');
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .97; p.vy *= .97; p.l -= dt; } parts = parts.filter(p => p.l > 0); for (const r of rings) { r.r += dt * 900; r.l -= dt * 1.4; } rings = rings.filter(r => r.l > 0); flash = Math.max(0, flash - dt * 2); shake = Math.max(0, shake - dt * 40);
  if (M.res && !M.told) { M.told = 1; const w = M.res[0][0]; if (w === M.mine) { S.banner('YOU WIN', 'last player standing'); S.SF.win(); } else S.banner(stars[w].name, 'wins'); }
  if (M.res && t - M.resAt > 3200) finish();
}
function finish(why) {
  const m = M; M = null; const list = m.res, sent = m.isHost && list && !why;
  setTimeout(() => { if (!M || M.room !== m.room) { link.leave('gse-' + m.room); m.list.forEach((p, i) => link.leave('gseu-' + m.room + '-' + i)); } }, sent ? 1200 : 0);
  if (sent) { const o = { e: m.epoch, h: m.mine }; M = m; Object.assign(o, snapshot()); M = null; for (let i = 0; i < 3; i++) setTimeout(() => link.send('gse-' + m.room, 's', { ...o, q: o.q + i }), i * 350); }
  playing = false; boost = false; me = undefined; stars = []; dust = []; items = []; S.leave(); link.join(LOBBY, onLobby); nudged = false;
  if (!list) { $('menu').style.display = 'flex'; S.msg(why || 'You left the match.'); paint(); return; }
  panel.dataset.v = 'result'; const b = $('nres'); b.textContent = ''; const place = list.findIndex(r => r[0] === m.mine), mineR = list[place];
  $('nrt').textContent = place === 0 ? 'YOU WIN!' : m.list[list[0][0]].name + ' WINS'; $('nrs').textContent = place > 0 ? 'You came ' + ['', '2nd', '3rd', '4th', '5th', '6th'][place] + ' of ' + m.n + '.' : 'Last player standing.';
  list.forEach((r, i) => { const li = el('li', r[0] === m.mine ? 'me' : ''); li.style.setProperty('--h', HUES[r[0]]); li.append(el('b', '', String(i + 1)), el('span', '', m.list[r[0]].name), el('i', '', r[1].toLocaleString() + ' mass'), el('i', '', r[2] + ' eaten')); b.append(li); });
  const sc = mineR ? mineR[1] : 0, ps = $('npost'); ps.hidden = !(sc > 0 && window.GlowScores); ps.onclick = () => { ps.hidden = true; GlowScores.submit({ game: 'star-eater', score: sc, mode: 'online', label: 'Star Eater: online' }); }; paint();
}
function quitAsk() { if (M && !M.res) panel.dataset.v = 'ask'; }
function quit() { if (!M) return; link.send('gse-' + M.room, 'x', { i: M.mine, l: 1 }); const r = M.room; finish('You left the match.'); }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (inLobby) { link.send(LOBBY, 'b', { i: ID }); } if (M && M.isHost && !M.res && M.n > 1) { link.send('gse-' + M.room, 'x', { i: M.mine }); stepDown(); } }
  else { if (inLobby) { deadline = 0; announce(); } if (M) { M.last = now(); if (!M.isHost) M.heard = now(); } }
});
function stepDown() { M.isHost = false; M.heard = now(); M.buf = []; M.off = null; M.list.forEach((q, i) => { if (i !== M.mine) link.leave('gseu-' + M.room + '-' + i); }); link.join('gseu-' + M.room + '-' + M.mine, () => {}); }
addEventListener('pagehide', () => { if (inLobby) link.send(LOBBY, 'b', { i: ID }); if (M) link.send('gse-' + M.room, 'x', { i: M.mine, l: 1 }); });

// ================= pictures: find the other players =================
const _draw = draw; draw = function (t) {
  _draw(t); if (!M || !me) return; const c = ctx; c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalCompositeOperation = 'source-over';
  const ms = Math.min(110, w * .25), x0 = 12, y0 = h - ms - 12 - S.pad();
  for (let i = 0; i < M.n; i++) { const s = stars[i]; if (s.dead) continue; const X = x0 + s.x / W * ms, Y = y0 + s.y / W * ms; c.strokeStyle = i === M.mine ? '#fff' : 'hsl(' + s.hue + ',100%,65%)'; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, 5 + Math.sin(t / 200) * 1, 0, PH); c.stroke();
    if (s === me) continue; const sx = (s.x - cam.x) * cam.z + w / 2, sy = (s.y - cam.y) * cam.z + h / 2; if (sx > 10 && sx < w - 10 && sy > 10 && sy < h - 10) continue;
    const a = Math.atan2(sy - h / 2, sx - w / 2), mX = 46, top = 150, bot = 170 + S.pad(), k = Math.min((w / 2 - mX) / Math.abs(Math.cos(a) || 1e-6), (Math.sin(a) < 0 ? h / 2 - Math.min(top, h * .28) : h / 2 - Math.min(bot, h * .3)) / Math.abs(Math.sin(a) || 1e-6)), ax = w / 2 + Math.cos(a) * k, ay = h / 2 + Math.sin(a) * k, col = s.m > me.m * 1.12 ? '#ff5d7a' : me.m > s.m * 1.12 ? '#6fffa0' : '#cfd6ff';
    c.save(); c.translate(ax, ay); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(16, 0); c.lineTo(2, -9); c.lineTo(2, 9); c.fill(); c.restore();
    c.font = 'bold 12px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; const tw = c.measureText(s.name).width / 2 + 7, tx = Math.max(tw + 4, Math.min(w - tw - 4, ax - Math.cos(a) * 22)), ty = ay - Math.sin(a) * 18; c.fillStyle = '#000a'; c.beginPath(); c.roundRect ? c.roundRect(tx - tw, ty - 10, tw * 2, 20, 10) : c.rect(tx - tw, ty - 10, tw * 2, 20); c.fill(); c.fillStyle = col; c.fillText(s.name, tx, ty + 1); }
  c.restore();
};
function lbHtml() { const r = stars.slice(0, M.n).map((s, i) => ({ s, i, g: gone(i) })).sort((a, b) => a.g - b.g || b.s.m - a.s.m); return '<b>Players</b><br>' + r.map((o, k) => '<span style="color:' + (o.i === M.mine ? '#fff' : 'hsl(' + o.s.hue + ',90%,70%)') + (o.g || o.s.dead ? ';opacity:.45' : '') + '">' + (o.i === M.mine ? '<b>' : '') + (k + 1) + '. ' + o.s.name + ' ' + (o.g ? 'out' : o.s.dead ? '…' : Math.floor(o.s.m * 10)) + (o.i === M.mine ? '</b>' : '') + '</span>').join('<br>'); }

// ================= screens =================
const css = el('style'); css.textContent = `
#net{position:fixed;inset:0;z-index:7;display:none;overflow-y:auto;background:radial-gradient(#0b1230d9,#02030af2);text-align:center;box-sizing:border-box;padding:calc(14px + env(safe-area-inset-top,0px)) 16px calc(14px + env(safe-area-inset-bottom,0px))}
#net[data-v=lobby],#net[data-v=result],#net[data-v=ask]{display:flex}
#net>div{display:none;margin:auto;width:100%;max-width:420px}#net[data-v=lobby]>.lob,#net[data-v=result]>.res,#net[data-v=ask]>.ask{display:block}
#net h2{margin:0 0 4px;font-size:clamp(24px,7vw,36px);letter-spacing:.08em}#net p{margin:6px auto;font-size:15px;opacity:.9}
#nst{font-size:19px!important;font-weight:700;min-height:26px;opacity:1!important}
#nsl{list-style:none;margin:14px 0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:14px 6px}
#nsl li{display:grid;justify-items:center;gap:6px;font-size:14px;font-weight:700;min-width:0;opacity:.45}#nsl li.on{opacity:1}
#nsl i{width:58px;height:58px;border-radius:50%;border:2px dashed #7cf8;box-sizing:border-box}
#nsl .on i{border:0;background:radial-gradient(circle,#fff 0 12%,hsl(var(--h),100%,70%) 45%,hsl(var(--h),100%,45%) 100%);box-shadow:0 0 26px hsl(var(--h),100%,55%);animation:nb 2s ease-in-out infinite alternate}
#nsl small{font-weight:600;font-size:12px;color:#6fffa0;min-height:15px}@keyframes nb{to{transform:scale(1.09)}}
#net label{display:flex;gap:10px;align-items:center;justify-content:center;font-size:14px;margin:8px 0 12px}
#nnm{font:700 17px system-ui;width:9.5em;padding:9px 12px;border-radius:12px;border:1px solid #7cf8;background:#050818;color:#fff;text-transform:uppercase;text-align:center}
#net .row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}#net button{font-size:17px;padding:12px 24px;min-height:46px}#net .alt{background:#0b1230;border:1px solid #7cf6;box-shadow:none}
#nrdy.on{background:#1d7d4c}#nres{list-style:none;margin:14px 0;padding:0;display:grid;gap:6px}
#nres li{display:grid;grid-template-columns:1.6em 1fr auto 5.2em;gap:8px;align-items:center;text-align:left;padding:10px 12px;border-radius:12px;background:#0b1230cc;border-left:5px solid hsl(var(--h),100%,60%);font-size:14px}#nres li.me{background:#24346e}#nres i{font-style:normal;opacity:.85;text-align:right}
#on{flex-shrink:0;margin:12px 0 0;font-size:16px;line-height:1.3;padding:10px 24px;background:linear-gradient(90deg,#17a673,#3b82f6);box-shadow:0 0 18px #3df8}#on small{display:block;font-size:12px;opacity:.95}#on.live{animation:nb 1s ease-in-out infinite alternate}
@media(prefers-reduced-motion:reduce){#nsl .on i,#on.live{animation:none}}
@media(max-height:500px){#net .lob{max-width:620px}#nsl{grid-template-columns:repeat(6,1fr);margin:8px 0}#nsl i{width:44px;height:44px}#on{margin-top:8px;padding:7px 20px}}`; document.head.append(css);
const panel = el('div'); panel.id = 'net'; panel.innerHTML = '<div class="lob"><h2>WAITING ROOM</h2><p id="nst" role="status"></p><p id="nsub"></p><ul id="nsl"></ul><label>Your name <input id="nnm" maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done"></label><div class="row"><button id="nrdy" type="button">I\'m ready</button><button id="ninv" class="alt" type="button">Invite a friend</button><button id="nbk" class="alt" type="button">Back</button></div></div>'
  + '<div class="res"><h2 id="nrt"></h2><p id="nrs"></p><ul id="nres"></ul><div class="row"><button id="nag" type="button">Play again</button><button id="npost" class="alt" type="button">Post my score</button><button id="nmn" class="alt" type="button">Menu</button></div></div>'
  + '<div class="ask"><h2>Leave the match?</h2><p>The others keep playing without you.</p><div class="row"><button id="nst2" type="button">Keep playing</button><button id="nlv" class="alt" type="button">Leave</button></div></div>'; document.body.append(panel);
for (const t of ['pointerdown', 'pointermove', 'touchstart', 'touchend', 'keydown', 'keyup']) panel.addEventListener(t, e => e.stopPropagation(), { passive: true });
const onb = el('button'); onb.id = 'on'; onb.type = 'button'; $('go').after(onb); onb.onclick = enterLobby;
const nm = $('nnm'); nm.value = name; nm.onchange = () => { const n = clean(nm.value); if (n) { name = n; try { localStorage.setItem('glow-name', n); } catch (e) {} } nm.value = name; announce(); paint(); }; nm.onkeydown = e => { if (e.key === 'Enter') nm.blur(); };
$('nrdy').onclick = () => { ready = !ready; announce(); paint(); }; $('nbk').onclick = leaveLobby; $('nag').onclick = enterLobby; $('nmn').onclick = () => { panel.dataset.v = ''; $('menu').style.display = 'flex'; S.msg(''); };
$('nst2').onclick = () => { panel.dataset.v = ''; }; $('nlv').onclick = () => { panel.dataset.v = ''; quit(); };
$('ninv').onclick = () => { const url = new URL('play.html?online=1', location.href).href, b = $('ninv'), text = name + ' is waiting for you in Star Eater. Tap to play live!', done = () => { b.textContent = 'Link copied!'; setTimeout(() => { b.textContent = 'Invite a friend'; }, 2500); }, copy = () => { try { navigator.clipboard.writeText(text + ' ' + url).then(done, () => { $('nsub').textContent = url; }); } catch (e) { $('nsub').textContent = url; } };
  if (navigator.share) navigator.share({ title: 'Star Eater', text, url }).catch(e => { if (!e || e.name !== 'AbortError') copy(); }); else copy(); };
function paint() {
  const up = link.open(LOBBY), n = wait.size, free = busy && !n; onb.classList.toggle('live', n > 0); const l = n ? n + (n === 1 ? ' person waiting now' : ' people waiting now') : free ? 'A match is on right now' : 'Live against real people'; if (onb.dataset.l !== l) { onb.dataset.l = l; onb.textContent = 'Play online'; onb.append(el('small', '', l)); }
  if (panel.dataset.v !== 'lobby') return; const all = everyone(), s = deadline ? Math.max(0, Math.ceil((deadline - now()) / 1000)) : 0;
  $('nst').textContent = !up ? 'Connecting…' : all.length < 2 ? 'Waiting for another player…' : s > 0 ? 'Starting in ' + s : 'Get ready…';
  $('nsub').textContent = !up ? 'Needs a signal to find other players.' : all.length < 2 ? (busy ? 'A match is on now, about ' + Math.max(5, Math.round(busy.left - (now() - busy.at) / 1000)) + ' seconds left. You\'re in the next one.' : 'You\'re the first one here. Send a friend the link.') : all.every(q => q.ready) ? 'Everyone is ready.' : 'Starts sooner when everyone taps ready.';
  const ul = $('nsl'), sig = JSON.stringify(all.slice(0, MAXP)); if (ul.dataset.s !== sig) { ul.dataset.s = sig; ul.textContent = ''; for (let i = 0; i < MAXP; i++) { const p = all[i], li = el('li', p ? 'on' : ''); li.style.setProperty('--h', HUES[i]); li.append(el('i'), el('span', '', p ? p.name + (p.id === ID ? ' (you)' : '') : 'Open'), el('small', '', p && p.ready ? 'Ready' : '')); ul.append(li); } }
  $('nrdy').classList.toggle('on', ready); $('nrdy').textContent = ready ? 'Ready ✓' : 'I\'m ready';
}
link.join(LOBBY, onLobby); setInterval(() => { try { lobbyTick(); } catch (e) { console.warn('lobby', e); } }, 500); paint();
try { if (/[?&]online=1\b/.test((window.parent !== window ? window.parent : window).location.search)) enterLobby(); } catch (e) {}
window.__seNet = { get m() { return M; }, link, wait, id: ID, get host() { return !!(M && M.isHost); } };
})();
