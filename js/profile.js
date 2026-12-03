// Profile, avatars, drawer profile card and the outgoing-bubble customizer.
import { sb, SUPABASE_URL } from './supabase.js';
import { $, el, state, initials, safeParse } from './state.js';
export const SOLIDS = ['#875BFF','#43B9FF','#8B5CF6','#6366F1','#38BDF8','#0f766e','#be185d','#b45309','#334155','#4c1d95','#1e3a8a','#14532d'];
export const GRADS = ['linear-gradient(135deg,#875BFF,#3D8FE8)','linear-gradient(135deg,#A16BFF,#4aa8f0)','linear-gradient(135deg,#8B5CF6,#6366F1)','linear-gradient(135deg,#6366F1,#38BDF8)','linear-gradient(135deg,#ec4899,#8B5CF6)',
  'linear-gradient(135deg,#10b981,#38BDF8)','linear-gradient(135deg,#f59e0b,#ef4444)','linear-gradient(135deg,#0f172a,#6366F1)','linear-gradient(135deg,#a78bfa,#f472b6)',
  'linear-gradient(135deg,#34d399,#059669)','linear-gradient(135deg,#38BDF8,#1e3a8a)','linear-gradient(135deg,#f472b6,#fb923c)'];
const MAX_IMG = 2 * 1024 * 1024, TYPES = ['image/png', 'image/jpeg', 'image/webp'];
state.bg = safeParse(localStorage.getItem('orbital_bg')) || { type: 'gradient', value: GRADS[0] };

export async function loadProfile() {
  const { data } = await sb.from('profiles').select('*').eq('id', state.me.id).single(); state.profile = data;
}
export function avatar(p, extra = '') {
  const a = el('div', 'av ' + (state.online.has(p?.id) ? 'on ' : '') + extra, p?.avatar_url ? '' : initials(p));
  if (p?.avatar_url) a.style.backgroundImage = `url("${encodeURI(p.avatar_url)}")`; return a;
}
export function renderDrawerProfile() {
  const o = state.cur.other; $('#prof').replaceChildren(avatar(o), el('b', '', o.display_name || o.username), el('div', 'muted sm', '@' + o.username));
}
export function bubbleStyle(node, type, value) {            // whitelist-only: never trust stored CSS
  if (type === 'solid' && SOLIDS.includes(value)) node.style.background = value;
  else if (type === 'gradient' && GRADS.includes(value)) node.style.background = value;
  else if (type === 'image') { const i = safeParse(value); const base = SUPABASE_URL + '/storage/v1/object/public/message-backgrounds/';
    if (i && typeof i.u === 'string' && i.u.startsWith(base) && !/["')\\\s]/.test(i.u)) { const d = Math.min(.8, Math.max(0, +i.d || 0));
      node.style.backgroundImage = `linear-gradient(rgba(0,0,0,${d}),rgba(0,0,0,${d})),url("${i.u}")`; node.style.backgroundPosition = `center ${Math.min(100, Math.max(0, +i.y || 50))}%`; } }
}
function saveBg() { localStorage.setItem('orbital_bg', JSON.stringify(state.bg)); renderBgUI(); }
export function renderBgUI() {
  const bg = state.bg, tabs = $('#bgTabs'); tabs.replaceChildren();
  ['solid', 'gradient', 'image'].forEach(t => { const b = el('button', bg.type === t ? 'on' : '', t[0].toUpperCase() + t.slice(1));
    b.onclick = () => { state.bg = { type: t, value: t === 'solid' ? SOLIDS[0] : t === 'gradient' ? GRADS[0] : '' }; saveBg(); }; tabs.append(b); });
  const o = $('#bgOpts'); o.replaceChildren(); $('#imgCtl').hidden = bg.type !== 'image';
  if (bg.type !== 'image') (bg.type === 'solid' ? SOLIDS : GRADS).forEach(v => { const s = el('button', 'sw' + (bg.value === v ? ' on' : '')); s.style.background = v;
    s.setAttribute('aria-label', 'Background option'); s.onclick = () => { state.bg.value = v; saveBg(); }; o.append(s); });
  const pv = $('#preview'); pv.removeAttribute('style'); bubbleStyle(pv, bg.type, bg.value);
}
export function initCustomizer() {
  $('#bgFile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (!TYPES.includes(f.type)) return alert('Use PNG, JPEG or WebP.'); if (f.size > MAX_IMG) return alert('Image must be under 2 MB.');
    const path = `${state.me.id}/${crypto.randomUUID()}.${f.type.split('/')[1].replace('jpeg', 'jpg')}`;   // uploaded once, reused by every message
    const { error } = await sb.storage.from('message-backgrounds').upload(path, f, { contentType: f.type });
    if (error) return alert('Upload failed.');
    const u = sb.storage.from('message-backgrounds').getPublicUrl(path).data.publicUrl;
    state.bg = { type: 'image', value: JSON.stringify({ u, y: +$('#bgPos').value, d: +$('#bgDim').value / 100 }) }; saveBg();
  };
  ['#bgPos', '#bgDim'].forEach(s => $(s).oninput = () => { const i = safeParse(state.bg.value); if (state.bg.type !== 'image' || !i) return;
    i.y = +$('#bgPos').value; i.d = +$('#bgDim').value / 100; state.bg.value = JSON.stringify(i); saveBg(); });
}
export function renderOwnProfile() {
  const p = state.profile || { username: 'me' };
  $('#prof').replaceChildren(avatar({ ...p, id: state.me?.id }), el('b', '', p.display_name || p.username), el('div', 'muted sm', '@' + p.username));
}
