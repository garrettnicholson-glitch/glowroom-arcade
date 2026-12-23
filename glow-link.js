/* Glowroom live link: one WebSocket to Supabase Realtime "broadcast", shared by as many rooms as a game needs.
   No library and no database table. Best effort: if it can't connect, open() stays false and the game carries on alone.
     const link = GlowLink();
     link.join('room-name', (event, payload) => { ... });   // payload comes from another player's browser: check every field
     link.send('room-name', 'event', { ... });              // only works in a room you joined; you don't hear yourself
     link.open('room-name')  link.leave('room-name')  link.close()
   The free Supabase plan allows 100 live messages a second for the whole arcade, counting each delivery, so keep send rates low. */
(function () {
  'use strict';
  window.GlowLink = function () {
    const cfg = window.GLOW_SCORES || {}, rooms = new Map();
    let ws = null, ref = 0, hb = 0, rt = 0, retry = 0, want = false;
    const raw = o => { try { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); } catch (e) {} };
    function hello(name, r) {
      r.ok = false; r.ref = String(++ref);
      raw({ topic: 'realtime:' + name, event: 'phx_join', ref: r.ref, join_ref: r.ref, payload: { config: { broadcast: { ack: false, self: false }, presence: { enabled: false, key: '' }, postgres_changes: [], private: false }, access_token: cfg.key } });
    }
    function again(name, r, ms) { clearTimeout(r.t); r.t = setTimeout(() => { if (rooms.get(name) === r && ws && ws.readyState === 1) hello(name, r); }, ms); }
    function connect() {
      clearTimeout(rt);
      if (!want || ws || !cfg.url || !cfg.key || !window.WebSocket) return;
      let me; try { me = new WebSocket(cfg.url.replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(cfg.key) + '&vsn=1.0.0'); } catch (e) { return later(); }
      ws = me;
      me.onopen = () => { for (const [n, r] of rooms) hello(n, r); clearInterval(hb); hb = setInterval(() => raw({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) }), 20000); };
      me.onmessage = ev => {
        let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        const name = m && String(m.topic).replace(/^realtime:/, ''), r = rooms.get(name); if (!r) return;
        if (m.event === 'phx_reply') { if (m.ref === r.ref) { if (m.payload && m.payload.status === 'ok') { r.ok = true; retry = 0; } else again(name, r, 5000 + Math.random() * 3000); } }
        else if (m.event === 'phx_error' || m.event === 'phx_close') { r.ok = false; again(name, r, 2000 + Math.random() * 1000); }
        else if (m.event === 'broadcast' && m.payload && m.payload.payload && typeof m.payload.payload === 'object') { try { r.fn(String(m.payload.event), m.payload.payload); } catch (e) { console.warn('live message', e); } }
      };
      me.onclose = () => { if (ws !== me) return; ws = null; clearInterval(hb); for (const r of rooms.values()) r.ok = false; later(); };
      me.onerror = () => { try { me.close(); } catch (e) {} };
    }
    function later() { clearTimeout(rt); if (want) { rt = setTimeout(connect, Math.min(20000, 600 * Math.pow(2, Math.min(retry++, 5))) + Math.random() * 400); } }
    return {
      join(name, fn) { const had = rooms.get(name); if (had) { had.fn = fn; return; } const r = { fn, ok: false }; rooms.set(name, r); want = true; if (ws && ws.readyState === 1) hello(name, r); else connect(); },
      leave(name) { const r = rooms.get(name); if (!r) return; rooms.delete(name); clearTimeout(r.t); raw({ topic: 'realtime:' + name, event: 'phx_leave', payload: {}, ref: String(++ref), join_ref: r.ref }); },
      send(name, event, payload) { const r = rooms.get(name); if (!r || !r.ok) return false; raw({ topic: 'realtime:' + name, event: 'broadcast', payload: { type: 'broadcast', event, payload }, ref: String(++ref), join_ref: r.ref }); return true; },
      open(name) { const r = rooms.get(name); return !!(r && r.ok); },
      close() { want = false; clearTimeout(rt); clearInterval(hb); for (const r of rooms.values()) clearTimeout(r.t); rooms.clear(); const s = ws; ws = null; if (s) try { s.close(); } catch (e) {} }
    };
  };
})();
