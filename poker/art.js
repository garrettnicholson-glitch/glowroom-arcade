// The look of the place: carpet, table, bulbs, disco light, and the regulars' faces.
const C = { plum: '#2a0a2e', orange: '#ff6a1a', gold: '#ffb81c', pink: '#e5157a', teal: '#12b5a6', cream: '#fff1d0' };
const FACE = [
  ['#8a4b2a', '#1a0d0a', '#12b5a6', 'afro', 'shades'], ['#6b3820', '#2a1208', '#ff6a1a', 'afro', 'hoops'], ['#f0c39a', '#a8321a', '#7a2bd0', 'long', 'wink'], ['#e8b088', '#4a2a12', '#ffb81c', 'bald', 'stache'],
  ['#d99b6c', '#120a08', '#e5157a', 'slick', 'burns'], ['#f4cfae', '#ffd76a', '#1b7fd6', 'long', 'stars'], ['#c98a5a', '#7a4418', '#2c9a4a', 'mop', 'band'], ['#b06a40', '#e8e0d8', '#ff4d4d', 'slick', 'shades']];
export function face(i) {
  const [sk, hr, bg, hair, x] = FACE[((i % 8) + 8) % 8], eye = '<circle cx="24" cy="31" r="2.4"/><circle cx="40" cy="31" r="2.4"/>';
  const H = { afro: `<circle cx="32" cy="24" r="22" fill="${hr}"/>`, long: `<path d="M12 60V28a20 20 0 0 1 40 0v32z" fill="${hr}"/>`, bald: '', slick: '', mop: `<path d="M11 44V28a21 21 0 0 1 42 0v16z" fill="${hr}"/>` }[hair];
  const F = { afro: '', long: `<path d="M18 26c4-9 12-9 14-9s10 0 14 9c-8-5-20-5-28 0" fill="${hr}"/>`, bald: '', slick: `<path d="M16 28c-1-18 32-20 32-1-6-8-20-10-32 1" fill="${hr}"/>`, mop: `<path d="M15 29c2-16 32-16 34 0-10-5-24-5-34 0" fill="${hr}"/>` }[hair];
  const X = { shades: '<path d="M16 27h32v3c0 8-13 8-14 1h-4c-1 7-14 7-14-1z" fill="#16041b"/><path d="M20 29h5M38 29h5" stroke="#ffb81c" stroke-width="2"/>',
    hoops: eye + '<circle cx="15" cy="43" r="5" fill="none" stroke="#ffb81c" stroke-width="2.5"/><circle cx="49" cy="43" r="5" fill="none" stroke="#ffb81c" stroke-width="2.5"/>',
    wink: '<circle cx="24" cy="31" r="2.4"/><path d="M36 31q4 3 8 0" fill="none" stroke="#16041b" stroke-width="2.5"/>', stache: eye + `<path d="M20 43c4-6 10-5 12-2 2-3 8-4 12 2-4 2-9 1-12-1-3 2-8 3-12 1" fill="${hr}"/>`,
    burns: eye + `<path d="M16 28h5l1 17-5-4zM48 28h-5l-1 17 5-4z" fill="${hr}"/>`, stars: '<path d="M24 24l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5zM40 24l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z" fill="#e5157a"/>', band: eye + '<path d="M15 22h34v5H15z" fill="#e5157a"/>' }[x];
  return `<svg viewBox="0 0 64 64" fill="#16041b" aria-hidden="true"><path d="M0 0h64v64H0z" fill="${bg}"/>${H}<path d="M14 64c0-12 36-12 36 0z" fill="${C.cream}"/><path d="M27 46h10v10H27z" fill="${sk}"/><ellipse cx="32" cy="33" rx="16" ry="18" fill="${sk}"/>${F}${X}<path d="M27 ${x === 'stache' ? 46 : 43}q5 4 10 0" fill="none" stroke="#16041b" stroke-width="2.2" stroke-linecap="round"/></svg>`;
}
const pill = (g, x, y, a, b) => { g.beginPath(); g.roundRect(x - a, y - b, a * 2, b * 2, Math.min(a, b)) };
export function makeArt(still, fx) {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let W = 0, H = 0, T = null, bulbs = [], party = 0, bits = [], run = false, heat = 0, warm = 0, ph = 0, born = -99;
  const dots = Array.from({ length: 46 }, (_, i) => ({ a: i * 2.4, r: .12 + ((i * 37) % 100) / 100 * .95, s: 5 + (i * 13) % 9, c: ['#fff', C.gold, '#ff7ac0', '#7ff5e8'][i % 4] }));
  function size() {
    const r = still.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return; W = r.width; H = r.height;
    for (const c of [still, fx]) { c.width = W * d; c.height = H * d; c.getContext('2d').setTransform(d, 0, 0, d, 0, 0) }
    const tall = H > W * .9, m = tall ? 34 : 60;
    T = { x: W / 2, y: H * (tall ? .455 : .47), a: Math.min(W / 2 - m, 520), b: Math.min(H * (tall ? .36 : .34), 520) }; T.a = tall ? T.a : Math.min(T.a, T.b * 2.5);
    paint(); run || (run = true, requestAnimationFrame(loop));
  }
  function paint() {
    const g = still.getContext('2d'), { x, y, a, b } = T;
    // shag carpet: big interlocking seventies rings
    g.fillStyle = '#3a0f26'; g.fillRect(0, 0, W, H); const t = 76;
    for (let r = -1, j = 0; r * t * .5 < H + t; r++, j++) for (let c = -1; c * t < W + t; c++) { const cx = c * t + (j % 2) * t / 2, cy = r * t * .5; for (const [k, col] of [[.5, '#7a2a12'], [.4, '#3a0f26'], [.31, '#a5461a'], [.2, '#5c1230'], [.1, '#c98a1c']]) { g.fillStyle = col; g.beginPath(); g.arc(cx, cy, t * k, 0, 7); g.fill() } }
    let v = g.createRadialGradient(x, y, b * .5, x, y, Math.max(W, H) * .75); v.addColorStop(0, '#16041b55'); v.addColorStop(1, '#16041be6'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    // rail
    g.save(); g.shadowColor = '#000'; g.shadowBlur = 40; g.shadowOffsetY = 16; pill(g, x, y, a + 24, b + 24); g.fillStyle = '#000'; g.fill(); g.restore();
    v = g.createLinearGradient(x - a, y - b, x + a, y + b);[[0, '#fff0b0'], [.25, '#c8860a'], [.5, '#ffe27a'], [.75, '#a86404'], [1, '#ffe9a0']].forEach(s => v.addColorStop(...s)); pill(g, x, y, a + 24, b + 24); g.fillStyle = v; g.fill();
    const w = g.createLinearGradient(0, y - b, 0, y + b); w.addColorStop(0, '#d0146e'); w.addColorStop(.5, '#7d0a46'); w.addColorStop(1, '#a80f5a'); pill(g, x, y, a + 20, b + 20); g.fillStyle = w; g.fill(); // leopard print on the padding
    g.save(); pill(g, x, y, a + 20, b + 20); g.clip(); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let yy = y - b - 20; yy < y + b + 20; yy += 11) for (let xx = x - a - 20; xx < x + a + 20; xx += 13) { const X = xx + rnd() * 9, Y = yy + rnd() * 7, r = 3 + rnd() * 2.2, q = rnd() * 6.3; if (Math.abs(X - x) < a - 60 && Math.abs(Y - y) < b - 60) continue; g.fillStyle = '#ffb81c88'; g.beginPath(); g.arc(X, Y, r * .7, 0, 7); g.fill(); g.strokeStyle = '#2a0418'; g.lineWidth = 2; g.beginPath(); g.arc(X, Y, r, q, q + 2); g.stroke(); g.beginPath(); g.arc(X, Y, r, q + 2.9, q + 5.2); g.stroke() }
    const sh = g.createLinearGradient(0, y - b - 20, 0, y - b + 60); sh.addColorStop(0, '#ffffff55'); sh.addColorStop(1, '#ffffff00'); g.fillStyle = sh; g.fillRect(0, 0, W, H); g.restore();
    pill(g, x, y, a + 3, b + 3); g.fillStyle = v; g.fill();
    // felt with the supergraphic sweeping across it
    g.save(); pill(g, x, y, a, b); g.clip(); g.fillStyle = '#4a1a86'; g.fillRect(x - a, y - b, a * 2, b * 2);
    for (let i = 0; i < 28; i += 2) { g.fillStyle = '#5a24a0'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, a + b, i * Math.PI / 14, (i + 1) * Math.PI / 14); g.fill() }
    const sw = Math.min(a, b) * .13; g.lineWidth = sw + 1; g.lineCap = 'butt';
    [C.pink, C.orange, C.gold, C.cream, C.teal].forEach((c, i) => { const o = (i - 2) * sw; g.strokeStyle = c; g.beginPath(); g.moveTo(x - a - 20, y + b * .62 + o); g.lineTo(x - a * .35, y + b * .62 + o); g.arcTo(x + o, y + b * .62 + o, x + o, y, sw * 3.4 + o); g.lineTo(x + o, y - b * .2); g.arcTo(x + o, y - b * .62 + o, x + a, y - b * .62 + o, sw * 3.4 - o); g.lineTo(x + a + 20, y - b * .62 + o); g.stroke() });
    v = g.createRadialGradient(x, y, 10, x, y, Math.max(a, b)); v.addColorStop(0, '#2a0a4a99'); v.addColorStop(.45, '#2a0a4a2e'); v.addColorStop(1, '#12031fb0'); g.fillStyle = v; g.fillRect(x - a, y - b, a * 2, b * 2); g.restore();
    pill(g, x, y, a - 12, b - 12); g.strokeStyle = '#ffb81c66'; g.lineWidth = 2; g.stroke();
    // evenly spaced bulbs round the rail
    bulbs = []; const A = a + 12, B = b + 12, R = Math.min(A, B), sx = A - R, sy = B - R, per = 4 * (sx + sy) + 2 * Math.PI * R, n = Math.round(per / 26);
    for (let i = 0; i < n; i++) { let d = i / n * per; const q = [[2 * sx, p => [x - sx + p, y - B]], [Math.PI * R / 2, p => [x + sx + R * Math.sin(p / R), y - sy - R * Math.cos(p / R)]], [2 * sy, p => [x + A, y - sy + p]], [Math.PI * R / 2, p => [x + sx + R * Math.cos(p / R), y + sy + R * Math.sin(p / R)]], [2 * sx, p => [x + sx - p, y + B]], [Math.PI * R / 2, p => [x - sx - R * Math.sin(p / R), y + sy + R * Math.cos(p / R)]], [2 * sy, p => [x - A, y + sy - p]], [Math.PI * R / 2, p => [x - sx - R * Math.cos(p / R), y - sy - R * Math.sin(p / R)]]]; for (const [len, f] of q) { if (d <= len) { bulbs.push(f(d)); break } d -= len } }
  }
  let lastT = 0;
  function loop(t) {
    requestAnimationFrame(loop); if (!T || document.hidden || !still.offsetParent || t - lastT < 30) return; const dt = Math.min(.1, (t - lastT) / 1000); lastT = t; t /= 1000; const g = fx.getContext('2d'); g.clearRect(0, 0, W, H);
    const hot = party > t ? 1 : 0; warm += (heat - warm) * Math.min(1, dt * 2.5); if (!calm) ph += dt * (hot ? 4.2 : 1 + warm * .75); const st = Math.floor(ph * (hot ? 3.4 : 5)), up = calm ? 9 : t - born; // up: seconds since the table was switched on
    if (warm > .05) { // the rail glows hotter as the pot grows
      const k = warm / 3, p = .55 + .45 * Math.sin(t * (3 + warm * 2)); g.save(); pill(g, T.x, T.y, T.a - 4, T.b - 4); g.lineWidth = 10 + 12 * k; g.strokeStyle = warm > 2.2 ? '#ff3b1f' : warm > 1.2 ? '#ff8a1a' : '#ffb81c'; g.globalAlpha = (calm ? .4 : p) * .75 * k; g.shadowColor = g.strokeStyle; g.shadowBlur = 26; g.stroke(); g.restore();
      if (warm > 1.4 && !calm) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const a = Math.PI / 2 + Math.sin(ph * .55 + i * 1.7) * 1.05, L = Math.hypot(W, H); g.globalAlpha = .1 * (warm - 1); g.fillStyle = [C.pink, C.gold, C.teal, C.orange][i]; g.beginPath(); g.moveTo(W / 2, 10); g.lineTo(W / 2 + Math.cos(a - .07) * L, Math.sin(a - .07) * L); g.lineTo(W / 2 + Math.cos(a + .07) * L, Math.sin(a + .07) * L); g.fill() } g.restore() }
    }
    if (up < 2.2) { g.fillStyle = '#0b020e'; g.globalAlpha = up < 1 ? .86 : .86 * (1 - (up - 1) / 1.2); g.fillRect(0, 0, W, H); g.globalAlpha = 1 }
    bulbs.forEach(([x, y], i) => { if (up < 1.3 && i / bulbs.length > up / 1.2) return; const on = up < 1.5 || hot ? (i + st) % 2 : (i + st) % 4 < 2; g.fillStyle = on ? '#fff6c8' : '#8a4a10'; if (on) { g.globalAlpha = .3; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); g.globalAlpha = 1 } g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill() });
    // light thrown by the mirror ball
    g.globalCompositeOperation = 'lighter'; const R = Math.hypot(W, H) * .6;
    for (const d of dots) { const a = d.a + (calm ? 0 : ph * .17), x = W / 2 + Math.cos(a) * d.r * R, y = H * .1 + Math.abs(Math.sin(a * .5 + d.r)) * d.r * R * 1.25; g.globalAlpha = (hot ? .55 : .27 + warm * .06) * Math.min(1, up / 2); g.fillStyle = d.c; g.beginPath(); g.ellipse(x, y, d.s * 1.2, d.s * .8, a, 0, 7); g.fill() }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; ball(g, t, up < 1.4 ? (1 - Math.min(1, up / 1.1)) ** 2 * -70 : 0);
    bits = bits.filter(b => b.y < H + 20); for (const b of bits) { b.vy += 520 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.w * dt; g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c; if (b.coin) { const w = Math.abs(Math.cos(b.r * 2)) * 9 + 1.5; g.rotate(-b.r); g.beginPath(); g.ellipse(0, 0, w, 10, 0, 0, 7); g.fill(); g.fillStyle = '#b87408'; g.beginPath(); g.ellipse(0, 0, w * .6, 6.5, 0, 0, 7); g.fill() } else g.fillRect(-5, -3, 10, 6); g.restore() }
  }
  function ball(g, t, drop) { // hangs over the top of the table
    const r = Math.min(26, H * .045), x = W / 2, y = r * .55 + (drop || 0), rot = calm ? 0 : ph * .5; g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.fillStyle = '#3a3550'; g.fillRect(x - r, y - r, r * 2, r * 2);
    for (let i = -5; i <= 5; i++) { const la = i * .28, ry = Math.cos(la) * r; for (let j = 0; j < 24; j++) { const lo = j * Math.PI / 12 + rot, z = Math.cos(lo); if (z < 0) continue; const s = Math.sin(j * 7.3 + i * 3.1 + Math.floor(rot * 6)); g.fillStyle = s > .75 ? '#fff' : s > .2 ? '#c9c2e8' : s > -.4 ? '#8d7fc0' : '#ff9ad0'; g.fillRect(x + Math.sin(lo) * ry - z * r * .1, y + Math.sin(la) * r - r * .11, z * r * .22, r * .22) } } g.restore();
  }
  new ResizeObserver(size).observe(still);
  return { size, get table() { return T }, get w() { return W }, get h() { return H }, heat(h) { heat = h }, powerUp() { born = performance.now() / 1000 }, rain(n) { if (!calm) for (let i = 0; i < n; i++) bits.push({ coin: 1, x: Math.random() * W, y: -20 - Math.random() * H * 1.1, vx: (Math.random() - .5) * 40, vy: 60 + Math.random() * 120, r: Math.random() * 6, w: 3 + Math.random() * 5, c: i % 3 ? '#ffd23a' : '#ffb81c' }) }, celebrate(x, y, n) { party = performance.now() / 1000 + 2.6; if (!calm) for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = 220 + Math.random() * 380; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 0, w: (Math.random() - .5) * 16, c: [C.gold, C.pink, C.teal, C.orange, '#fff'][i % 5] }) } } };
}
