// Runs the website on ordinary Node.js hosting such as Hostinger, and keeps live events fresh by itself.
// With the database settings filled in, it also runs login and saved trips.
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { run as collect } from '../robot/run.mjs'
import { accounts, fromSettings } from './accounts.js'
const HERE = dirname(fileURLToPath(import.meta.url)), HOUR = 36e5
// Kept outside the website folder, because a new upload replaces everything inside it.
const KEEP = process.env.DATA_DIR || join(homedir(), 'udupi-darshana-data'), FILE = join(KEEP, 'live.json')
const read = f => { try { const j = JSON.parse(readFileSync(f, 'utf8')); return j.v === 1 && Array.isArray(j.events) && j.events.length ? j : null } catch { return null } }
const age = j => Date.now() - Date.parse(j.at)
const packed = read(join(HERE, 'start.json')), kept = read(FILE)
let data = kept && (!packed || age(kept) < age(packed)) ? kept : packed, busy = null, tried = 0, linksDay = ''
export function refresh(run = collect) {
  if (busy) return busy
  tried = Date.now()
  const day = new Date().toISOString().slice(0, 10), links = linksDay !== day
  return busy = run({ prev: data || {}, links }).then(j => {
    if (!j.sources.some(s => s.ok)) return console.log('No source answered; keeping the last list')
    data = j; linksDay = day
    try { mkdirSync(KEEP, { recursive: true }); writeFileSync(FILE + '.new', JSON.stringify(j)); renameSync(FILE + '.new', FILE) } catch (e) { console.log('Not saved to disk: ' + e.message) }
    console.log(`${j.events.length} events; ` + j.sources.map(s => `${s.name} ${s.ok ? 'ok' : 'failed'}`).join(', '))
  }).catch(e => console.log('Refresh failed: ' + e.message)).finally(() => { busy = null })
}
const due = () => !data || (age(data) > HOUR && Date.now() - tried > HOUR / 6)
export function site(pub = join(HERE, 'public'), run, people = null) {
  const app = express(); app.disable('x-powered-by'); app.set('trust proxy', 1)
  app.use((q, r, next) => { r.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Cross-Origin-Opener-Policy': 'same-origin-allow-popups', 'X-Frame-Options': 'SAMEORIGIN', 'Strict-Transport-Security': 'max-age=31536000' }); next() })
  app.get('/live.json', async (q, r) => {
    // A sleeping site wakes on the first visit; that visitor waits a few seconds at most for a fresh list.
    if (due()) await Promise.race([refresh(run), new Promise(f => setTimeout(f, 7000))])
    if (!data) return r.status(503).json({ error: 'starting' })
    const { raw: _, ...open } = data; r.set({ 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=120' }).json(open)
  })
  let seen = null
  app.get('/health', async (q, r) => r.set('Cache-Control', 'no-store').json({ login: people ? (seen && Date.now() - seen.t < 3e5 ? seen : (seen = { ...await people.check(), t: Date.now() })) : 'off', ok: !!data && age(data) < 3 * HOUR, refreshed: data?.at, events: data?.events.length, sources: data?.sources.map(({ name, ok, at, found, why }) => ({ name, ok, at, found, why })) }))
  if (people) app.use('/api', accounts(people)); else app.use('/api', (q, r) => r.set({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type' }).json({ login: false }))
  app.use(express.static(pub, { index: 'index.html', setHeaders: (r, f) => r.set('Cache-Control', /[\\/]assets[\\/]/.test(f) ? 'public, max-age=31536000, immutable' : /[\\/]photos[\\/]/.test(f) ? 'public, max-age=604800' : 'no-cache') }))
  app.use((q, r) => r.status(404).sendFile(join(pub, 'index.html')))
  return app
}
if (!process.env.VITEST) {
  const people = await fromSettings(process.env, readFileSync(join(HERE, 'tables.sql'), 'utf8')).catch(e => { console.log('Login is off: ' + e.message); return null })
  site(undefined, undefined, people).listen(process.env.PORT || 3000, () => console.log('Udupi Darshana is running'))
  if (due()) refresh()
  setInterval(() => { if (due()) refresh() }, 5 * 6e4)
}
