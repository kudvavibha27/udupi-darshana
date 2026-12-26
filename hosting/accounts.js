// Login by Google, by a code to a mobile number or by a code to an email, and each person's saved trips and places. Works with any store that has the functions in sqlserver.js.
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import express from 'express'
import { googleLogin } from './google.js'
import { appleLogin } from './apple.js'
import { msg91 } from './sms.js'
const MIN = 6e4, HOUR = 36e5, DAY = 864e5
const sha = x => createHash('sha256').update(x).digest('hex'), same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))
const no = (status, code, message) => Object.assign(new Error(message), { status, code })
const clean = (l, now) => {
  if (!Array.isArray(l) || l.length > 1000) throw no(400, 'bad', 'Bad request')
  const seen = new Map()
  for (const i of l) { const gone = !!i?.gone, body = gone || i?.body == null ? null : JSON.stringify(i.body)
    if (!/^(trip|place):[A-Za-z0-9-]{1,80}$/.test(i?.id || '') || !Number.isSafeInteger(i.edited) || i.edited < 1 || (body && body.length > 60000)) throw no(400, 'bad', 'Bad request')
    seen.set(i.id, { id: i.id, body, edited: Math.min(i.edited, now), gone }) }
  return [...seen.values()]
}
export const showOf = key => /^tel:/.test(key) ? key.slice(4, 7) + ' ' + key.slice(7, 12) + ' ' + key.slice(12) : key
export function accounts({ store, mail, sms, google, apple, smsDay = 300, secret, now = Date.now, log = console.log }) {
  const ways = [google && 'google', sms && 'mobile', mail && 'email'].filter(Boolean), handed = new Map(), texts = { day: 0, n: 0 }
  const r = express.Router(), ips = new Map(), hash = (email, code) => createHmac('sha256', secret).update(email + ':' + code).digest('hex')
  // The app on phones and on GitHub Pages lives at another address. No cookies are used, so any page may ask; only a login key opens anything.
  r.use((q, s, next) => { s.set({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Max-Age': '86400', 'Cache-Control': 'no-store' }); if (q.method === 'OPTIONS') return s.sendStatus(204); next() })
  r.use(express.json({ limit: '4mb' }))
  const busy = (ip, max) => { const t = now(); if (ips.size > 5000) ips.clear(); const x = ips.get(ip); if (!x || t - x.t > HOUR) { ips.set(ip, { t, n: 1 }); return false } return ++x.n > max }
  const go = f => async (q, s) => { try { s.json(await f(q) ?? { ok: true }) } catch (e) { if (!e.status) log('Accounts: ' + e.message, e.code, e.number); s.status(e.status || 503).json({ code: e.status ? e.code : 'down', ...(e.status ? {} : { why: String(e.number || e.code || 'X').slice(0, 20) }), message: e.status ? e.message : 'Not available now' }) } }
  const mailOf = q => { const e = String(q.body?.email || '').trim().toLowerCase(); if (e.length > 254 || !/^[^\s@<>",;:]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/.test(e)) throw no(400, 'email', 'Check the address'); return e }
  // A mobile number and an email go through the same steps; only the messenger differs.
  const whom = q => { if (q.body?.phone == null) { if (!mail) throw no(400, 'off', 'Not offered'); return { id: mailOf(q), send: mail } } if (!sms) throw no(400, 'off', 'Not offered'); const d = String(q.body.phone).replace(/[\s()-]/g, ''), m = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(d); if (!m) throw no(400, 'phone', 'Check the number'); return { id: 'tel:+91' + m[1], phone: true, send: (_, c) => sms('+91' + m[1], c) } }
  const keyOf = q => { const m = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(q.get('authorization') || ''); if (!m) throw no(401, 'login', 'Log in first'); return sha(m[1]) }
  const who = async q => { const u = await store.session(keyOf(q)); if (!u) throw no(401, 'login', 'Log in first'); return u }
  const enter = async id => { const key = randomBytes(32).toString('base64url'); await store.addSession(sha(key), id, now() + 180 * DAY); return key }
  r.get('/status', (q, s) => s.json({ login: true, ways, ...(google ? { google: google.id, ...(google.ios ? { googleIos: google.ios } : {}) } : {}), ...(apple ? { apple: true } : {}) }))
  r.post('/code', go(async q => {
    const { id: email, phone, send } = whom(q), t = now(); if (busy('c' + q.ip, 30) || (phone && busy('s' + q.ip, 10))) throw no(429, 'rate', 'Too many tries')
    const old = await store.code(email), fresh = !old || t - old.hour > HOUR
    if (old && (t - old.sent < MIN - 5000 || (!fresh && old.count >= 5))) throw no(429, 'rate', 'Too many tries')
    // Every SMS costs money, so there is a limit for the whole day too.
    if (phone) { const d = Math.floor(t / DAY); if (texts.day !== d) Object.assign(texts, { day: d, n: 0 }); if (++texts.n > smsDay) { log('SMS: the limit for today is reached'); throw no(503, 'sms', 'No more SMS today') } }
    const code = String(randomInt(0, 1e6)).padStart(6, '0')
    await store.saveCode(email, { hash: hash(email, code), sent: t, hour: fresh ? t : old.hour, count: fresh ? 1 : old.count + 1 })
    try { await send(email, code) } catch (e) { log((phone ? 'SMS: ' : 'Mail: ') + e.message); throw no(502, phone ? 'sms' : 'mail', 'The code could not be sent') }
  }))
  const ticket = async q => { if (!google) throw no(400, 'off', 'Not offered'); if (busy('o' + q.ip, 60)) throw no(429, 'rate', 'Too many tries'); try { return await google.check(q.body.google) } catch (e) { log('Google: ' + e.message); throw no(403, 'google', 'Google did not confirm') } }
  const byApple = async q => { if (!apple) throw no(400, 'off', 'Not offered'); if (busy('o' + q.ip, 60)) throw no(429, 'rate', 'Too many tries'); try { return await apple.check(q.body.apple, q.body.nonce) } catch (e) { log('Apple: ' + e.message); throw no(403, 'apple', 'Apple did not confirm') } }
  // The phone app cannot show Google's page inside itself. The website asks Google, then hands the phone a one-time pass that only the app which asked can use.
  r.post('/handoff', go(async q => {
    const proof = String(q.body?.challenge || ''); if (!/^[A-Za-z0-9_-]{43}$/.test(proof)) throw no(400, 'bad', 'Bad request')
    const p = await ticket(q), pass = randomBytes(32).toString('base64url'), t = now(); for (const [k, v] of handed) if (v.t < t) handed.delete(k); if (handed.size > 5000) throw no(429, 'rate', 'Too many tries')
    handed.set(sha(pass), { ...p, proof, t: t + 5 * MIN }); return { pass }
  }))
  const byPass = q => { const k = sha(String(q.body.pass)), h = handed.get(k); handed.delete(k); if (!h || h.t < now() || !same(h.proof, createHash('sha256').update(String(q.body.verifier || '')).digest('base64url'))) throw no(403, 'google', 'Start again'); return h }
  const byCode = async q => {
    const { id: email } = whom(q), t = now(), h = hash(email, String(q.body?.code || '').replace(/\D/g, '')); if (busy('l' + q.ip, 60)) throw no(429, 'rate', 'Too many tries')
    const c = await store.code(email); if (!c || t - c.sent > 10 * MIN || await store.tryCode(email) > 5 || !same(h, c.hash) || !await store.useCode(email, h)) throw no(403, 'code', 'Wrong or old code')
    return { key: email, show: showOf(email) }
  }
  r.post('/login', go(async q => {
    const p = q.body?.google ? await ticket(q) : q.body?.apple ? await byApple(q) : q.body?.pass ? byPass(q) : await byCode(q), name = String(q.body?.name || '').replace(/[<>\p{Cc}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60), user = await store.user(p.key, name || p.name || ''), made = await enter(user.id)
    // The nameless account this device used until now is no longer needed; its trips are sent again under the new login.
    if (q.get('authorization')) { const g = await store.session(keyOf(q)).catch(() => null); if (g?.email.startsWith('guest:')) await store.dropUser(g.id, g.email) }
    return { key: made, user: { id: user.id, email: p.show, name: user.name || '', fresh: !!user.fresh } }
  }))
  // Without a login a device still gets a place in the database: a random number, no name and no address.
  r.post('/guest', go(async q => { if (busy('g' + q.ip, 60)) throw no(429, 'rate', 'Too many tries'); const u = await store.user('guest:' + randomBytes(16).toString('hex')); return { key: await enter(u.id), user: { id: u.id, guest: true } } }))
  r.post('/sync', go(async q => { const u = await who(q), l = clean(q.body?.changes ?? [], now()); if (l.length && await store.count(u.id) + l.length > 2000) throw no(400, 'full', 'Too many saved items'); return { items: (await store.sync(u.id, l)).map(i => ({ ...i, body: i.body ? JSON.parse(i.body) : null })) } }))
  r.post('/logout', go(async q => { await store.dropSession(keyOf(q)) }))
  r.post('/delete', go(async q => { const u = await who(q); await store.dropUser(u.id, u.email); if (q.body?.appleCode) await apple?.forget(q.body.appleCode).catch(e => log('Apple: ' + e.message)) }))
  r.use((q, s) => s.status(404).json({ code: 'bad' })); r.use((e, q, s, next) => s.status(400).json({ code: 'bad' }))
  return r
}
export const letter = code => ({ subject: `${code} is your Udupi Darshana code`, text: `Your Udupi Darshana code is ${code}\n\nType it in the app to log in. It works for 10 minutes.\nIf you did not ask for it, you can ignore this email.`, html: `<div style="font-family:Arial,sans-serif;max-width:460px;color:#1b1718"><h2 style="color:#a5132c">Udupi Darshana</h2><p>Your code is</p><p style="font-size:32px;font-weight:bold;letter-spacing:6px;margin:8px 0">${code}</p><p>Type it in the app to log in. It works for 10 minutes.</p><p style="color:#666">If you did not ask for it, you can ignore this email.</p></div>` })
// Settings come from the hosting panel. With any of them missing, the website runs as before and simply has no login.
export async function fromSettings(env, tables) {
  const need = ['DB_SERVER', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'], missing = need.filter(k => !env[k])
  if (missing.length === need.length) return null
  if (missing.length) { console.log('Login is off. Missing settings: ' + missing.join(', ')); return null }
  const all = (...l) => { const set = l.filter(k => env[k]); if (set.length && set.length < l.length) console.log('Missing settings: ' + l.filter(k => !env[k]).join(', ')); return set.length === l.length }
  const byMail = all('MAIL_HOST', 'MAIL_USER', 'MAIL_PASSWORD'), bySms = all('SMS_KEY', 'SMS_TEMPLATE'), byGoogle = all('GOOGLE_CLIENT_ID')
  const [{ sqlServer, isAws }, { default: mailer }] = await Promise.all([import('./sqlserver.js'), import('nodemailer')]), port = +(env.MAIL_PORT || 465)
  const post = byMail && mailer.createTransport({ host: env.MAIL_HOST, port, secure: port === 465, requireTLS: port !== 465, auth: { user: env.MAIL_USER, pass: env.MAIL_PASSWORD } })
  const server = env.DB_SERVER.trim().replace(/^tcp:|[,:]\d+$/g, ''), store = sqlServer({ server, database: env.DB_NAME, user: env.DB_USER, password: env.DB_PASSWORD, port: env.DB_PORT || 1433, tables })
  return { store, secret: sha('udupi-darshana:' + env.DB_PASSWORD), sms: bySms ? msg91({ key: env.SMS_KEY, template: env.SMS_TEMPLATE }) : null, smsDay: +env.SMS_DAILY_LIMIT || 300, google: byGoogle ? googleLogin(env.GOOGLE_CLIENT_ID.trim(), undefined, (env.GOOGLE_IOS_CLIENT_ID || '').trim()) : null, apple: appleLogin({ team: env.APPLE_TEAM_ID, keyId: env.APPLE_LOGIN_KEY_ID, key: env.APPLE_LOGIN_KEY }), mail: byMail && ((to, code) => post.sendMail({ from: `"Udupi Darshana" <${env.MAIL_FROM || env.MAIL_USER}>`, to, ...letter(code) })), check: async () => { const o = {}; try { await store.ready(); o.database = 'ok' } catch (e) { const ip = /IP address '([\d.]+)'/.exec(e.message)?.[1]; const away = isAws(server) && /ETIMEOUT|ESOCKET/.test(e.code) && await fetch('https://checkip.amazonaws.com', { signal: AbortSignal.timeout(5000) }).then(r => r.text()).then(t => /^[\d.]+$/.exec(t.trim())?.[0]).catch(() => ''); o.database = ip ? 'blocked: allow the address ' + ip + ' in the Azure firewall' : away ? 'no answer: allow the address ' + away + ', port 1433, in the AWS security group' : 'failed: ' + (e.code || 'error') } o.google = byGoogle ? 'set' : 'not set'; o.mobile = bySms ? 'set' : 'not set'; if (!post) o.mail = 'not set'; else try { await post.verify(); o.mail = 'ok' } catch (e) { o.mail = 'failed: ' + (e.code || 'error') } return o } }
}
