// Runs every hour on GitHub. Reads public sources, writes src/data/live.json. One source failing never breaks the others: its last good answer is kept.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { EVENTS } from '../src/data/culture.js'
import { ALL } from '../src/data/places.js'
import { DIRECTORY } from '../src/data/directory.js'
import { ACCOUNTS_URL, REGION } from '../src/config.js'
import { official, rss, sort, merge, alerts, isoIST } from './read.mjs'
const FILE = process.env.LIVE_FILE || 'src/data/live.json', UA = 'UdupiDarshana/1.0 (visitor events reader; hourly)'
const WXALL = `https://api.open-meteo.com/v1/forecast?latitude=${ALL.map(p => p.lat).join(',')}&longitude=${ALL.map(p => p.lng).join(',')}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=7`
export const places = (j, at) => { if (!Array.isArray(j) || j.length !== ALL.length) throw new Error('unexpected answer'); return { at, p: Object.fromEntries(j.map((x, i) => [ALL[i].id, { t: Math.round(x.current.temperature_2m), c: x.current.weather_code, d: x.daily.time.map((day, k) => [day, Math.round(x.daily.temperature_2m_max[k]), Math.round(x.daily.temperature_2m_min[k]), x.daily.precipitation_probability_max[k], x.daily.weather_code[k]]) }])) } }
export async function get(url, tries = 3) {
  for (let i = 1; ; i++) try {
    const r = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html,application/rss+xml,application/json,*/*' }, signal: AbortSignal.timeout(25000) }); if (!r.ok) throw new Error('answered ' + r.status)
    const t = await r.text(); if (t.length > 8e6) throw new Error('too large'); return t
  } catch (e) { if (i >= tries) throw e; await new Promise(f => setTimeout(f, 3000 * i)) }
}
// Headlines saved before a rule was tightened are cleaned up too.
const JUNK = /\bgreet\w*\b/i
const NEWS = [['News Karnataka', 'newskarnataka.com', 'https://newskarnataka.com/udupi/feed/'], ['Udupi Times', 'udupitimes.com', 'https://udupitimes.com/feed/'], ['Mangalorean', 'mangalorean.com', 'https://mangalorean.com/feed/']]
const TOUR = 'https://www.udupitourism.com/experience/festivals-and-events', WARN = 'https://sachet.ndma.gov.in/cap_public_website/rss/rss_india.xml'
const WX = 'https://api.open-meteo.com/v1/forecast?latitude=13.34&longitude=74.74&current=temperature_2m,weather_code&daily=precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=1', SEA = 'https://marine-api.open-meteo.com/v1/marine?latitude=13.35&longitude=74.6&daily=wave_height_max&timezone=Asia%2FKolkata&forecast_days=1'
// Is a business website gone? Only a clear "no such page" or "no such address" counts; a slow or guarded site does not.
export async function gone(url) { try { const r = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(15000) }); r.body?.cancel(); return [404, 410].includes(r.status) } catch (e) { return ['ENOTFOUND', 'ERR_TLS_CERT_ALTNAME_INVALID'].includes(e.cause?.code) } }
export async function checkLinks(was = {}, isGone = gone, list = DIRECTORY) {
  const urls = [...new Set(list.map(b => b.web).filter(Boolean))], out = {}
  for (let i = 0; i < urls.length; i += 8) await Promise.all(urls.slice(i, i + 8).map(async u => { if (await isGone(u)) out[u] = (was[u] || 0) + 1 }))
  // If a third of all sites look gone, the fault is ours, not theirs.
  return Object.keys(out).length > urls.length / 3 ? was : out
}
export async function run({ fetchText = get, prev = {}, now = Date.now(), links = false, isGone } = {}) {
  const today = isoIST(now), at = new Date(now).toISOString(), was = prev.raw || {}, sources = [], raw = { official: was.official || [], news: [], offs: [], links: links ? await checkLinks(was.links, isGone) : was.links || {} }
  const ask = async (name, url, f) => { const old = prev.sources?.find(s => s.name === name); try { const found = await f(await fetchText(url)); sources.push({ name, url, ok: true, at, found }) } catch (e) { sources.push({ name, url, ok: false, at: old?.at || null, why: String(e.message || e).slice(0, 90) }) } }
  let news = [], notices = [], seen = []
  await ask('Udupi Tourism', TOUR, t => { const l = official(t); if (l.length < 5) throw new Error('page layout changed'); raw.official = l; return l.length })
  for (const [name, host, url] of NEWS) await ask(name, url, t => { const items = rss(t, host); if (!items.length) throw new Error('no items'); let n = 0
    for (const i of items) { const r = sort(i, name, now); if (!r) continue; n++; if (r.event) raw.news.push(r.event); if (r.off) raw.offs.push({ ...r.off, at: i.at }); if (r.notice) notices.push(r.notice); if (r.news) news.push(r.news) } return n })
  await ask('National disaster alerts (NDMA)', WARN, t => { const items = rss(t, 'sachet.ndma.gov.in'), l = alerts(items, 'NDMA', now); notices.unshift(...l); return l.length })
  let weather = prev.weather || null
  await ask('Open-Meteo', WX, async t => { const j = JSON.parse(t), w = { t: Math.round(j.current.temperature_2m), rain: j.daily.precipitation_probability_max[0], at }; if (!Number.isFinite(w.t)) throw new Error('no reading'); try { const h = JSON.parse(await fetchText(SEA)).daily.wave_height_max[0]; if (Number.isFinite(h)) w.wave = Math.round(h * 10) / 10 } catch { /* weather without waves is still useful */ } weather = w; return 1 })
  let wx = prev.wx || null
  await ask('Weather for each place (Open-Meteo)', WXALL, t => { wx = places(JSON.parse(t), at); return ALL.length })
  // The rows typed into our own database. When that server does not answer, the last copy stays.
  let content = prev.content || null
  if (ACCOUNTS_URL) await ask('Our own database', ACCOUNTS_URL + 'content?region=' + REGION, t => { const c = JSON.parse(t); if (!Array.isArray(c.rows) || isNaN(Date.parse(c.at))) throw new Error('not ready'); if (!content || Date.parse(c.at) >= Date.parse(content.at)) content = { at: c.at, rows: c.rows }; return c.rows.length })
  const uniq = (l, k) => { const s = new Set(); return l.filter(x => !s.has(k(x)) && s.add(k(x))) }
  raw.news = uniq([...raw.news, ...(was.news || [])], e => e.id).filter(e => (e.to || e.from) >= today)
  raw.offs = uniq([...raw.offs, ...(was.offs || [])], e => e.url).filter(e => e.at > now - 45 * 864e5)
  notices = uniq([...notices, ...(prev.notices || [])], n => n.url).filter(n => n.until >= today).slice(0, 8)
  news = uniq(uniq([...news, ...(prev.news || [])], n => n.url), n => n.title.toLowerCase()).filter(n => !JUNK.test(n.title)).filter(n => Date.parse(n.at) > now - 10 * 864e5).sort((a, b) => a.at < b.at ? 1 : -1).slice(0, 24)
  seen = merge(EVENTS, raw.official, raw.news, raw.offs, today)
  return { v: 1, at, events: seen, notices, news, weather, wx, ...(content ? { content } : {}), sources, dead: Object.keys(raw.links).filter(u => raw.links[u] >= 3), raw }
}
if (process.argv[1]?.endsWith('run.mjs')) {
  let prev = {}; try { prev = JSON.parse(readFileSync(FILE, 'utf8')) } catch { /* first run */ }
  const out = await run({ prev, links: new Date().getUTCHours() === 21 }); writeFileSync(FILE, JSON.stringify(out, null, 1) + '\n')
  for (const s of out.sources) console.log(s.ok ? `OK      ${s.name}: ${s.found}` : `FAILED  ${s.name}: ${s.why}`)
  console.log(`${out.events.length} events, ${out.notices.length} notices, ${out.news.length} headlines`)
  // Keep a copy in the project when something changed, and once a day in any case.
  const core = j => JSON.stringify([j.events, j.notices, j.news, j.raw?.links, j.content?.rows]), save = core(out) !== core(prev) || !(Date.now() - Date.parse(prev.at) < 72e6)
  // A source silent for two days makes one run a day fail on purpose, so GitHub emails the owner. The site is still updated.
  const silent = out.sources.filter(s => !s.ok && !(Date.now() - Date.parse(s.at) < 1728e5)), hour = new Date().getUTCHours()
  for (const s of silent) console.log(`::warning::${s.name} has not answered for two days: ${s.why}`)
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `save=${save}\nsilent=${silent.length > 0 && hour === 3}\n`)
}
