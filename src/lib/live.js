// What is on in Udupi now. A robot refreshes live.json every hour; the app starts from the copy it was built with, so it also works offline.
import START from '../data/live.json'
import { store } from './backend.js'
const SITE = (import.meta.env.VITE_SITE_URL || '').replace(/\/*$/, '/'), PREVIEW = import.meta.env.MODE === 'preview'
const arr = x => Array.isArray(x), day = /^20\d\d-\d\d-\d\d$/, https = u => typeof u === 'string' && u.startsWith('https://')
export const good = j => !!j && j.v === 1 && !isNaN(Date.parse(j.at)) && arr(j.events) && j.events.length > 0 && arr(j.notices) && arr(j.news) && j.events.every(e => /^[a-z0-9-]+$/.test(e.id) && e.name && day.test(e.from) && (!e.to || day.test(e.to)) && (!e.src || https(e.src.url))) && [...j.notices, ...j.news].every(n => n.title && https(n.url))
export const newest = (...l) => l.filter(good).sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0]
export const first = () => newest(START, store.get('live', null)) || START
export async function refresh(native) {
  if (PREVIEW || (native && SITE === '/')) return null
  const r = await fetch((native ? SITE : './') + 'live.json?t=' + Math.floor(Date.now() / 3e5), { signal: AbortSignal.timeout(15000), cache: 'no-store' }); if (!r.ok) return null
  const j = await r.json(); if (!good(j)) return null
  store.set('live', j); return j
}
export const ago = (at, now = Date.now()) => { const m = Math.max(0, Math.round((now - Date.parse(at)) / 6e4)); return m < 2 ? 'just now' : m < 60 ? `${m} minutes ago` : m < 120 ? '1 hour ago' : m < 1440 ? `${Math.floor(m / 60)} hours ago` : m < 2880 ? 'yesterday' : `${Math.floor(m / 1440)} days ago` }
