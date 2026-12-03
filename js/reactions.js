import { $, el } from './state.js';
import { broadcastReaction } from './realtime.js';
const EMOJI = ['❤️', '😂', '🔥', '👍', '🎉', '✨'];
let live = 0;
export function initReactions() {
  const picker = $('#emojis');
  EMOJI.forEach(e => { const b = el('button', '', e); b.onclick = ev => sendReaction(e, ev.clientX, ev.clientY); picker.append(b); });
  $('#emojiBtn').onclick = () => picker.classList.toggle('open');
}
function sendReaction(emoji, x, y) {
  playReaction(emoji, x, y);                                    // only the event is sent, never frames
  broadcastReaction({ emoji, x: x / innerWidth, y: y / innerHeight });
}
export function playReaction(emoji, x, y) {   // elliptical orbit: tilted+squashed wrapper, counter-scaled emoji
  if (!EMOJI.includes(emoji) || live > 30) return; live++;
  const A = el('div', 'react'), B = el('div', 'orb'), C = el('span', '', emoji);
  const d = 1.9 + Math.random() * .9, s = Math.random() * 360, t = Math.random() * 180, e = .4 + Math.random() * .35;
  A.style.cssText = `left:${x - 17}px;top:${y - 17}px;transform:rotate(${t}deg) scaleY(${e})`;
  B.style.cssText = `--d:${d}s;--a0:${s}deg;--a1:${s + 150 + Math.random() * 120}deg;--r:${Math.max(innerWidth, innerHeight) * (.28 + Math.random() * .25)}px`;
  C.style.cssText = `display:block;transform:scaleY(${1 / e}) rotate(${-t}deg)`;
  B.onanimationend = () => { A.remove(); live--; }; B.append(C); A.append(B); $('#fx').append(A);
}
