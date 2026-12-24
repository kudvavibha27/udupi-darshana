// Login by e-mail code. Talks to our own small server (hosting/accounts.js), which keeps people and trips in SQL Server.
import { store } from './backend.js'
import { ACCOUNTS_URL } from '../config.js'
const URL_ = import.meta.env.VITE_ACCOUNTS_URL || ACCOUNTS_URL
export const possible = !!URL_ && import.meta.env.MODE !== 'preview'
const SAY = { rate: 'Too many tries. Wait a minute, then try again.', code: 'That code is wrong or too old. Check it, or ask for a new one.', email: 'We could not send to that address. Check the spelling.', mail: 'The email could not be sent just now. Try again in a minute.' }
const call = async (path, body, wait = 80000) => {
  const me = store.get('me', null); let r
  try { r = await fetch(new URL('api/' + path, URL_), { method: body ? 'POST' : 'GET', headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(me ? { authorization: 'Bearer ' + me.key } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(wait) }) } catch { throw new Error('No connection. Check your internet and try again.') }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(SAY[j.code] || 'That did not work. Try again in a moment.'), { status: r.status }); return j
}
// Login shows only when the server says it is set up.
export const loginOn = async () => { if (!possible) return false; try { return !!(await call('status', null, 15000)).login } catch { return !!store.get('me', null) || store.get('login-on', false) } }
export const me = () => store.get('me', null)?.user || null
export const sendCode = email => call('code', { email })
export const enterCode = async (email, code) => { const { key, user } = await call('login', { email, code }); store.set('me', { key, user }); return user }
export const sync = async changes => (await call('sync', { changes })).items
export const logOut = async () => { await call('logout', {}, 10000).catch(() => {}); store.set('me', null) }
export const forgetKey = () => store.set('me', null)
export const removeAccount = async () => { await call('delete', {}); store.set('me', null) }
