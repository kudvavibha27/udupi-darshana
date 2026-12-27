// Only the login and saved trips, for the free Azure web app. The website itself stays on GitHub.
import { readFileSync } from 'node:fs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { accounts, fromSettings } from './accounts.js'
import { tidy } from '../src/lib/rows.js'
const HOME = 'https://udupi.mahamayahomestays.cloud/'
const MIN = 6e4, esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
// The rows of dbo.content, kept in memory and on disk. The database is read only after a change, when it is awake anyway, or once a day.
export function contentOf(read, file, now = Date.now, log = console.log) {
  let kept = null, busy = null, tried = 0; try { kept = JSON.parse(readFileSync(file, 'utf8')) } catch { /* first start */ }
  const load = () => busy ||= (tried = now(), read()).then(l => {
    const notes = [], rows = []; for (const r of l) { const t = tidy(r); if (t.row) rows.push(Object.fromEntries(Object.entries(t.row).filter(([, v]) => v !== '' && v !== null))); for (const n of [...t.bad.map(b => b + ' (this row is not shown)'), ...(t.note || [])]) notes.push(`Row ${r.id}, ${r.name || 'no name'}: ${n}`) }
    kept = { at: new Date(now()).toISOString(), rows, notes }; try { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, JSON.stringify(kept)) } catch (e) { log('Content not saved: ' + e.message) } return kept }).finally(() => { busy = null })
  return { get: () => kept, load, tried: () => tried, age: () => kept ? now() - Date.parse(kept.at) : Infinity }
}
export function login(people, why = 'off', content = null) {
  const app = express(); app.disable('x-powered-by'); app.set('trust proxy', 1)
  // Azure adds the port to the visitor's address, which would make every request look like a new visitor.
  app.use((q, r, next) => { const f = q.headers['x-forwarded-for']; if (f) q.headers['x-forwarded-for'] = f.replace(/(\d+\.\d+\.\d+\.\d+):\d+/g, '$1').replace(/\[([^\]]+)\]:\d+/g, '$1'); r.set({ 'X-Content-Type-Options': 'nosniff', 'Strict-Transport-Security': 'max-age=31536000' }); next() })
  let seen = null
  app.get('/health', async (q, r) => r.set('Cache-Control', 'no-store').json({ login: people ? (seen && Date.now() - seen.t < 6e4 ? seen : (seen = { ...await people.check(), t: Date.now() })) : why }))
  const quiet = () => { if (content && Date.now() - content.tried() > 10 * MIN) content.load().catch(e => console.log('Content: ' + e.message)) }
  app.get('/content', async (q, r) => {
    if (content && content.age() > 24 * 60 * MIN) quiet()
    const c = content?.get(), region = String(q.query.region || 'udupi').toLowerCase(); r.set({ 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=60' })
    if (!c) return r.status(503).set('Cache-Control', 'no-store').json({ error: 'not ready' }); r.json({ at: c.at, rows: c.rows.filter(x => x.region === region) })
  })
  // The owner opens this page after changing rows. It says what was read and what is wrong with any row.
  const used = { day: '', n: 0 }
  app.get('/refresh', async (q, r) => {
    r.set('Cache-Control', 'no-store'); const page = (h, l = []) => r.send(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Udupi Darshana</title><body style="font:18px/1.6 system-ui;max-width:640px;margin:40px auto;padding:0 20px;color:#1c2333"><h1 style="color:#a5132c">${esc(h)}</h1>${l.map(x => `<p>${esc(x)}</p>`).join('')}`)
    if (!content) return page('The database is not connected'); const d = new Date().toISOString().slice(0, 10); if (used.day !== d) Object.assign(used, { day: d, n: 0 })
    if (content.get() && Date.now() - content.tried() < MIN) return page('Just updated', ['Please wait one minute before updating again.']); if (++used.n > 60) return page('Enough for today', ['The app updates by itself once a day too.'])
    try { const c = await content.load(), kinds = {}; for (const x of c.rows) if (x.show) kinds[x.kind] = (kinds[x.kind] || 0) + 1; page('Updated', [c.rows.length ? 'Now in the app: ' + (Object.entries(kinds).map(([k, n]) => `${n} ${k}`).join(', ') || 'nothing shown') + '. Open or refresh the app to see it.' : 'The content table is empty.', ...c.notes]) } catch (e) { console.log('Content: ' + e.message); page('Not updated', ['The database did not answer. Wait one minute and refresh this page.']) }
  })
  // Somebody just used the database, so it is awake: a good moment to read the content again.
  app.use('/api', (q, r, next) => { if (q.method === 'POST') r.on('finish', () => { if (r.statusCode < 400) quiet() }); next() })
  if (people) app.use('/api', accounts(people)); else app.use('/api', (q, r) => r.set({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type' }).json({ login: false }))
  // Google Search Console asks for this small file to prove whose address this is. SITE_VERIFY is the file name it gives.
  const proof = /^google[0-9a-z]{8,40}\.html$/.exec((process.env.SITE_VERIFY || '').trim())?.[0]
  if (proof) app.get('/' + proof, (q, r) => r.type('html').send('google-site-verification: ' + proof))
  app.get('/robots.txt', (q, r) => r.type('text').send('User-agent: *\nAllow: /\n'))
  // No sending people on to another address and nothing to type here: that is what a false login page would do.
  app.get('/', (q, r) => r.send(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Udupi Darshana data service</title><body style="font:18px/1.6 system-ui;max-width:640px;margin:40px auto;padding:0 20px;color:#1c2333"><h1 style="color:#a5132c">Udupi Darshana data service</h1><p>This address only stores saved trips and travel listings for the Udupi Darshana app. There is no login page here, and we never ask for a password.</p><p>The website is <a href="${HOME}">${HOME}</a>. <a href="${HOME}privacy.html">Privacy</a>. Questions: mahamayaenterprise23@gmail.com</p>`))
  app.use((q, r) => r.status(404).type('text').send('Not found'))
  return app
}
if (!process.env.VITEST) {
  let why; const here = dirname(fileURLToPath(import.meta.url))
  const people = await fromSettings(process.env, readFileSync(join(here, 'tables.sql'), 'utf8')).catch(e => { why = 'off: ' + e.message; console.log('Login is ' + why); return null })
  login(people, why, people ? contentOf(people.store.content, join(process.env.DATA_DIR || join(homedir(), 'udupi-darshana-data'), 'content.json')) : null).listen(process.env.PORT || 3000, () => console.log('Udupi Darshana login is running'))
}
