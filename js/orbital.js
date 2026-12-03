// Background orbit layers turn only in response to interaction.
import { $ } from './state.js';
let spin = 0;
export function spinOrbits(n) { spin += n; $('#orbits').style.setProperty('--spin', spin); }
export function initOrbitals() {
  document.addEventListener('click', e => { if (e.target.closest('.row,.nav,.sw,#send,#emojis button,#openDrawer')) spinOrbits(16); });
    document.addEventListener('pointerdown', e => {            // small geometric ripple, drawn in the click-through #fx layer
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!e.target.closest('.nav,.ic,.primary,.row,.sw')) return;
    const r = document.createElement('span'); r.className = 'ripple'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
    r.onanimationend = () => r.remove(); $('#fx').append(r);
  });
  $('#text').addEventListener('keydown', e => { if (e.key === 'Enter') spinOrbits(10); });
}
