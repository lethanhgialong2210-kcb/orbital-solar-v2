import { sb } from './supabase.js';
import { $ } from './state.js';
let signup = false;
export const signOut = () => sb.auth.signOut();
export function watchAuth(onIn, onOut) { sb.auth.onAuthStateChange((_ev, session) => { session ? onIn(session.user) : onOut(); }); }
export function initAuthForm() {
  $('#aSwap').onclick = () => { signup = !signup; $('#aUser').hidden = !signup; $('#aGo').textContent = signup ? 'Create account' : 'Log in';
    $('#aSwap').textContent = signup ? 'Have an account? Log in' : 'New here? Create an account'; $('#aErr').textContent = ''; };
  $('#authForm').onsubmit = async e => {
    e.preventDefault(); const err = $('#aErr'); err.textContent = '';
    const email = $('#aEmail').value.trim(), password = $('#aPass').value, username = $('#aUser').value.trim().toLowerCase();
    if (password.length < 8) return err.textContent = 'Password needs at least 8 characters.';
    if (signup && !/^[a-z0-9_]{3,20}$/.test(username)) return err.textContent = 'Username: 3-20 chars, a-z 0-9 _';
    const { data, error } = signup ? await sb.auth.signUp({ email, password, options: { data: { username } } })
                                   : await sb.auth.signInWithPassword({ email, password });
    if (error) err.textContent = error.message;
    else if (signup && !data.session) err.textContent = 'Check your email to confirm, then log in.';
  };
}
