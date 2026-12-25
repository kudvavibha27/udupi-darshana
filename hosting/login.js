// Only the login and saved trips, for the free Azure web app. The website itself stays on GitHub.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { accounts, fromSettings } from './accounts.js'
const HOME = 'https://udupi.mahamayahomestays.cloud/'
export function login(people, why = 'off') {
  const app = express(); app.disable('x-powered-by'); app.set('trust proxy', 1)
  // Azure adds the port to the visitor's address, which would make every request look like a new visitor.
  app.use((q, r, next) => { const f = q.headers['x-forwarded-for']; if (f) q.headers['x-forwarded-for'] = f.replace(/(\d+\.\d+\.\d+\.\d+):\d+/g, '$1').replace(/\[([^\]]+)\]:\d+/g, '$1'); r.set({ 'X-Content-Type-Options': 'nosniff', 'Strict-Transport-Security': 'max-age=31536000' }); next() })
  let seen = null
  app.get('/health', async (q, r) => r.set('Cache-Control', 'no-store').json({ login: people ? (seen && Date.now() - seen.t < 6e4 ? seen : (seen = { ...await people.check(), t: Date.now() })) : why }))
  if (people) app.use('/api', accounts(people)); else app.use('/api', (q, r) => r.set({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type' }).json({ login: false }))
  app.use((q, r) => r.redirect(302, HOME))
  return app
}
if (!process.env.VITEST) {
  let why; const here = dirname(fileURLToPath(import.meta.url))
  const people = await fromSettings(process.env, readFileSync(join(here, 'tables.sql'), 'utf8')).catch(e => { why = 'off: ' + e.message; console.log('Login is ' + why); return null })
  login(people, why).listen(process.env.PORT || 3000, () => console.log('Udupi Darshana login is running'))
}
