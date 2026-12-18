// Takes a player's request, runs the table, saves the result. Used by the server (with the real
// database) and by the browser (with a throwaway one) when there is no signal.
import { newTable, sit, fillBots, leave, startHand, act, tick, view, BB, MAXBUY, SEATS } from './engine.js';
const oops = m => { const e = new Error(m); e.say = m; return e };
const CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const NAME = /^[A-Z]{3}$/;
export const BAD = ['ASS', 'SEX', 'FUK', 'FCK', 'FUC', 'CUM', 'TIT', 'DIK', 'DCK', 'FAG', 'NIG', 'KKK', 'WTF'];
export function makeHost(db, clock = Date.now) {
  async function table(id, kind, pid, fn) {
    for (let tries = 0; tries < 8; tries++) {
      const row = await db.get(id), s = row ? row.state : newTable(kind), was = JSON.stringify(s), now = clock(), seen = row ? row.seen : {}; seen[pid] = now;
      tick(s, now, seen);
      const err = fn && fn(s, now); tick(s, now, seen);
      if (JSON.stringify(s) === was) { if (err) throw oops(err); return s }
      const deltas = s.deltas; s.deltas = [];
      if (await db.commit(id, kind, row ? row.version : 0, s, deltas, s.seats.filter(x => x && x.pid).map(x => x.pid))) { if (err) throw oops(err); return s }
      await new Promise(r => setTimeout(r, 20 + Math.random() * 60)); // someone else moved first: look again
    }
    throw oops('The table is busy. Try again.');
  }
  return async function handle(q) {
    const name = String(q.name || '').toUpperCase();
    if (q.op === 'new') {
      if (!NAME.test(name) || BAD.includes(name)) throw oops('Pick three different letters.');
      const code = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => CODE[b % 32]).join('');
      const p = await db.create(code, name); return { code, name: p.name, money: p.money };
    }
    const p = await db.auth(String(q.code || ''), q.op === 'leave' || q.op === 'me' ? null : q.kind || 'bots');
    if (!p) throw oops('That player code does not exist.');
    const reply = async (s, since) => { const m = await db.auth(q.code, null); return { money: m.money, name: m.name, clock: clock(), table: s && view(s, p.id, since) } };
    if (q.op === 'me') return reply(null);
    if (q.op === 'rename') { if (!NAME.test(name) || BAD.includes(name)) throw oops('Pick three different letters.'); await db.rename(p.id, name); return reply(null) }
    if (q.kind === 'real') {
      const all = await db.reals(), mine = all.find(t => t.pids.includes(p.id));
      if (q.op === 'sit') {
        if (!mine && p.money < BB) throw oops('You need $' + BB + ' to sit here. Win some off the computers first.');
        const buy = Math.max(BB, Math.min(MAXBUY, p.money, Math.floor(Number(q.buyin)) || 200));
        const open = all.filter(t => t.pids.length < SEATS).sort((a, b) => b.pids.length - a.pids.length);
        const free = ['real-1', 'real-2', 'real-3', 'real-4', 'real-5', 'real-6'].find(id => !all.some(t => t.id === id));
        const id = mine ? mine.id : open.length ? open[0].id : free; if (!id) throw oops('Every table is full right now.');
        let hand = 0;
        const s = await table(id, 'real', p.id, (s, now) => {
          const owed = s.deltas.reduce((t, d) => t + (d.pid === p.id ? d.d : 0), 0), can = Math.min(buy, p.money + owed); // an old hand may have just been settled
          if (can < BB && !s.seats.some(x => x && x.pid === p.id)) return 'You need $' + BB + ' to sit here. Win some off the computers first.';
          if (sit(s, { pid: p.id, name: p.name, look: p.look, stack: can }, now) < 0) return 'That table just filled up. Try again.'; hand = s.seq - 1 });
        return reply(s, Math.max(0, hand));
      }
      if (!mine) return reply(null);
      if (q.op === 'leave') { await table(mine.id, 'real', p.id, (s, now) => { leave(s, s.seats.findIndex(x => x && x.pid === p.id), now) }); await db.gone(p.id); return reply(null) }
      const s = await table(mine.id, 'real', p.id, (s, now) => move(s, now));
      return reply(s, q.since);
    }
    const id = 'bots:' + p.id;
    if (q.op === 'leave') { await db.gone(p.id); return reply(null) }
    const s = await table(id, 'bots', p.id, (s, now) => {
      if (q.op === 'sit') { sit(s, { pid: p.id, name: p.name, look: p.look, stack: 200 }, now); fillBots(s, 4); if (s.phase === 'idle') startHand(s, now); return }
      if (q.op === 'next') { if (s.phase === 'done' && q.n === s.n) startHand(s, now); return }
      return move(s, now);
    });
    return reply(s, q.since);
    function move(s, now) {
      if (q.op !== 'act') return;
      const i = s.seats.findIndex(x => x && x.pid === p.id); if (i < 0) return 'You are not at this table.';
      s.seats[i].idle = 0; s.seats[i].gone = false;
      if (q.k !== s.k) return 'Too late, the table moved on.'; // also stops a double tap from acting twice
      return act(s, i, q.type, q.amount, now);
    }
  };
}
// an in-memory stand-in for the database
export function memoryDb(clock = Date.now) {
  const P = [], T = {}; const copy = o => JSON.parse(JSON.stringify(o));
  return {
    P, T,
    create: async (code, name) => { const p = { id: 'p' + P.length, code, name, money: 1000, look: P.length % 8, at: clock(), hands: 0 }; P.push(p); return copy(p) },
    auth: async (code, kind) => { const p = P.find(p => p.code === code); if (p && kind) p.at = clock(); return p ? copy(p) : null },
    rename: async (id, n) => { P.find(p => p.id === id).name = n }, gone: async id => { P.find(p => p.id === id).at = 0 },
    reals: async () => Object.entries(T).filter(([, t]) => t.kind === 'real').map(([id, t]) => ({ id, pids: t.pids })),
    get: async id => T[id] ? { state: copy(T[id].state), version: T[id].version, seen: Object.fromEntries(P.map(p => [p.id, p.at])) } : null,
    commit: async (id, kind, v, state, deltas, pids) => { if ((T[id] ? T[id].version : 0) !== v) return false; T[id] = { kind, version: v + 1, state: copy(state), pids }; for (const d of deltas) { const p = P.find(p => p.id === d.pid); p.money = Math.max(0, p.money + d.d); p.hands++ } return true }
  };
}
