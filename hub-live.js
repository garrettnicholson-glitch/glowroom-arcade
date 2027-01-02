/* Glowroom hub: other players, live.
   Talks to Supabase Realtime "broadcast" over a plain WebSocket (no library, no database table).
   Everything here is best effort: if the socket can't connect, the hub just stays single player.
   Incoming data comes from other people's browsers, so every field is checked before it is used. */
(function () {
  'use strict';
  const cfg = window.GLOW_SCORES || {};
  const TOPIC = 'realtime:glowroom-hub', WAITROOM = 'realtime:glowroom-star-eater'; // also listens (never talks) to Star Eater's waiting room, for the sign over its cabinet
  const KINDS = ['snow', 'egg', 'pie', 'confetti', 'highfive', 'wave'];
  const MAX_OTHERS = 24, EXPIRE = 9000, KEEPALIVE = 2500, SEND_EVERY = 200;
  const Live = { id: '', others: new Map(), peace: false, bounds: { w: 180, h: 400 }, onprank: null, onemote: null, onchange: null, getMe: null };
  window.GlowLive = Live;
  const waiting = new Map();
  Live.waiting = () => { const t = Date.now(); for (const [id, at] of waiting) if (t - at > 7500) waiting.delete(id); return waiting.size; };

  const rid = () => { const a = new Uint8Array(6); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => a[i] = Math.random() * 256); return Array.from(a, b => (b % 36).toString(36)).join(''); };
  Live.id = rid();
  const cleanName = n => String(n == null ? '' : n).toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 10) || 'GUEST';
  const num = (v, lo, hi) => { v = +v; return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo; };
  const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  Live.look = id => hash(id) % 8;        // which outfit a player wears, the same on every screen
  Live.cleanName = cleanName;

  let lastHello = 0, ws = null, open = false, want = false, ref = 0, hbT = 0, sendT = 0, expT = 0, retry = 0, rtT = 0, sent = null, sentAt = 0, pranked = 0, joinFailed = 0;
  const lastPrank = new Map(), lastEmote = new Map(), lastBoom = new Map(); let emoted = 0;

  const raw = o => { try { ws && ws.readyState === 1 && ws.send(JSON.stringify(o)); } catch (e) {} };
  const bcast = (event, payload) => { if (open) raw({ topic: TOPIC, event: 'broadcast', payload: { type: 'broadcast', event, payload }, ref: String(++ref) }); };
  const changed = () => { if (Live.onchange) try { Live.onchange(); } catch (e) {} };

  function connect() {
    if (Date.now() < joinFailed) return schedule();
    if (!want || ws || !cfg.url || !cfg.key || !window.WebSocket) return;
    let me;
    try { me = new WebSocket(cfg.url.replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(cfg.key) + '&vsn=1.0.0'); } catch (e) { return schedule(); }
    ws = me;
    me.onopen = () => {
      ref = 0;
      raw({ topic: TOPIC, event: 'phx_join', payload: { config: { broadcast: { ack: false, self: false }, presence: { enabled: false, key: '' }, postgres_changes: [], private: false }, access_token: cfg.key }, ref: String(++ref), join_ref: '1' });
    };
    me.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m && m.topic === WAITROOM && m.event === 'broadcast' && m.payload && m.payload.payload) { const p = m.payload.payload, id = String(p.i || ''); if (/^[a-z0-9]{8}$/.test(id)) { if (m.payload.event === 'w') { if (waiting.size < 30) waiting.set(id, Date.now()); } else if (m.payload.event === 'b') waiting.delete(id); else if (m.payload.event === 'g' && Array.isArray(p.p)) p.p.slice(0, 6).forEach(q => q && waiting.delete(String(q[0]))); } return; }
      if (!m || m.topic !== TOPIC) return;
      if (m.event === 'phx_reply' && m.ref === '1') {
        if (m.payload && m.payload.status === 'ok') { open = true; retry = 0; sent = null; startTimers(); sendPos(true);
          raw({ topic: WAITROOM, event: 'phx_join', payload: { config: { broadcast: { ack: false, self: false }, presence: { enabled: false, key: '' }, postgres_changes: [], private: false }, access_token: cfg.key }, ref: 'w1', join_ref: 'w1' }); }
        else { joinFailed = Date.now() + 300000; try { me.close(); } catch (e) {} }   // server said no: leave it alone for 5 minutes
        return;
      }
      if (m.event === 'phx_error' || m.event === 'phx_close') { try { me.close(); } catch (e) {} return; }
      if (m.event === 'broadcast' && m.payload) handle(m.payload.event, m.payload.payload);
    };
    me.onclose = () => { if (ws === me) { ws = null; open = false; stopTimers(); if (Live.others.size) { Live.others.clear(); changed(); } schedule(); } };
    me.onerror = () => { try { me.close(); } catch (e) {} };
  }
  function schedule() { clearTimeout(rtT); if (!want) return; retry++; rtT = setTimeout(connect, Math.min(30000, 1000 * Math.pow(2, Math.min(retry, 5))) + Math.random() * 800); }
  function startTimers() {
    stopTimers();
    hbT = setInterval(() => raw({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) }), 20000);
    sendT = setInterval(() => sendPos(false), SEND_EVERY);
    expT = setInterval(expire, 1000);
  }
  function stopTimers() { clearInterval(hbT); clearInterval(sendT); clearInterval(expT); }

  function sendPos(force) {
    if (!open || !Live.getMe) return;
    const m = Live.getMe(); if (!m) return;
    const p = { i: Live.id, n: cleanName(m.name), x: Math.round(m.x * 2) / 2, y: Math.round(m.y * 2) / 2, f: m.f > 0 ? 1 : -1, m: m.moving ? 1 : 0, pe: Live.peace ? 1 : 0, l: m.l ? m.l.slice(0, 5) : undefined };
    const now = Date.now();
    if (!force && sent && now - sentAt < KEEPALIVE && p.x === sent.x && p.y === sent.y && p.m === sent.m && p.f === sent.f && p.n === sent.n && p.pe === sent.pe && String(p.l) === String(sent.l)) return;
    sent = p; sentAt = now; bcast('p', p);
  }

  function handle(ev, p) {
    if (!p || typeof p !== 'object') return;
    const id = String(p.i || '');
    if (!/^[a-z0-9]{4,12}$/.test(id) || id === Live.id) return;
    const now = Date.now();
    if (ev === 'p') {
      let e = Live.others.get(id);
      if (!e) {
        if (Live.others.size >= MAX_OTHERS) return;
        e = { id, x: num(p.x, 0, Live.bounds.w), y: num(p.y, 0, Live.bounds.h), t: Math.random() * 3 };
        Live.others.set(id, e);
      }
      e.name = cleanName(p.n); e.tx = num(p.x, 0, Live.bounds.w); e.ty = num(p.y, 0, Live.bounds.h);
      e.f = p.f > 0 ? 1 : -1; e.m = p.m ? 1 : 0; e.pe = p.pe ? 1 : 0; e.look = Live.look(id); e.seen = now;
      e.l = Array.isArray(p.l) && p.l.length === 5 && p.l.every(v => Number.isInteger(v) && v >= 0 && v < 100) ? p.l : null;   // skin, hair, shirt, hat, pet
      if (!e.shown) { e.shown = 1; changed(); if (now - lastHello > 1000) { lastHello = now; setTimeout(() => sendPos(true), Math.random() * 300); } }   // newcomer: say where I am right away
    } else if (ev === 'b') {
      if (Live.others.delete(id)) changed();
    } else if (ev === 'e') {
      if (!Live.others.has(id) || !Number.isInteger(p.e) || p.e < 0 || p.e > 30 || now - (lastEmote.get(id) || 0) < 800) return;
      lastEmote.set(id, now); if (lastEmote.size > 60) lastEmote.clear();
      if (Live.onemote) try { Live.onemote(id, p.e); } catch (e) {}
    } else if (ev === 'w') {          // a firework from the roof: where, which colours, which shape
      if (now - (lastBoom.get(id) || 0) < 900) return;
      lastBoom.set(id, now); if (lastBoom.size > 60) lastBoom.clear();
      if (Live.onboom) try { Live.onboom({ x: num(p.x, 10, 170), y: num(p.y, 10, 90), c: Math.floor(num(p.c, 0, 9)), s: Math.floor(num(p.s, 0, 9)) }); } catch (e) {}
    } else if (ev === 'k') {
      if (!KINDS.includes(p.k) || !/^[a-z0-9]{4,12}$/.test(String(p.to || ''))) return;
      if (now - (lastPrank.get(id) || 0) < 1500) return;        // nobody can machine-gun eggs
      lastPrank.set(id, now);
      if (lastPrank.size > 60) lastPrank.clear();
      const from = Live.others.get(id);
      if (Live.onprank) try { Live.onprank({ from: id, fromName: from ? from.name : cleanName(p.n), to: String(p.to), k: p.k }); } catch (e) {}
    }
  }
  function expire() {
    const now = Date.now(); let ch = false;
    for (const [id, e] of Live.others) if (now - e.seen > EXPIRE) { Live.others.delete(id); ch = true; }
    if (ch) changed();
  }

  // call every frame: eases other players toward where they said they are
  Live.update = dt => {
    const k = 1 - Math.exp(-dt * 10);
    for (const e of Live.others.values()) {
      const dx = e.tx - e.x, dy = e.ty - e.y, d = Math.hypot(dx, dy);
      if (d > 60) { e.x = e.tx; e.y = e.ty; } else { e.x += dx * k; e.y += dy * k; }
      e.walk = d > .6 || e.m; e.t += dt;
    }
  };

  // Throw something at someone. Returns false while cooling down.
  Live.prank = (toId, kind) => {
    const now = Date.now();
    if (!open || !KINDS.includes(kind) || now - pranked < 3000) return false;
    pranked = now;
    bcast('k', { i: Live.id, to: toId, k: kind, n: cleanName(Live.getMe ? Live.getMe().name : '') });
    return true;
  };
  Live.emote = i => { const now = Date.now(); if (!open || now - emoted < 1000) return false; emoted = now; bcast('e', { i: Live.id, e: i }); return true; };
  Live.boom = o => { if (open) bcast('w', { i: Live.id, x: o.x, y: o.y, c: o.c, s: o.s }); };
  Live.cooldown = () => Math.max(0, 3000 - (Date.now() - pranked));
  Live.setPeace = on => { Live.peace = !!on; sendPos(true); };
  Live.bye = () => { if (open) bcast('b', { i: Live.id }); };
  Live.connected = () => open;
  Live.start = () => {
    want = true; connect();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { Live.bye(); want = false; clearTimeout(rtT); if (ws) try { ws.close(); } catch (e) {} }
      else { want = true; retry = 0; connect(); }
    });
    addEventListener('pagehide', () => { Live.bye(); });
  };
})();
