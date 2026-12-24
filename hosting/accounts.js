// Login by e-mail code, and each person's saved trips and places. Works with any store that has the functions in sqlserver.js.
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import express from 'express'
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
export function accounts({ store, mail, secret, now = Date.now, log = console.log }) {
  const r = express.Router(), ips = new Map(), hash = (email, code) => createHmac('sha256', secret).update(email + ':' + code).digest('hex')
  // The app on phones and on GitHub Pages lives at another address. No cookies are used, so any page may ask; only a login key opens anything.
  r.use((q, s, next) => { s.set({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Max-Age': '86400', 'Cache-Control': 'no-store' }); if (q.method === 'OPTIONS') return s.sendStatus(204); next() })
  r.use(express.json({ limit: '4mb' }))
  const busy = (ip, max) => { const t = now(); if (ips.size > 5000) ips.clear(); const x = ips.get(ip); if (!x || t - x.t > HOUR) { ips.set(ip, { t, n: 1 }); return false } return ++x.n > max }
  const go = f => async (q, s) => { try { s.json(await f(q) ?? { ok: true }) } catch (e) { if (!e.status) log('Accounts: ' + e.message); s.status(e.status || 503).json({ code: e.status ? e.code : 'down', message: e.status ? e.message : 'Not available now' }) } }
  const mailOf = q => { const e = String(q.body?.email || '').trim().toLowerCase(); if (e.length > 254 || !/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/.test(e)) throw no(400, 'email', 'Check the address'); return e }
  const keyOf = q => { const m = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(q.get('authorization') || ''); if (!m) throw no(401, 'login', 'Log in first'); return sha(m[1]) }
  const who = async q => { const u = await store.session(keyOf(q)); if (!u) throw no(401, 'login', 'Log in first'); return u }
  r.get('/status', (q, s) => s.json({ login: true }))
  r.post('/code', go(async q => {
    const email = mailOf(q), t = now(); if (busy('c' + q.ip, 30)) throw no(429, 'rate', 'Too many tries')
    const old = await store.code(email), fresh = !old || t - old.hour > HOUR
    if (old && (t - old.sent < MIN - 5000 || (!fresh && old.count >= 5))) throw no(429, 'rate', 'Too many tries')
    const code = String(randomInt(0, 1e6)).padStart(6, '0')
    await store.saveCode(email, { hash: hash(email, code), sent: t, hour: fresh ? t : old.hour, count: fresh ? 1 : old.count + 1 })
    try { await mail(email, code) } catch (e) { log('Mail: ' + e.message); throw no(502, 'mail', 'The email could not be sent') }
  }))
  r.post('/login', go(async q => {
    const email = mailOf(q), t = now(), h = hash(email, String(q.body?.code || '').replace(/\D/g, '')); if (busy('l' + q.ip, 60)) throw no(429, 'rate', 'Too many tries')
    const c = await store.code(email); if (!c || t - c.sent > 10 * MIN || await store.tryCode(email) > 5 || !same(h, c.hash) || !await store.useCode(email, h)) throw no(403, 'code', 'Wrong or old code')
    const user = await store.user(email), key = randomBytes(32).toString('base64url'); await store.addSession(sha(key), user.id, t + 180 * DAY); return { key, user }
  }))
  r.post('/sync', go(async q => { const u = await who(q), l = clean(q.body?.changes ?? [], now()); if (l.length && await store.count(u.id) + l.length > 2000) throw no(400, 'full', 'Too many saved items'); return { items: (await store.sync(u.id, l)).map(i => ({ ...i, body: i.body ? JSON.parse(i.body) : null })) } }))
  r.post('/logout', go(async q => { await store.dropSession(keyOf(q)) }))
  r.post('/delete', go(async q => { const u = await who(q); await store.dropUser(u.id, u.email) }))
  r.use((q, s) => s.status(404).json({ code: 'bad' })); r.use((e, q, s, next) => s.status(400).json({ code: 'bad' }))
  return r
}
export const letter = code => ({ subject: `${code} is your Udupi Darshana code`, text: `Your Udupi Darshana code is ${code}\n\nType it in the app to log in. It works for 10 minutes.\nIf you did not ask for it, you can ignore this email.`, html: `<div style="font-family:Arial,sans-serif;max-width:460px;color:#1b1718"><h2 style="color:#7a0c20">Udupi Darshana</h2><p>Your code is</p><p style="font-size:32px;font-weight:bold;letter-spacing:6px;margin:8px 0">${code}</p><p>Type it in the app to log in. It works for 10 minutes.</p><p style="color:#666">If you did not ask for it, you can ignore this email.</p></div>` })
// Settings come from the hosting panel. With any of them missing, the website runs as before and simply has no login.
export async function fromSettings(env, tables) {
  const need = ['DB_SERVER', 'DB_NAME', 'DB_USER', 'DB_PASSWORD', 'MAIL_HOST', 'MAIL_USER', 'MAIL_PASSWORD'], missing = need.filter(k => !env[k])
  if (missing.length === need.length) return null
  if (missing.length) { console.log('Login is off. Missing settings: ' + missing.join(', ')); return null }
  const [{ sqlServer }, { default: mailer }] = await Promise.all([import('./sqlserver.js'), import('nodemailer')]), port = +(env.MAIL_PORT || 465)
  const post = mailer.createTransport({ host: env.MAIL_HOST, port, secure: port === 465, requireTLS: port !== 465, auth: { user: env.MAIL_USER, pass: env.MAIL_PASSWORD } })
  const store = sqlServer({ server: env.DB_SERVER.replace(/^tcp:|,\d+$/g, ''), database: env.DB_NAME, user: env.DB_USER, password: env.DB_PASSWORD, port: env.DB_PORT || 1433, tables })
  return { store, secret: sha('udupi-darshana:' + env.DB_PASSWORD), mail: (to, code) => post.sendMail({ from: `"Udupi Darshana" <${env.MAIL_FROM || env.MAIL_USER}>`, to, ...letter(code) }), check: async () => { const o = {}; try { await store.ready(); o.database = 'ok' } catch (e) { o.database = 'failed: ' + (e.code || 'error') } try { await post.verify(); o.mail = 'ok' } catch (e) { o.mail = 'failed: ' + (e.code || 'error') } return o } }
}
