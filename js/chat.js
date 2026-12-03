// Message rendering, history loading, sending. Realtime is delegated to realtime.js.
import { sb } from './supabase.js';
import { $, el, fmt, state } from './state.js';
import { avatar, bubbleStyle, renderDrawerProfile } from './profile.js';
import { subscribeConversation, unsubscribeConversation } from './realtime.js';
import { playReaction } from './reactions.js';

export const leaveChat = unsubscribeConversation;
export function updateHeader() {
  const c = state.cur; if (!c) return;
  $('#hAv').replaceWith(Object.assign(avatar(c.other), { id: 'hAv' }));
  $('#hName').textContent = c.other.display_name || c.other.username; $('#hSt').textContent = state.online.has(c.other.id) ? 'Online' : 'Offline';
}
export async function openChat(c) {
  leaveChat(); const room = $('#room'); room.classList.remove('enter'); $('#empty').hidden = true; room.hidden = false; void room.offsetWidth; room.classList.add('enter'); $('#app').classList.add('chatting'); updateHeader(); renderDrawerProfile();
  const box = $('#msgs'); box.replaceChildren();
  const { data } = await sb.from('messages').select('*').eq('conversation_id', c.id).order('created_at', { ascending: false }).limit(50);
  if (state.cur !== c) return;                                   // user switched away while loading
  (data || []).reverse().forEach(addMsg); box.scrollTop = box.scrollHeight;
  subscribeConversation(c.id, {
    onInsert: p => { addMsg(p.new); document.dispatchEvent(new CustomEvent('orbital:message', { detail: p.new })); },
    onDelete: p => document.querySelector(`[data-id="${p.old.id}"]`)?.remove(),
    onReaction: r => playReaction(r.emoji, r.x * innerWidth, r.y * innerHeight),
  });
}
export function addMsg(m) {
  const box = $('#msgs'); if (box.querySelector(`[data-id="${m.id}"]`)) return;
  const mine = m.sender_id === state.me.id, b = el('div', 'bubble ' + (mine ? 'out' : 'in')); b.dataset.id = m.id; b.tabIndex = 0;
  if (mine) bubbleStyle(b, m.background_type, m.background_value);
  b.append(document.createTextNode(m.content), el('time', '', fmt(m.created_at)));
  const near = box.scrollHeight - box.scrollTop - box.clientHeight < 120; box.append(b); if (near || mine) box.scrollTop = box.scrollHeight;
}
async function sendMsg() {
  const t = $('#text'), content = t.value.trim(); if (!content || !state.cur) return; t.value = '';
  const { error } = await sb.from('messages').insert({ conversation_id: state.cur.id, sender_id: state.me.id, content, background_type: state.bg.type, background_value: state.bg.value });
  if (error) { t.value = content; alert('Message failed to send.'); }
}
export function initChat() {
  $('#send').onclick = sendMsg; $('#text').onkeydown = e => { if (e.key === 'Enter') sendMsg(); };
  $('#back').onclick = () => $('#app').classList.remove('chatting');
}
