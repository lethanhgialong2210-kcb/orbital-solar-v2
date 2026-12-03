import { sb } from './supabase.js';
import { $, el, fmt, state } from './state.js';
import { avatar } from './profile.js';
import { openChat } from './chat.js';

export async function loadConvs() {
  const { data: mem, error } = await sb.from('conversation_members').select('conversation_id,user_id,profiles(id,username,display_name,avatar_url)');
  if (error) return console.error(error);
  const byConv = {};
  mem.forEach(m => { if (m.user_id !== state.me.id) byConv[m.conversation_id] = { id: m.conversation_id, other: m.profiles, last: null }; });
  state.convs = Object.values(byConv);
  if (state.convs.length) {
    const { data: ms } = await sb.from('messages').select('conversation_id,content,created_at').in('conversation_id', state.convs.map(c => c.id))
      .order('created_at', { ascending: false }).limit(200);
    (ms || []).forEach(m => { const c = byConv[m.conversation_id]; if (c && !c.last) c.last = m; });
  }
  state.convs.sort((a, b) => new Date(b.last?.created_at || 0) - new Date(a.last?.created_at || 0)); renderList();
}
export function renderList(found) {
  const box = $('#list'); box.replaceChildren();
  const q = $('#search').value.trim().toLowerCase().replace(/^@/, '');
  state.convs.filter(c => !q || c.other.username.includes(q) || (c.other.display_name || '').toLowerCase().includes(q)).forEach(c => {
    const r = el('div', 'row' + (state.cur?.id === c.id ? ' sel' : '')); r.append(avatar(c.other));
    const m = el('div', 'meta'); m.append(el('b', '', c.other.display_name || c.other.username), el('div', 'muted sm', c.last?.content || 'No messages yet'));
    r.append(m, el('span', 'muted sm', c.last ? fmt(c.last.created_at) : '')); r.onclick = () => openConv(c); box.append(r);
  });
  (found || []).forEach(p => { const r = el('div', 'row'); r.append(avatar(p), el('div', 'meta', '')); r.querySelector('.meta').append(el('b', '', '@' + p.username), el('div', 'muted sm', 'Start conversation'));
    r.onclick = async () => { const { data, error } = await sb.rpc('open_direct', { other: p.id }); if (error) return alert('Could not open conversation.');
      $('#search').value = ''; await loadConvs(); openConv(state.convs.find(c => c.id === data)); }; box.append(r); });
}
export async function openConv(c) { state.cur = c; renderList(); await openChat(c); document.dispatchEvent(new CustomEvent('orbital:conversation-opened', { detail: c })); }
export function initConversations() {
  let st;
  $('#search').oninput = () => { clearTimeout(st); st = setTimeout(async () => {
    const q = $('#search').value.trim().toLowerCase().replace(/^@/, '').replace(/[^a-z0-9_]/g, '');
    if (q.length < 2) return renderList();
    const { data } = await sb.from('profiles').select('id,username,display_name,avatar_url').ilike('username', q + '%').neq('id', state.me.id).limit(8);
    renderList((data || []).filter(p => !state.convs.some(c => c.other.id === p.id)));
  }, 250); };
  document.addEventListener('orbital:message', e => {          // chat.js announces new messages; keep the list preview current
    const c = state.convs.find(x => x.id === e.detail.conversation_id); if (c) { c.last = e.detail; renderList(); }
  });
}
