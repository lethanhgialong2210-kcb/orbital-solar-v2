// Shared UI state + tiny DOM helpers. Imports nothing, so any module may import it without cycles.
export const $ = s => document.querySelector(s);
export const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
export const icons = () => window.lucide?.createIcons();
export const fmt = d => new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
export const initials = p => (p?.display_name || p?.username || '?').slice(0, 1).toUpperCase();
export const safeParse = s => { try { return JSON.parse(s); } catch { return null; } };
export const state = { me: null, profile: null, convs: [], cur: null, online: new Set(), bg: null };
