// The bar, the emotes, the card guards and the login treats. Shared by the server and the page.
export const ITEMS = { // hold: stays beside your seat for a few hands
  beer: { i: '🍺', n: 'Cold beer', say: 'Cheers, boys!', hold: 1 }, joint: { i: 'joint', n: 'Joint', say: 'Puff, puff, raise', hold: 1 },
  whisky: { i: '🥃', n: 'Rye, neat', say: 'Smooth', hold: 1 }, wings: { i: '🍗', n: 'Wings', say: 'Sauce on the cards', hold: 1 },
  coffee: { i: '☕', n: 'Double double', say: 'Back in it', hold: 1 }, pizza: { i: '🍕', n: 'Late slice', say: 'Who ordered?', hold: 1 },
  laugh: { i: '😂', n: 'Laugh' }, cry: { i: '😭', n: 'Cry' }, rage: { i: '🤬', n: 'Rage' }, cool: { i: '😎', n: 'Cool' }, clown: { i: '🤡', n: 'Clown' }, fire: { i: '🔥', n: 'Fire' },
  rich: { i: '🤑', n: 'Rich' }, sleep: { i: '😴', n: 'Hurry up' }, clap: { i: '👏', n: 'Clap' }, fish: { i: '🐟', n: 'Fish' }, skull: { i: '💀', n: 'Dead' }, fist: { i: '🤜', n: 'Respect' }
};
export const TICKET = 500, PAN = 6;
const s = (p, k) => (p.stats && p.stats[k]) || 0;
export const GUARDS = [ // [id, picture, name, how you get it, how far along you are, how far you need to go]
  ['penny', '🪙', 'Lucky loonie', 'Play a hand', p => p.hands, 1], ['duck', '🦆', 'Rubber duck', 'Win 5 hands', p => s(p, 'win'), 5], ['beer', '🍻', 'The regular', 'Order 10 things at the bar', p => s(p, 'drink'), 10],
  ['ticket', '🎫', 'Golden ticket', 'Finish the brownie pan', p => s(p, 'ticket'), 1], ['pepper', '🌶️', 'Hot pepper', 'Win an all in', p => s(p, 'allin'), 1], ['boots', '🕺', 'Night fever', 'Play 50 hands', p => p.hands, 50],
  ['shark', '🦈', 'Card shark', 'Win 10 hands off real people', p => s(p, 'rwin'), 10], ['house', '🏠', 'Homeowner', 'Win with a full house', p => s(p, 'boat'), 1], ['snow', '⛄', 'Frosty', 'Play a hand in December', p => s(p, 'snow'), 1],
  ['crown', '👑', 'High roller', 'Hold $5,000', p => p.money, 5000], ['rocket', '🚀', 'Four on the floor', 'Win with four of a kind or better', p => s(p, 'quad'), 1], ['dragon', '🐉', 'Table dragon', 'Win 100 hands', p => s(p, 'win'), 100]];
export const owned = (p, id) => { const g = GUARDS.find(g => g[0] === id); return !!g && g[4](p) >= g[5] };
export const level = p => 1 + Math.floor(Math.sqrt((p.hands || 0) / 4));
// The slot machine: 20 stops on each reel. [how many stops, three of them pay this many times your bet, two pay this many]
// Adds up to 99.4% back over time: about as even as a machine gets. Must match poker_pull in server/schema-5-slot-bets.sql.
export const REELS = { steak: [5, 4, 1], axe: [5, 5, 1], truck: [4, 7, 2], gun: [3, 15, 2], bear: [2, 30, 3], eagle: [1, 100, 5] }, BETS = [0, 5, 10, 25, 50];
const STOPS = Object.entries(REELS).flatMap(([k, v]) => Array(v[0]).fill(k));
export function pull(rnd) { // rnd(n) gives a whole number from 0 to n-1
  const r = [0, 0, 0].map(() => STOPS[rnd(STOPS.length)]); let mult = 0;
  for (const k in REELS) { const n = r.filter(x => x === k).length; if (n === 3) mult = REELS[k][1]; else if (n === 2) mult = REELS[k][2] } return { r, mult };
}
