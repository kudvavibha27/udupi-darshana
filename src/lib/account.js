// Login with Google, a mobile number or an email. Talks to our own small server (hosting/accounts.js), which keeps people and trips in SQL Server.
import { store } from './backend.js'
import { ACCOUNTS_URL, SITE_URL } from '../config.js'
const URL_ = import.meta.env.VITE_ACCOUNTS_URL || ACCOUNTS_URL
export const possible = !!URL_ && import.meta.env.MODE !== 'preview'
const SAY = { apple: 'Apple could not confirm it. Please try again.', down: 'The account service was asleep. It is awake now, so please try once more.', rate: 'Too many tries. Wait a minute, then try again.', code: 'That code is wrong or too old. Check it, or ask for a new one.', phone: 'Enter a 10-digit Indian mobile number.', sms: 'The SMS could not be sent just now. Try again later, or log in another way.', google: 'Google could not confirm it. Please try again.', off: 'This way of logging in is not available now.', email: 'We could not send to that address. Check the spelling.', mail: 'The email could not be sent just now. Try again in a minute.' }
const call = async (path, body, wait = 80000) => {
  const me = store.get('me', null); let r
  try { r = await fetch(new URL('api/' + path, URL_), { method: body ? 'POST' : 'GET', headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(me ? { authorization: 'Bearer ' + me.key } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(wait) }) } catch { throw new Error('No connection. Check your internet and try again.') }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(SAY[j.code] || 'That did not work. Try again in a moment.'), { status: r.status }); return j
}
// Login shows only when the server says it is set up.
export const loginOn = async () => { if (!possible) return false; try { const s = await call('status', null, 15000); store.set('login-ways', { ways: s.ways || [], google: s.google || '', googleIos: s.googleIos || '', apple: !!s.apple }); return !!s.login } catch { return !!store.get('me', null) || store.get('login-on', false) } }
export const me = () => store.get('me', null)?.user || null
export const startGuest = async () => { const { key, user } = await call('guest', {}); store.set('me', { key, user }); return user }
const onIphone = () => window.Capacitor?.getPlatform?.() === 'ios', NATIVE = () => window.Capacitor?.Plugins?.NativeLogin || (NATIVE.p ||= window.Capacitor?.registerPlugin?.('NativeLogin'))
// The iPhone app offers Apple, and Google beside it once Google's iPhone number is set on the server. Everywhere else it is Google.
export const loginWays = () => { const { ways, google, googleIos, apple } = store.get('login-ways', { ways: [], google: '' }), ios = onIphone(); return { google, apple: ios && !!apple, ways: ways.filter(w => w !== 'google' || (ios ? !!googleIos : !!google)) } }
const enter = async body => { const { key, user } = await call('login', body); store.set('me', { key, user: { id: user.id, email: user.email, name: user.name || '' } }); return user }
export const sendCode = to => call('code', to)
export const enterCode = (to, code, name) => enter({ ...to, code, ...(name ? { name } : {}) })
export const enterGoogle = ticket => enter({ google: ticket }).catch(async e => { if (e.status !== 503) throw e; await new Promise(f => setTimeout(f, 4000)); return enter({ google: ticket }) })
const hex = a => [...new Uint8Array(a)].map(x => x.toString(16).padStart(2, '0')).join('')
const native = async (way, o) => { try { return await NATIVE()[way](o) } catch (e) { throw e?.code === 'closed' ? Object.assign(new Error(''), { closed: true }) : new Error(way === 'apple' ? SAY.apple : SAY.google) } }
export async function enterApple() {
  const nonce = hex(crypto.getRandomValues(new Uint8Array(32))), { ticket, name } = await native('apple', { nonce: hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce))) })
  const u = await enter({ apple: ticket, nonce, ...(name ? { name } : {}) }); store.set('by-apple', true); return u
}
export const googleOnIphone = async () => enterGoogle((await native('google', { client: store.get('login-ways', {}).googleIos })).ticket)
// Android shows Google's account box over the app. The browser is used only on a phone where that box cannot open.
export async function googleOnAndroid() {
  let r; try { r = await NATIVE().google({ client: loginWays().google }) } catch (e) { if (e?.code === 'closed') throw Object.assign(new Error(''), { closed: true }); console.warn('Google box: ' + e?.message); await googleInBrowser(); return null }
  return enterGoogle(r.ticket)
}
// Google's own button. Its script loads only when a login page is open.
let gsi
export async function googleButton(el, onTicket) {
  const { google } = loginWays()
  gsi ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok; s.onerror = () => { gsi = null; s.remove(); no(new Error('Google did not open. Check your internet and try again.')) }; document.head.append(s) })
  await gsi; const g = window.google.accounts.id
  g.initialize({ client_id: google, callback: r => onTicket(r.credential), ux_mode: 'popup' }); g.renderButton(el, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'rectangular', width: Math.round(Math.min(400, el.clientWidth || 300) / 1.25) })
}
// The way through the phone's browser. Only this app holds the matching secret, so nobody else can use the pass that comes back.
const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export async function googleInBrowser() {
  const verifier = b64(crypto.getRandomValues(new Uint8Array(32))), challenge = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)))
  store.set('google-secret', { verifier, at: Date.now() }); window.open(SITE_URL + '#applogin-' + challenge, '_blank')
}
export const handOff = async (ticket, challenge) => (await call('handoff', { google: ticket, challenge })).pass
export async function finishGoogle(pass) { const s = store.get('google-secret', null); store.set('google-secret', null); if (!s || Date.now() - s.at > 9e5) throw new Error('That took too long. Please try again.'); return enter({ pass, verifier: s.verifier }) }
export const sync = async changes => (await call('sync', { changes })).items
export const logOut = async () => { await call('logout', {}, 10000).catch(() => {}); store.set('me', null) }
export const forgetKey = () => store.set('me', null)
// Apple wants to be told when an account is deleted, so the iPhone asks the person to confirm with Apple once more.
export const removeAccount = async () => { let appleCode; if (onIphone() && store.get('by-apple', false)) appleCode = await native('apple', {}).then(r => r.code, () => ''); await call('delete', appleCode ? { appleCode } : {}); store.set('me', null); store.set('by-apple', null) }
