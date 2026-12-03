// All Realtime channels live here. One conversation channel + one presence channel at a time, so listeners never stack up.
import { sb } from './supabase.js';
let msgChan = null, presChan = null;
export function unsubscribeConversation() { if (msgChan) { sb.removeChannel(msgChan); msgChan = null; } }
export function subscribeConversation(id, { onInsert, onDelete, onReaction }) {
  unsubscribeConversation();
  msgChan = sb.channel('conv:' + id)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${id}` }, onInsert)
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, onDelete)
    .on('broadcast', { event: 'reaction' }, ({ payload }) => onReaction(payload))
    .subscribe();
}
export function broadcastReaction(payload) { msgChan?.send({ type: 'broadcast', event: 'reaction', payload }); }
export function stopPresence() { if (presChan) { sb.removeChannel(presChan); presChan = null; } }
export function trackPresence(userId, onChange) {
  stopPresence();
  presChan = sb.channel('presence:orbital', { config: { presence: { key: userId } } });
  presChan.on('presence', { event: 'sync' }, () => onChange(new Set(Object.keys(presChan.presenceState()))))
    .subscribe(s => { if (s === 'SUBSCRIBED') presChan.track({ at: Date.now() }); });
}
