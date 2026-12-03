// Entry point: wires modules together. Nothing imports app.js.
import { $, state, icons } from './state.js';
import { initAuthForm, watchAuth, signOut } from './auth.js';
import { loadProfile, renderBgUI, initCustomizer, renderOwnProfile, renderDrawerProfile } from './profile.js';
import { loadConvs, renderList, initConversations } from './conversations.js';
import { initChat, leaveChat, updateHeader } from './chat.js';
import { trackPresence, stopPresence } from './realtime.js';
import { initReactions } from './reactions.js';
import { initOrbitals } from './orbital.js';
import { initHub, renderHub, closeAll } from './hub.js';

function renderSettings() {
  const host = $('#list');
  host.replaceChildren();
  const section = (title, desc) => {
    const wrap = document.createElement('section'); wrap.className = 'settings-section';
    const h = document.createElement('h3'); h.textContent = title;
    const p = document.createElement('p'); p.className = 'muted sm'; p.textContent = desc;
    wrap.append(h,p); host.append(wrap); return wrap;
  };
  const row = (parent, title, desc, control) => {
    const item = document.createElement('div'); item.className = 'setting-row';
    const copy = document.createElement('div'); copy.className = 'setting-copy';
    const strong = document.createElement('b'); strong.textContent = title;
    const small = document.createElement('span'); small.className = 'muted sm'; small.textContent = desc;
    copy.append(strong,small); item.append(copy,control); parent.append(item);
  };
  const appearance = section('Appearance','Choose the atmosphere of your personal solar space.');
  const theme = document.createElement('select'); theme.className = 'setting-select';
  [['solar','Solar warmth'],['space','Deep space']].forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;theme.append(o)});
  theme.value = localStorage.getItem('orbital-theme') || 'solar';
  theme.addEventListener('change',()=>{document.documentElement.dataset.theme=theme.value;localStorage.setItem('orbital-theme',theme.value)});
  document.documentElement.dataset.theme = theme.value;
  row(appearance,'Color theme','Warm solar gold or classic midnight violet.',theme);
  const motion = document.createElement('input'); motion.type='checkbox'; motion.className='setting-toggle'; motion.checked=localStorage.getItem('orbital-motion')!=='off';
  motion.addEventListener('change',()=>{localStorage.setItem('orbital-motion',motion.checked?'on':'off');document.documentElement.classList.toggle('reduce-motion-user',!motion.checked)});
  document.documentElement.classList.toggle('reduce-motion-user',!motion.checked);
  row(appearance,'Interface motion','Enable orbit and panel transitions.',motion);
  const alerts = section('Notifications','Control which activity signals appear in ORBITAL.');
  [['message-alerts','New messages','Show alerts when someone sends you a message.'],['friend-alerts','Friend requests','Show alerts for incoming friend requests.'],['sound-alerts','Notification sounds','Play a subtle sound for new activity.']].forEach(([key,title,desc])=>{
    const input=document.createElement('input');input.type='checkbox';input.className='setting-toggle';input.checked=localStorage.getItem('orbital-'+key)!=='off';
    input.addEventListener('change',()=>localStorage.setItem('orbital-'+key,input.checked?'on':'off'));
    row(alerts,title,desc,input);
  });
  const account = section('Account & privacy','Manage your session and profile settings.');
  const profileBtn=document.createElement('button');profileBtn.className='panel-action';profileBtn.textContent='Open profile settings';profileBtn.onclick=()=>{renderOwnProfile();$('#drawer').classList.add('open')};
  row(account,'Your profile','Edit your display name and avatar.',profileBtn);
  const logoutBtn=document.createElement('button');logoutBtn.className='panel-action';logoutBtn.textContent='Log out';logoutBtn.onclick=signOut;
  row(account,'Current session','Sign out of this ORBITAL account.',logoutBtn);
}

function initNavigation() {
  const drawer = $('#drawer');
  let activeView = 'list';
  const panel = $('#panel'), app = $('#app'), searchWrap = $('#searchWrap');
  const mark = key => {
    document.querySelectorAll('.nav[data-v]').forEach(n => n.classList.toggle('on', n.dataset.v === key));
  };
  const openPanel = (key) => {
    activeView = key; app.classList.add('panel-open'); panel.classList.add('hub-open');
    mark(key); $('#panelExtra').replaceChildren(); $('#search').value = '';
    const titles = {list:'Messages',friends:'Friends',notifications:'Notifications',discover:'Discover',set:'Settings'};
    const intros = {
      list:'Your conversations, arranged in one constellation.',
      friends:'Find people and grow your personal constellation.',
      notifications:'Signals from your ORBITAL network.',
      discover:'Search the ORBITAL community by username.',
      set:'Personalize your space, appearance and notification preferences.'
    };
    $('#pTitle').textContent = titles[key] || 'Messages';
    $('#panelIntro').textContent = intros[key] || '';
    searchWrap.hidden = !['list','friends','discover'].includes(key);
    $('#search').placeholder = key === 'list' ? 'Search conversations' : 'Find people by @username';
    if (key === 'set') {
      renderSettings();
    } else if (key === 'notifications') {
      $('#list').replaceChildren();
      const empty = document.createElement('div'); empty.className = 'panel-empty';
      empty.innerHTML = '<i data-lucide="bell-ring"></i><b>You are all caught up</b><br><span>New messages and friend activity will appear here.</span>';
      $('#list').append(empty); icons();
    } else if (key === 'friends') {
      $('#list').replaceChildren();
      const heading = document.createElement('div'); heading.className = 'panel-section-title'; heading.textContent = 'People you have chatted with';
      $('#list').append(heading); renderList();
      const note = document.createElement('div'); note.className = 'panel-empty'; note.textContent = 'Search by username above to discover people. Friend requests will appear here when Friend System is connected.';
      $('#panelExtra').append(note);
    } else {
      renderList();
    }
    if (searchWrap.hidden) return;
    if (key === 'list') $('#search').focus();
  };
  $('#openDrawer').onclick = () => { if (state.cur) renderDrawerProfile(); drawer.classList.add('open'); };
  $('#closeDrawer').onclick = () => { drawer.classList.remove('open'); mark(activeView); };
  $('#logout').onclick = signOut;
  document.querySelectorAll('.nav[data-v]').forEach(b => b.onclick = () => {
    const key = b.dataset.v;
    if (key === 'me') { mark(key); renderOwnProfile(); drawer.classList.add('open'); return; }
    openPanel(key);
  });
  $('#hubCloseAll').onclick = () => { app.classList.remove('panel-open'); panel.classList.remove('hub-open'); mark('list'); };
  document.addEventListener('orbital:conversation-opened', () => {
    app.classList.remove('panel-open'); panel.classList.remove('hub-open'); mark('list'); activeView = 'list';
  });
}

async function start(user) {
  if (state.me?.id === user.id) return;
  state.me = user; $('#auth').hidden = true; $('#app').hidden = false;
  await loadProfile(); await loadConvs(); renderHub();
  trackPresence(user.id, online => { state.online = online; renderList(); updateHeader(); });
  renderBgUI(); icons();
}
function stop() {
  state.me = null; state.cur = null; leaveChat(); stopPresence();
  $('#app').hidden = true; $('#auth').hidden = false; $('#room').hidden = true; $('#empty').hidden = false;
}
initAuthForm(); initNavigation(); initCustomizer(); initConversations(); initChat(); initReactions(); initOrbitals(); initHub();
document.addEventListener('orbital:select-conversation', e => { import('./conversations.js').then(({ openConv }) => openConv(e.detail)); });
icons();
watchAuth(start, stop);
