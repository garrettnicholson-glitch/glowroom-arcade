// Funk band and table noises, all made live with Web Audio.
const get = k => { try { return localStorage.getItem(k) !== '0' } catch (e) { return true } }, set = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0') } catch (e) { } };
let c = null, mus, sfx, nb, timer, nextT = 0, step = 0; export const on = { music: get('glow-poker-music'), sound: get('glow-poker-sound') };
export function wake() {
  if (c) { if (c.state === 'suspended') c.resume(); return }
  try { c = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return }
  const comp = c.createDynamicsCompressor(); comp.connect(c.destination); mus = c.createGain(); sfx = c.createGain(); mus.gain.value = on.music ? .42 : 0; sfx.gain.value = on.sound ? .7 : 0; mus.connect(comp); sfx.connect(comp);
  nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++)d[i] = Math.random() * 2 - 1;
  nextT = c.currentTime + .1; timer = setInterval(() => { if (c.state !== 'running' || !on.music) { nextT = c.currentTime + .1; return } while (nextT < c.currentTime + .2) { beat(step, nextT + (step % 2 ? SD * .14 : 0)); nextT += SD; step++ } }, 40);
}
export function toggle(k) { on[k] = !on[k]; set('glow-poker-' + k, on[k]); wake(); if (c) (k === 'music' ? mus : sfx).gain.setTargetAtTime(on[k] ? (k === 'music' ? .42 : .7) : 0, c.currentTime, .05) }
document.addEventListener('visibilitychange', () => { if (c) document.hidden ? c.suspend() : c.resume() });
let SD = 60 / 106 / 4, hot = 0; export function heat(h) { hot = h; SD = 60 / [106, 109, 114, 120][h] / 4 } // the band plays up as the pot grows
const hz = m => 440 * 2 ** ((m - 69) / 12);
const env = (t, a, d, p, to) => { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(to); return g };
const noise = (t, d, type, f, p, to) => { const n = c.createBufferSource(), q = c.createBiquadFilter(); n.buffer = nb; q.type = type; q.frequency.value = f; n.connect(q); q.connect(env(t, .002, d, p, to)); n.start(t, Math.random() * .5); n.stop(t + d + .05) };
const tone = (t, d, type, f0, f1, p, to, fl) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + d); let out = env(t, .004, d, p, to); if (fl) { const q = c.createBiquadFilter(); q.type = fl[0]; q.Q.value = fl[3]; q.frequency.setValueAtTime(fl[1], t); q.frequency.exponentialRampToValueAtTime(fl[2], t + d); q.connect(out); out = q } o.connect(out); o.start(t); o.stop(t + d + .05) };
const BASS = [[40, 0, 0, 40, 0, 0, 52, 0, 0, 50, 0, 47, 0, 45, 46, 47], [40, 0, 0, 40, 0, 0, 52, 0, 0, 50, 52, 0, 43, 0, 44, 45], [45, 0, 0, 45, 0, 0, 57, 0, 0, 55, 0, 52, 0, 50, 51, 52], [45, 0, 45, 0, 0, 43, 0, 0, 42, 0, 0, 41, 0, 41, 40, 39]];
const CH = [[67, 71, 74], [67, 71, 74], [67, 73, 76], [67, 73, 76]], WAH = [0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1], HORN = { 0: 1, 3: 1, 22: 1, 25: 1, 28: 1 };
function beat(n, t) {
  const bar = (n >> 4) % 4, s = n % 16, big = (n >> 4) % 8 >= 4;
  if (s === 0 || s === 3 || s === 10) tone(t, .22, 'sine', 150, 44, .9, mus); if (s === 4 || s === 12) { noise(t, .16, 'bandpass', 1900, .6, mus); tone(t, .1, 'triangle', 230, 140, .3, mus) } if (s === 7 || s === 9) noise(t, .05, 'bandpass', 1900, .12, mus);
  noise(t, s % 4 === 2 ? .12 : .03, 'highpass', 8000, s % 4 === 2 ? .16 : .09, mus);
  const b = BASS[bar][s]; if (b) tone(t, SD * 1.7, 'sawtooth', hz(b), hz(b), .42, mus, ['lowpass', 1500, 180, 7]);
  if (WAH[s]) for (const m of CH[bar]) tone(t, SD * .8, 'square', hz(m), hz(m), .045, mus, ['bandpass', s % 4 ? 900 : 2600, s % 4 ? 2600 : 800, 4]);
  if (hot > 0 && (s === 4 || s === 12)) for (const d of [0, .012, .026]) noise(t + d, .09, 'bandpass', 1300, .28, mus);
  if (hot > 1 && s % 2) noise(t, .025, 'highpass', 9500, .1, mus); if (hot > 2 && (s === 6 || s === 14)) tone(t, .2, 'sine', 150, 46, .8, mus);
  if ((big || hot > 1) && HORN[(n % 32)]) for (const m of [64, 67, 71, 76]) tone(t, SD * 1.3, 'sawtooth', hz(m + (bar > 1 ? 5 : 0)), hz(m + (bar > 1 ? 5 : 0)), .06, mus, ['lowpass', 3200, 900, 1]);
}
// turn alarm: skips the normal sound level and turns the band down so it cuts through. n is seconds left.
export function alarm(n) {
  if (!c || c.state !== 'running') return; const t = c.currentTime; if (on.music) { mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(.1, t, .03); mus.gain.setTargetAtTime(.42, t + 1.2, .3) } if (!on.sound) return;
  const hi = n <= 5, beeps = n === 8 ? [0, .13, .26] : n <= 3 ? [0, .22, .44, .66] : hi ? [0, .3] : [0];
  for (const d of beeps) { tone(t + d, .13, 'square', hi ? 1480 : 1050, hi ? 1480 : 1050, .6, c.destination); tone(t + d, .15, 'triangle', hi ? 2960 : 2100, hi ? 2960 : 2100, .5, c.destination) }
}
function scream(t, p) { // a raptor's long falling "keeeeer", with the rasp and the shake
  const d = 1.15, g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + .05); g.gain.setValueAtTime(p, t + .45); g.gain.exponentialRampToValueAtTime(.0001, t + d); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(3300, t); f.frequency.exponentialRampToValueAtTime(2100, t + d); f.Q.value = 1.6; f.connect(g); g.connect(sfx);
  const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 34; lg.gain.value = 130; l.connect(lg); l.start(t); l.stop(t + d);
  for (const [m, v] of [[1, .5], [1.5, .2], [2.01, .16]]) { const o = c.createOscillator(), a = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(2050 * m, t); o.frequency.exponentialRampToValueAtTime(2950 * m, t + .09); o.frequency.setValueAtTime(2900 * m, t + .3); o.frequency.exponentialRampToValueAtTime(1650 * m, t + d); lg.connect(o.frequency); a.gain.value = v; o.connect(a); a.connect(f); o.start(t); o.stop(t + d) }
  const n = c.createBufferSource(), ng = c.createGain(); n.buffer = nb; ng.gain.value = .35; n.connect(ng); ng.connect(f); n.start(t); n.stop(t + d * .8);
}
const shot = t => { noise(t, .09, 'highpass', 1500, 1, sfx); noise(t, .5, 'lowpass', 700, 1, sfx); tone(t, .3, 'sine', 130, 32, 1, sfx) };
const growl = t => { for (const f of [62, 67, 94]) tone(t, 1.5, 'sawtooth', f, f * .7, .4, sfx, ['lowpass', 900, 260, 5]); noise(t, 1.3, 'bandpass', 420, .7, sfx) };
export function play(k) {
  if (!c || !on.sound || c.state !== 'running') return; const t = c.currentTime;
  if (k === 'power') { tone(t, 1.5, 'sawtooth', 48, 190, .3, sfx, ['lowpass', 250, 2200, 3]); noise(t + .1, 1.2, 'bandpass', 2600, .07, sfx); for (let i = 0; i < 9; i++) tone(t + .12 + i * .12, .05, 'triangle', 900 + i * 150, 900 + i * 150, .13, sfx);[52, 59, 64, 68, 71].forEach(m => tone(t + 1.35, .9, 'sawtooth', hz(m), hz(m), .13, sfx, ['lowpass', 4200, 700, 1])); noise(t + 1.35, .7, 'highpass', 5000, .3, sfx) }
  else if (k === 'rise') tone(t, .55, 'sawtooth', 160, 620, .16, sfx, ['lowpass', 500, 3800, 4]);
  else if (k === 'drum' || k === 'drum2') { const d = k === 'drum2' ? 1.45 : .75, n = k === 'drum2' ? 34 : 17; for (let i = 0; i < n; i++) noise(t + d * i / n, .05, 'bandpass', 900 + i * 12, .12 + .4 * i / n, sfx); for (let i = 0; i < (k === 'drum2' ? 4 : 2); i++) { tone(t + i * .36, .14, 'sine', 70, 44, .9, sfx); tone(t + i * .36 + .13, .12, 'sine', 62, 40, .6, sfx) } }
  else if (k === 'slam') { tone(t, .35, 'sine', 120, 34, 1, sfx); noise(t, .12, 'lowpass', 1600, .9, sfx); noise(t, .5, 'highpass', 6000, .2, sfx) }
  else if (k === 'bonus') [76, 80, 83, 88, 83, 88, 92].forEach((m, i) => tone(t + i * .075, .22, 'square', hz(m), hz(m), .1, sfx, ['lowpass', 5000, 1500, 1]));
  else if (k === 'bigwin') { [64, 64, 64, 68, 71, 76].forEach((m, i) => { const d = [0, .14, .28, .42, .62, .84][i]; for (const o of [0, 4, 7]) tone(t + d, i === 5 ? 1.1 : .2, 'sawtooth', hz(m + o), hz(m + o), .11, sfx, ['lowpass', 4500, 1000, 1]) }); for (let i = 0; i < 26; i++) tone(t + .2 + i * .055, .07, 'triangle', 1900 + Math.random() * 1500, 1800, .12, sfx) }
  else if (k === 'eagle') scream(t, .55); else if (k === 'lever') { noise(t, .05, 'lowpass', 900, .5, sfx); tone(t, .12, 'triangle', 190, 90, .4, sfx) } else if (k === 'clunk') { noise(t, .05, 'lowpass', 1400, .55, sfx); tone(t, .08, 'square', 95, 60, .3, sfx) } else if (k === 'guns') [0, .16, .32, .6].forEach(d => shot(t + d)); else if (k === 'bear') growl(t); else if (k === 'jackpot') { scream(t, .7); scream(t + .7, .7); scream(t + 1.5, .7);[1.1, 1.25, 1.4, 2.1].forEach(d => shot(t + d)); growl(t + 2.3) }
  else if (k === 'yours') [784, 1047, 1568].forEach((f, i) => { tone(t + i * .11, .3, 'triangle', f, f, .6, c.destination); tone(t + i * .11, .2, 'square', f, f, .14, c.destination) }); else if (k === 'card') noise(t, .07, 'highpass', 2500, .35, sfx); else if (k === 'chip') for (let i = 0; i < 4; i++) tone(t + i * .045, .06, 'triangle', 2300 + i * 260, 2100, .16, sfx);
  else if (k === 'check') { noise(t, .04, 'lowpass', 600, .8, sfx); noise(t + .1, .04, 'lowpass', 600, .8, sfx) } else if (k === 'fold') noise(t, .16, 'bandpass', 900, .22, sfx);
  else if (k === 'pop') { tone(t, .09, 'sine', 300, 900, .35, sfx); noise(t + .05, .25, 'highpass', 5000, .08, sfx) } else if (k === 'puff') { noise(t, .5, 'bandpass', 700, .25, sfx); noise(t + .6, .9, 'lowpass', 500, .4, sfx) }
  else if (k === 'atm') { for (let i = 0; i < 3; i++) tone(t + i * .12, .07, 'square', 1200, 1200, .08, sfx); for (let i = 0; i < 9; i++) noise(t + .45 + i * .06, .04, 'bandpass', 3000, .3, sfx) } else if (k === 'turn') { tone(t, .12, 'sine', 660, 660, .25, sfx); tone(t + .1, .2, 'sine', 990, 990, .25, sfx) } else if (k === 'win') [64, 67, 71, 76, 79, 83].forEach((m, i) => tone(t + i * .07, .35, 'sawtooth', hz(m), hz(m), .13, sfx, ['lowpass', 4000, 900, 2]));
  else if (k === 'lose') [62, 61, 60, 59].forEach((m, i) => tone(t + i * .16, .22, 'sawtooth', hz(m), hz(m - .6), .1, sfx, ['lowpass', 1400, 500, 3]));
}
