// ORBITAL Solar Hub: interactive conversation navigation. Uses real conversations from state.convs.
import { $, el, state, icons } from './state.js';
import { avatar } from './profile.js';

let angle = -90;
let expanded = true;
let pointerStart = null;
let wheelLock = false;
const hub = () => $('#solarHub');

function userLabel(p) { return p?.display_name || p?.username || 'You'; }

function build() {
  const root = hub();
  if (!root) return;
  const stage = $('#hubStage');
  stage.replaceChildren();
  const me = state.profile || { username: state.me?.user_metadata?.username || 'you' };
  const sun = el('button', 'hub-sun', '');
  sun.type = 'button'; sun.title = 'Your profile'; sun.setAttribute('aria-label', 'Your profile — center of your Solar Hub');
  const sunAvatar = avatar({ ...me, id: state.me?.id }, 'hub-sun-avatar');
  sun.append(sunAvatar, el('span', 'hub-sun-label', 'YOU'));
  stage.append(sun);

  const convs = state.convs || [];
  const visible = convs.slice(0, 8);
  visible.forEach((c, i) => {
    const planet = el('button', 'hub-planet');
    planet.type = 'button';
    planet.dataset.index = String(i);
    planet.dataset.conversation = c.id;
    planet.setAttribute('aria-label', `Open conversation with ${userLabel(c.other)}`);
    const av = avatar(c.other, 'hub-planet-avatar');
    planet.append(av);
    const label = el('span', 'hub-planet-label', userLabel(c.other));
    planet.append(label);
    if (state.online?.has(c.other.id)) planet.classList.add('is-online');
    if (c.last?.content) planet.title = `${userLabel(c.other)} — ${c.last.content}`;
    planet.addEventListener('click', () => selectConversation(c));
    stage.append(planet);
  });

  if (convs.length > visible.length) {
    const more = el('button', 'hub-more', `+${convs.length - visible.length}`);
    more.type = 'button'; more.setAttribute('aria-label', 'View all conversations');
    more.addEventListener('click', openAll);
    stage.append(more);
  }
  if (!convs.length) {
    const hint = el('div', 'hub-empty-hint', 'Your orbit is waiting for its first conversation.');
    stage.append(hint);
  }
  positionPlanets();
  icons();
}

function positionPlanets() {
  const root = hub(); if (!root) return;
  const planets = [...root.querySelectorAll('.hub-planet, .hub-more')];
  const n = planets.length;
  const compact = root.classList.contains('compact');
  const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight;
  const maxRadius = Math.max(105, Math.min(w, h) * (compact ? .34 : .31));
  planets.forEach((node, i) => {
    const orbit = i % 2 === 0 ? .70 : 1;
    const a = (angle + (360 / Math.max(n, 1)) * i) * Math.PI / 180;
    const rx = maxRadius * orbit;
    const ry = maxRadius * orbit * .72;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    node.style.setProperty('--x', `${x}px`);
    node.style.setProperty('--y', `${y}px`);
    node.style.setProperty('--depth', String((Math.sin(a) + 1) / 2));
    node.style.zIndex = String(2 + Math.round((Math.sin(a) + 1) * 5));
    node.classList.toggle('is-current', node.dataset.conversation === state.cur?.id);
  });
  const sun = root.querySelector('.hub-sun');
  if (sun) {
    sun.classList.toggle('has-current', !!state.cur);
    sun.onclick = () => { if (root.classList.contains('compact')) setCompact(false); };
  }
}

function selectConversation(c) {
  document.dispatchEvent(new CustomEvent('orbital:select-conversation', { detail: c }));
  setCompact(true);
}

export function setCompact(value = true) {
  expanded = !value;
  const root = hub(); if (!root) return;
  root.classList.toggle('compact', value);
  root.classList.toggle('expanded', !value);
  root.setAttribute('aria-label', value ? 'Compact conversation hub' : 'Expanded conversation hub');
  $('#hubExpand')?.setAttribute('aria-label', value ? 'Expand conversation hub' : 'Collapse conversation hub');
  positionPlanets();
}

export function renderHub() { build(); setCompact(!!state.cur); }

function openAll() {
  const panel = $('#panel');
  panel.classList.add('hub-open');
  $('#search').focus();
}

export function closeAll() { $('#panel')?.classList.remove('hub-open'); }

function rotate(delta) {
  angle = (angle + delta + 3600) % 360;
  positionPlanets();
  hub()?.classList.add('is-rotating');
  clearTimeout(rotate._timer);
  rotate._timer = setTimeout(() => hub()?.classList.remove('is-rotating'), 220);
}

export function initHub() {
  const root = hub(); if (!root) return;
  $('#hubExpand').addEventListener('click', () => setCompact(!root.classList.contains('compact')));
  $('#hubViewAll').addEventListener('click', openAll);
  $('#hubCloseAll').addEventListener('click', closeAll);
  root.addEventListener('wheel', e => {
    if (!root.classList.contains('expanded') && !root.matches(':hover')) return;
    e.preventDefault();
    if (wheelLock) return;
    wheelLock = true; rotate(e.deltaY > 0 ? -24 : 24);
    setTimeout(() => wheelLock = false, 55);
  }, { passive: false });
  root.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || e.target.closest('button')) return;
    pointerStart = { x: e.clientX, y: e.clientY };
  });
  root.addEventListener('pointerup', e => {
    if (!pointerStart) return;
    const dx = e.clientX - pointerStart.x;
    if (Math.abs(dx) > 18) rotate(dx > 0 ? 24 : -24);
    pointerStart = null;
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeAll(); if (root.classList.contains('expanded') && state.cur) setCompact(true); }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { if (root.classList.contains('expanded')) rotate(-24); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { if (root.classList.contains('expanded')) rotate(24); }
  });
  document.addEventListener('orbital:conversation-opened', () => { closeAll(); setCompact(true); positionPlanets(); });
  window.addEventListener('resize', positionPlanets);
  build();
}
