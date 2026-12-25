/* Glowroom hub, winter dress-up. It only draws, and only while HubArt.season() says so:
   snow (December to the end of February): snow on the floor and cabinets, snowfall, the ice rink, snowballs
   xmas (December 1 to January 6): candy cane path, lights, the big tree with a daily present, sleigh, Santa hats
   Nothing here needs taking down: when the dates pass, the hub goes back to normal by itself. */
(function () {
'use strict';
let g = null; const sin = Math.sin, cos = Math.cos, fl = Math.floor, abs = Math.abs;
const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, h01 = n => { const s = sin(n * 127.1) * 43758.5; return s - fl(s); };
const BULB = ['#ff4d5e', '#3ddc84', '#ffd84a', '#4dc8ff', '#ff9ecf'], SNOW = '#f4f9ff', SHADE = '#b9d2f2';
// a lumpy bank of snow sitting on a line, hi pixels at its tallest
const bank = (x, y, w, hi, s) => { for (let i = 0; i < w; i++) { const k = Math.min(1, Math.min(i, w - 1 - i) / 3 + .35), h = Math.max(1, Math.round((hi * .55 + hi * .45 * sin(i * .55 + s)) * k)); R(SNOW, x + i, y - h, 1, h); if (h > 1) R(SHADE, x + i, y - 1, 1, 1); } };

// ---- once, onto the still background ----
function room(ctx, W, WH, WALL, WIN, F, S) {
  g = ctx; R('rgba(70,130,255,.13)', 0, WALL, W, WH - WALL);
  for (let i = 0; i < 420; i++) { const x = fl(h01(i) * W), y = WALL + 4 + fl(h01(i + 900) * (WH - WALL - 8)); if (x > 70 && x < 109) continue; R(i % 3 ? 'rgba(220,236,255,.28)' : 'rgba(255,255,255,.5)', x, y, 1 + i % 2, 1); }
  for (const side of [0, 1]) for (let y = WALL + 2; y < WH - 4; y++) { const w = Math.max(1, Math.round((6 + 3.5 * sin(y * .09 + side * 2) + 2 * sin(y * .31 + side)) * (y > F.y - 4 && y < F.y + F.h + 4 ? .22 : 1))); R(SNOW, side ? W - w : 0, y, w, 1); R(SHADE, side ? W - w : w - 1, y, 1, 1); }
  bank(0, WALL + 3, W, 5, 1); bank(0, WIN - 1, W, 4, 3); for (let x = 0; x < W; x += 1) if (h01(x) > .72) R('rgba(255,255,255,.55)', x, WIN + 2 + fl(h01(x + 5) * 34), 1, 1);
  for (const [cx, d] of [[0, 1], [W, -1], [44, 1], [44, -1], [135, 1], [135, -1]]) for (let i = 0; i < 9; i++) for (let j = 0; j < 9 - i; j++) if (h01(i * 9 + j + cx) > .35) R('rgba(225,240,255,.5)', cx + d * (i + 1), WIN - 3 - j, 1, 1);
  if (S.xmas) for (let y = WALL; y < WH - 6; y++) for (const x of [71, 107]) R(((y + (x > 90 ? y : 0) * 0) >> 2) % 2 ? '#ff3b4e' : '#ffffff', x, y, 2, 1);
  // snowbanks round the rink
  bank(F.x - 4, F.y - 1, F.w + 8, 4, 2); for (let y = 0; y < F.h + 4; y++) { const w = 2 + fl(abs(sin(y * .4)) * 2); R(SNOW, F.x - 3 - w, F.y - 1 + y, w, 1); R(SNOW, F.x + F.w + 3, F.y - 1 + y, w, 1); } bank(F.x - 4, F.y + F.h + 4, F.w + 8, 4, 5);
}
// ---- on top of a cabinet ----
function cab(ctx, x, top, w, t, s, xmas) {
  g = ctx; bank(x - 1, top + 2, w + 2, 3, s); for (let i = 0; i < 7; i++) { const q = x + 1 + fl(h01(s * 9 + i) * (w - 2)), l = 1 + fl(h01(s * 5 + i) * 4); R('#dff0ff', q, top + 1, 1, l); R('#a8ceff', q, top + 1 + l, 1, 1); }
  if (xmas) for (let i = 0; i < 6; i++) for (const e of [0, 1]) { const on = (i + e + fl(t * 1.8)) % 3; R(on ? BULB[(i + e * 2 + s) % 5] : '#3a3560', e ? x + w - 2 : x, top + 11 + i * 5, 2, 2); }
  bank(x + 1, top + 47, 8, 3, s + 2); bank(x + w - 10, top + 47, 9, 3, s + 4);
}
function hat(ctx, x, y, f) { g = ctx; const d = f < 0 ? -1 : 1; R('#ffffff', x - 3, y, 6, 1); R('#e0202e', x - 2, y - 2, 5, 2); R('#e0202e', x - (d > 0 ? 3 : 0), y - 3, 3, 1); R('#ffffff', d > 0 ? x - 4 : x + 3, y - 2, 1, 1); }
// ---- the sky ----
function sky(ctx, T, W, H, xmas, night) {
  g = ctx; if (night) for (let i = 0; i < W; i += 2) { const k = sin(i * .05 + T * .35) + sin(i * .021 - T * .22), y = 16 + k * 6, l = 14 + 7 * sin(i * .08 + T * .6), a = .07 + .06 * sin(i * .04 + T * .5); R('rgba(90,255,190,' + a.toFixed(3) + ')', i, y, 2, l); R('rgba(170,120,255,' + (a * .7).toFixed(3) + ')', i, y - 6, 2, l * .6); }
  if (!xmas) return; const u = (T % 26) / 13; if (u > 1) return; const x = -44 + u * (W + 88), y = 40 - sin(u * 3.14) * 20;
  for (let i = 0; i < 9; i++) R(BULB[(i + fl(T * 8)) % 3 + 2], x - 6 - i * 3, y + 5 + sin(i + T * 6) * 2, 1, 1);
  R('#b0121f', x, y + 2, 9, 3); R('#ffd84a', x - 1, y + 6, 11, 1); R('#8a5a2a', x, y - 2, 4, 4); R('#e0202e', x + 4, y - 1, 3, 3); R('#f2c9a0', x + 5, y - 3, 2, 2); R('#e0202e', x + 4, y - 5, 3, 2);
  for (let i = 0; i < 3; i++) { const X = x + 14 + i * 9, Y = y + Math.round(sin(T * 9 + i)), k = fl(T * 9 + i) % 2; R('#c9a06a', X - 5, y + 3, 5, .5); R('#8a5a2a', X, Y + 1, 5, 3); R('#8a5a2a', X + 4, Y - 1, 3, 2); R('#e8d0a0', X + 4, Y - 3, 1, 2); R('#e8d0a0', X + 6, Y - 3, 1, 2); R('#8a5a2a', X + (k ? 0 : 1), Y + 4, 1, 2); R('#8a5a2a', X + (k ? 4 : 3), Y + 4, 1, 2); if (i === 2) R('#ff2a3a', X + 7, Y, 1, 1); }
}
// ---- the big tree ----
function bigTree(ctx, c, t, ready, near) {
  g = ctx; const x = c.cx, b = c.base; R('rgba(0,0,0,.4)', x - 19, b - 1, 38, 4); R('#6a3f1a', x - 3, b - 8, 6, 8);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 14; j++) { const w = 2 + fl(j * .8) + i * 3, y = b - 49 + i * 9 + j; R(j > 11 ? '#17653a' : j % 4 === 3 ? '#2ea35a' : '#238a4a', x - w, y, w * 2 + 1, 1); if (j < 4) R(SNOW, x - w, y, 2, 1), R(SNOW, x + w - 1, y, 2, 1); }
  for (let i = 0; i < 30; i++) { const v = i / 30, w = 2 + v * 15, X = Math.round(x + sin(i * 2.4) * w), Y = Math.round(b - 44 + v * 35), on = (i + fl(t * 2)) % 4; R(on ? BULB[i % 5] : '#1f5a38', X, Y, 2, 2); }
  for (let i = 0; i < 3; i++) for (let q = -1; q <= 1; q += .08) { const w = 7 + i * 4; R('#ffe9a8', Math.round(x + q * w), Math.round(b - 38 + i * 10 + (1 - q * q) * 3 + q * 2), 1, 1); }
  const s = 1 + .3 * sin(t * 4); g.fillStyle = '#ffd84a'; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 - 1.571; g.beginPath(); g.moveTo(x + .5 + cos(a) * 5 * s, b - 50 + sin(a) * 5 * s); g.lineTo(x + .5 + cos(a + .7) * 2, b - 50 + sin(a + .7) * 2); g.lineTo(x + .5 + cos(a - .7) * 2, b - 50 + sin(a - .7) * 2); g.fill(); } R('#fff8d8', x - 1, b - 51, 3, 3);
  const box = (X, Y, w, h, c1, c2) => { R(c1, X, Y - h, w, h); R(c2, X + (w >> 1) - 1, Y - h, 2, h); R(c2, X, Y - (h >> 1) - 1, w, 1); R(c2, X + (w >> 1) - 3, Y - h - 2, 2, 2); R(c2, X + (w >> 1) + 1, Y - h - 2, 2, 2); };
  box(x - 18, b + 1, 10, 7, '#e0202e', '#ffd84a'); box(x + 8, b + 1, 11, 6, '#3b82f6', '#ffffff'); const j = ready ? abs(sin(t * 5)) * 3 : 0; box(x - 6, b + 3 - Math.round(j), 12, 8, ready ? '#c58bff' : '#5a4a7a', ready ? '#fff1a8' : '#8a7aa8');
  if (near) { const a = .6 + .4 * sin(t * 8); g.fillStyle = 'rgba(255,255,255,' + a + ')'; g.fillRect(x - 20, b + 5, 40, 1); }
}
function snowman(ctx, x, y, t) { g = ctx; const d = (cx, cy, r) => { for (let i = -r; i <= r; i++) { const w = Math.round(Math.sqrt(r * r + r * .6 - i * i)); R(SNOW, cx - w, cy + i, w * 2 + 1, 1); R(SHADE, cx - w, cy + i, 1, 1); } }; R('rgba(0,0,0,.35)', x - 6, y - 1, 13, 2); d(x, y - 5, 5); d(x, y - 13, 3); R('#1b1332', x - 1, y - 14, 1, 1); R('#1b1332', x + 1, y - 14, 1, 1); R('#ff8a3d', x, y - 13, 3, 1); R('#1b1332', x - 3, y - 17, 7, 1); R('#1b1332', x - 2, y - 21, 5, 4); R('#e0202e', x - 2, y - 18, 5, 1); R('#e0202e', x - 3, y - 10, 7, 1); R('#e0202e', x + 2, y - 10, 1, 4); R('#7a4b1d', x - 9, y - 10 + Math.round(sin(t * 3)), 4, 1); R('#7a4b1d', x + 6, y - 9, 3, 1); R('#1b1332', x, y - 7, 1, 1); R('#1b1332', x, y - 4, 1, 1); }
// ---- the rink: scratches and shine over the lit tiles ----
function ice(ctx, F, t) { g = ctx; R('rgba(205,232,255,.24)', F.x, F.y, F.w, F.h); for (let i = 0; i < 16; i++) { const x = F.x + 4 + h01(i) * (F.w - 26), y = F.y + 3 + h01(i + 40) * (F.h - 6); for (let k = 0; k < 14; k++) R('rgba(255,255,255,.3)', x + k, y + sin(k * .22 + i) * 2.5, 1, .5); } const s = (t * 22) % (F.w + 70) - 35; g.save(); g.beginPath(); g.rect(F.x, F.y, F.w, F.h); g.clip(); g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.moveTo(F.x + s, F.y); g.lineTo(F.x + s + 14, F.y); g.lineTo(F.x + s - 8, F.y + F.h); g.lineTo(F.x + s - 22, F.y + F.h); g.fill(); g.restore(); }
// ---- falling snow, in front of everything ----
function fall(ctx, T, W, y0, H, n) { g = ctx; for (let i = 0; i < n; i++) { const big = i % 5 === 0, sp = (big ? 26 : 13) + h01(i) * 12, x = ((h01(i + 3) * W + sin(T * .8 + i) * 7 + T * 3) % W + W) % W, y = ((h01(i + 77) * (H + 10) + T * sp - y0 * (big ? 1 : .8)) % (H + 10) + H + 10) % (H + 10) - 5; R(big ? 'rgba(255,255,255,.85)' : 'rgba(225,238,255,.55)', x, y0 + y, big ? 1.4 : 1, big ? 1.4 : 1); } }
const greeting = d => { const m = d.getMonth() + 1, q = d.getDate(); return m === 12 && q <= 25 ? 'MERRY CHRISTMAS' : m === 1 && q <= 6 || m === 12 && q === 31 ? 'HAPPY NEW YEAR' : m === 12 ? 'HAPPY HOLIDAYS' : 'ARCADE'; };
window.HubWinter = { room, cab, hat, sky, bigTree, snowman, ice, fall, greeting, BULB };
})();
