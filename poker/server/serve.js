// The Supabase edge function "poker" runs this file (see index.ts beside it).
import { makeHost } from '../host.js';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json' };
export function makeServer(url, key) {
  const call = async (fn, args) => {
    const r = await fetch(url + '/rest/v1/' + fn, { method: args ? 'POST' : 'GET', headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: args && JSON.stringify(args) });
    if (!r.ok) throw new Error(fn + ' ' + r.status + ' ' + (await r.text()).slice(0, 300));
    const t = await r.text(); return t ? JSON.parse(t) : null;
  };
  const patch = async (id, body) => { const r = await fetch(url + '/rest/v1/poker_players?id=eq.' + id, { method: 'PATCH', headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if (!r.ok) throw new Error('patch ' + r.status) };
  const host = makeHost({
    create: (c, n) => call('rpc/poker_create', { p_code: c, p_name: n }),
    auth: (c, k) => call('rpc/poker_auth', { p_code: c, p_kind: k === 'real' || k === 'bots' ? k : null }),
    rename: (id, name) => patch(id, { name }),
    guard: (id, guard) => patch(id, { guard }),
    reward: (id, what) => call('rpc/poker_reward', { p_id: id, p_what: what }),
    spin: (id, win) => call('rpc/poker_spin', { p_id: id, p_win: win }),
    gone: id => patch(id, { playing: null, playing_at: null }),
    reals: () => call('poker_tables?select=id,pids&kind=eq.real'),
    get: t => call('rpc/poker_get', { p_table: t }),
    commit: (t, k, v, s, d, p) => call('rpc/poker_commit', { p_table: t, p_kind: k, p_version: v, p_state: s, p_deltas: d, p_pids: p })
  });
  return async req => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
    try {
      const text = await req.text(); if (text.length > 2000) throw Object.assign(new Error('big'), { say: 'That request is too big.' });
      return new Response(JSON.stringify(await host(JSON.parse(text))), { headers: cors });
    } catch (e) { if (!e.say) console.error(e); return new Response(JSON.stringify({ error: e.say || 'The dealer dropped the cards. Try again.' }), { status: e.say ? 400 : 500, headers: cors }) }
  };
}
