// The show: the table powering up, heat that builds with the pot, live odds on an all in, slow rivers, big wins and the announcer.
import { rank } from './engine.js';
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e }, usd = n => '$' + Number(n).toLocaleString('en-US');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const wait = ms => new Promise(r => setTimeout(r, ms));
// every live player's chance, with all the cards face up. Exact once the flop is out, a quick sample before that.
export function odds(hands, board) {
  const used = new Set(hands.flat().concat(board)), rest = []; for (let c = 0; c < 52; c++) if (!used.has(c)) rest.push(c);
  const win = hands.map(() => 0); let n = 0; const count = b => { const v = hands.map(h => rank(h.concat(b))), m = Math.max(...v), w = v.filter(x => x === m).length; v.forEach((x, i) => { if (x === m) win[i] += 1 / w }); n++ };
  const need = 5 - board.length; if (need <= 0) count(board); else if (need === 1) for (const a of rest) count(board.concat(a)); else if (need === 2) { for (let i = 0; i < rest.length; i++) for (let j = i + 1; j < rest.length; j++) count(board.concat(rest[i], rest[j])) }
  else for (let k = 0; k < 900; k++) { for (let i = 0; i < need; i++) { const j = i + Math.floor(Math.random() * (rest.length - i));[rest[i], rest[j]] = [rest[j], rest[i]] } count(board.concat(rest.slice(0, need))) }
  return win.map(w => w / n);
}
// the announcer: the phone's own voice, dropped low
let voice = null, lastSaid = 0; const synth = window.speechSynthesis;
const pickVoice = () => { const v = synth ? synth.getVoices().filter(v => /^en/i.test(v.lang)) : []; voice = v.find(v => /daniel|arthur|aaron|male|david|mark|google uk english male/i.test(v.name) && !/female/i.test(v.name)) || v[0] || null }; if (synth) { pickVoice(); try { synth.addEventListener('voiceschanged', pickVoice) } catch (e) { } }
export function announce(text, on, force) {
  if (!synth || !on || document.hidden || (!force && Date.now() - lastSaid < 1500)) return; lastSaid = Date.now();
  try { synth.cancel(); const u = new SpeechSynthesisUtterance(text); if (voice) u.voice = voice; u.lang = voice ? voice.lang : 'en-US'; u.pitch = .55; u.rate = 1.02; u.volume = 1; synth.speak(u) } catch (e) { }
}
export function makeShow(app) { // app: { art, snd, stage, seats, buzz }
  const { art, snd, stage, seats } = app; let heat = 0, count = 0, potAt = 0, banner = 0;
  const say = (t, f) => announce(t, snd.on.sound, f);
  function shake(big) { if (calm) return; stage.classList.remove('shake', 'quake'); stage.offsetWidth; stage.classList.add(big ? 'quake' : 'shake'); setTimeout(() => stage.classList.remove('shake', 'quake'), big ? 700 : 350) }
  function roll(node, from, to, ms, done) { // numbers spin up instead of jumping
    const id = ++count; if (calm || from === to) { node.textContent = to ? usd(to) : ''; if (done) done(); return } const t0 = performance.now();
    const step = t => { if (node.dataset.roll !== String(id)) return; const k = Math.min(1, (t - t0) / ms), v = Math.round(from + (to - from) * (1 - (1 - k) ** 3)); node.textContent = usd(v); if (k < 1) requestAnimationFrame(step); else if (done) done() }; node.dataset.roll = id; requestAnimationFrame(step);
  }
  return {
    say, shake,
    intro() { // lights down, bulbs race round the rail, sign buzzes on
      heat = 0; potAt = 0; this.heat(null); stage.querySelectorAll('.sign').forEach(x => x.remove()); if (calm) return; art.powerUp(); snd.play('power'); const s = el('div', 'sign'); s.append(el('b', '', 'Funkhouse'), el('span', '', "Let's go")); stage.append(s); setTimeout(() => s.remove(), 2700); setTimeout(() => say('Welcome to the Funkhouse.', true), 900);
    },
    heat(s) { // 0 easy, 1 warm, 2 hot, 3 on fire
      const on = s && s.p !== 'idle' && s.p !== 'done', r = on ? s.pot / 10 : 0, all = on && s.seats.some(x => x && x.in && !x.f && x.a), h = all || r >= 45 ? 3 : r >= 20 ? 2 : r >= 8 ? 1 : 0; if (h === heat && stage.dataset.heat === String(h)) return h;
      if (h > heat && h > 1) snd.play('rise'); heat = h; stage.dataset.heat = h; art.heat(h); snd.heat(h); return h;
    },
    pot(to) { const p = $('pot'); if (to === potAt) { if (p.textContent !== (to ? usd(to) : '')) { p.dataset.roll = 'x'; p.textContent = to ? usd(to) : '' } return } if (to > potAt && potAt) { p.classList.remove('bump'); p.offsetWidth; p.classList.add('bump'); roll(p, potAt, to, 450) } else { p.dataset.roll = 'x'; p.textContent = to ? usd(to) : '' } potAt = to },
    deal(s, x, y) { if (calm || document.hidden) return; const L = s.seats.map((z, i) => i).filter(i => s.seats[i] && s.seats[i].in); for (let r = 0; r < 2; r++) L.forEach((i, k) => { const u = seats[i].e, c = el('div', 'card back dealt'), d = (r * L.length + k) * 65, tx = u.offsetLeft + u.offsetWidth / 2, ty = u.offsetTop + 20; stage.append(c); const a = c.animate([{ transform: `translate(${x}px,${y}px) translate(-50%,-50%) rotate(0)`, opacity: 1 }, { transform: `translate(${tx}px,${ty}px) translate(-50%,-50%) rotate(${300 + k * 25}deg)`, opacity: 1, offset: .85 }, { transform: `translate(${tx}px,${ty}px) translate(-50%,-50%) rotate(360deg)`, opacity: 0 }], { duration: 330, delay: d, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' }); a.onfinish = a.oncancel = () => c.remove(); setTimeout(() => snd.play('card'), d) }) },
    odds(s) { // TV style, only when every hand left is face up
      const L = s.seats.map((x, i) => ({ x, i })).filter(o => o.x && o.x.in && !o.x.f), open = s.p !== 'done' && L.length > 1 && L.every(o => o.x.c); let p = open && odds(L.map(o => o.x.c), s.b); const top = p ? Math.max(...p) : 0;
      seats.forEach((u, i) => { let b = u.e.querySelector('.odds'); const k = open ? L.findIndex(o => o.i === i) : -1; if (k < 0) { if (b) b.remove(); return } if (!b) { b = el('div', 'odds'); u.e.append(b) } const v = p[k], t = v > 0 && v < .01 ? '<1%' : Math.round(v * 100) + '%'; if (b.textContent !== t) { b.textContent = t; b.classList.remove('tick'); b.offsetWidth; b.classList.add('tick') } b.classList.toggle('lead', v === top); b.classList.toggle('dead', v === 0) }); return open;
    },
    async suspense(p) { // hold the next card back on an all in
      stage.classList.add('hush'); snd.play(p === 'river' ? 'drum2' : 'drum'); app.buzz(p === 'river' ? [60, 220, 60, 160, 60, 110, 60, 70, 60] : [50, 180, 50]); await wait(p === 'river' ? 1500 : p === 'turn' ? 1000 : 700); stage.classList.remove('hush');
    },
    slam(p) { snd.play('slam'); shake(p === 'river') },
    bonus(v, grew) { stage.querySelectorAll('.bonus').forEach(x => x.remove()); if (!v) return; const b = el('div', 'bonus', '+' + usd(v) + ' house bonus'); $('mid').prepend(b); if (grew) { snd.play('bonus'); say('House bonus!') } },
    win(v, mine, name, bonus) { // size of the party goes by the size of the pot
      const t = v >= 1000 ? 'Monster pot' : v >= 400 ? 'Huge win' : v >= 150 ? 'Big win' : ''; if (!t || (!mine && v < 400)) return; const id = ++banner;
      setTimeout(() => { if (id !== banner || $('room').hidden) return; stage.querySelectorAll('.bigwin').forEach(x => x.remove()); document.querySelectorAll('#boom').forEach(x => x.remove()); const w = el('div', 'bigwin' + (mine ? '' : ' theirs')), n = el('b', '', usd(0)); w.append(el('span', '', mine ? t + '!' : name + ' takes it'), n); if (bonus) w.append(el('small', '', 'with the ' + usd(bonus) + ' house bonus')); stage.append(w); roll(n, 0, v, mine ? 1300 : 700); if (mine) { snd.play('bigwin'); art.rain(v >= 1000 ? 150 : v >= 400 ? 90 : 45); shake(v >= 400); app.buzz([80, 60, 80, 60, 240]); say(t + '!') } setTimeout(() => w.remove(), mine ? 3300 : 2200) }, 950);
    },
    stop() { banner++; stage.classList.remove('hush'); stage.querySelectorAll('.bigwin,.sign,.bonus,.dealt').forEach(x => x.remove()); this.heat(null); if (synth) try { synth.cancel() } catch (e) { } }
  };
}
