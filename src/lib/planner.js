import { PLACES, NEARBY, byId } from '../data/places.js'
import { EVENTS } from '../data/culture.js'
import { RIDES, STAY_COST, FOOD_COST } from '../data/travel.js'

export const BASES = {
  Udupi: { lat: 13.3409, lng: 74.7421 }, Malpe: { lat: 13.35, lng: 74.705 }, Manipal: { lat: 13.35, lng: 74.785 },
  Kundapura: { lat: 13.6269, lng: 74.693 }, Karkala: { lat: 13.2137, lng: 74.9921 }, Kollur: { lat: 13.8638, lng: 74.8145 },
}
const PACE = { easy: 360, steady: 480, full: 600 }

export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d) }

// Usual district ban on boats and water sports. A live closure from the admin page overrides this.
export const seaClosed = s => { const md = s.slice(5); return md >= '05-15' && md <= '09-15' }
export const eventsOn = (s, list = EVENTS) => list.filter(e => !['postponed', 'cancelled'].includes(e.status) && s >= e.from && s <= (e.to || e.from))

export function km(a, b) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(h)) * 1.35 // roads bend: 35% over straight line
}
export const driveMins = (a, b) => { const d = km(a, b); return d < 0.6 ? 5 : Math.round((d / 34) * 60 + 6) }

function route(base, list) {
  const left = [...list], out = []; let at = base
  while (left.length) {
    left.sort((a, b) => km(at, a) - km(at, b))
    at = left.shift(); out.push(at)
  }
  // finish at a sunset spot when there is one
  const i = out.findLastIndex(p => ['beach', 'view'].includes(p.cat) && !p.trek && !p.sea)
  if (i > -1 && i < out.length - 1) out.push(...out.splice(i, 1))
  return out
}
const dayLoad = (base, list) => {
  let at = base, t = 0
  for (const p of list) { t += driveMins(at, p) + p.mins; at = p }
  return t + driveMins(at, base) + (list.length ? 45 : 0)
}

export function makePlan(opt) {
  const { days, start, base = 'Udupi', likes = [], pace = 'steady', kids, elders, nearby } = opt
  const b = BASES[base] || BASES.Udupi, used = new Set(), out = []
  const likeHidden = likes.includes('hidden')
  const score = p => (p.must ? 3 : 0) + (likes.includes(p.cat) ? 4 : 0) + (likeHidden && p.hidden ? 4 : 0) + (kids && p.cat === 'family' ? 2 : 0) - km(b, p) / 40
  for (let d = 0; d < days; d++) {
    const date = addDays(start, d), limit = PACE[pace]
    const ok = p => !used.has(p.id) && !p.noplan && !(p.sea && seaClosed(date)) && !(p.trek && (elders || kids || seaClosed(date)))
    const pool = [...PLACES, ...(nearby ? NEARBY : [])].filter(ok)
    if (!pool.length) { out.push({ date, stops: [] }); continue }
    let chosen = []
    const seeds = pool.sort((a, c) => score(c) - score(a))
    for (const seed of seeds) if (dayLoad(b, [seed]) <= limit) { chosen = [seed]; break }
    if (chosen.length) for (;;) {
      const seed = chosen[0]
      const next = pool.filter(p => !chosen.includes(p)).map(p => [p, score(p) - km(seed, p) / 6]).sort((x, y) => y[1] - x[1])
        .find(([p, s]) => s > -3 && dayLoad(b, route(b, [...chosen, p])) <= limit)
      if (!next || chosen.length >= 6) break
      chosen.push(next[0])
    }
    chosen.forEach(p => used.add(p.id))
    out.push({ date, stops: route(b, chosen).map(p => p.id) })
  }
  return { ...opt, base, plan: out }
}

const clock = m => { const h = Math.floor(m / 60) % 24; return `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }
export function timeline(trip, i) {
  const base = BASES[trip.base], day = trip.plan[i], rows = []
  let at = base, t = 8 * 60 + 30, lunch = false, dist = 0
  for (const id of day.stops) {
    const p = byId[id]; if (!p) continue
    const d = driveMins(at, p); dist += km(at, p); t += d
    if (!lunch && t >= 12 * 60 + 15) { rows.push({ lunch: 1, time: clock(t) }); t += 45; lunch = true }
    const last = id === day.stops.at(-1)
    if (last && ['beach', 'view'].includes(p.cat) && !p.sea && !p.trek && t < 16 * 60 + 30) { rows.push({ rest: 1, time: clock(t) }); t = 16 * 60 + 30 }
    rows.push({ p, drive: d, time: clock(t), end: clock(t + p.mins), closed: !!p.sea && seaClosed(day.date) })
    t += p.mins; at = p
  }
  dist += km(at, base); t += driveMins(at, base)
  return { rows, back: clock(t), late: t > 21 * 60, km: Math.round(dist) }
}

export function budget(trip) {
  const { days, people = 2, ride = 'taxi', level = 'comfort' } = trip
  const nights = Math.max(0, days - 1), rooms = Math.ceil(people / 2)
  const dist = trip.plan.reduce((s, _, i) => s + timeline(trip, i).km, 0)
  const r = RIDES.find(x => x.id === ride) || RIDES[0]
  const cars = ride === 'bike' ? Math.ceil(people / 2) : ride === 'tempo' ? Math.ceil(people / 16) : ride === 'auto' ? 1 : Math.ceil(people / 4)
  const fuel = ride === 'selfdrive' ? dist * 8 * cars : ride === 'bike' ? dist * 2.5 * cars : 0
  const visits = trip.plan.flatMap(d => d.stops).reduce((s, id) => s + (id === 'st-marys-island' ? 350 : byId[id]?.cat === 'museum' ? 150 : 20), 0) * people
  const items = [['Stay', STAY_COST[level] * nights * rooms], ['Food', FOOD_COST[level] * days * people], [r.name, Math.round(r.perDay * days * cars + fuel)], ['Tickets and small costs', visits]]
  return { items, total: items.reduce((s, x) => s + x[1], 0), nights, rooms, dist }
}

export const label = r => `${r.time} ${r.lunch ? 'Lunch' : r.rest ? 'Free time until the light softens' : r.p.name}`
export function asText(trip) {
  return ['My Udupi trip', ...trip.plan.map((d, i) => {
    const tl = timeline(trip, i)
    return `\nDay ${i + 1}, ${parse(d.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}\n` +
      (tl.rows.map(r => label(r)).join('\n') || 'Free day')
  })].join('\n')
}
export function asIcs(trip) {
  const esc = s => s.replace(/[\\;,]/g, m => '\\' + m)
  const body = trip.plan.map((d, i) => ['BEGIN:VEVENT', `UID:${d.date}-${i}@udupi`, `DTSTAMP:${iso(new Date()).replace(/-/g, '')}T000000Z`,
    `DTSTART;VALUE=DATE:${d.date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${addDays(d.date, 1).replace(/-/g, '')}`,
    `SUMMARY:Udupi day ${i + 1}`, `DESCRIPTION:${esc(timeline(trip, i).rows.map(r => label(r)).join(' / '))}`, 'END:VEVENT'].join('\r\n'))
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Udupi//Trip//EN', ...body, 'END:VCALENDAR'].join('\r\n')
}

// Sunset for Udupi, good to a few minutes.
export function sunset(date = new Date(), lat = 13.34, lng = 74.74) {
  const n = Math.floor((date - new Date(date.getFullYear(), 0, 0)) / 864e5), r = Math.PI / 180
  const B = 360 / 365 * (n - 81) * r, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B)
  const dec = 23.45 * r * Math.sin(B), ha = Math.acos((Math.sin(-0.833 * r) - Math.sin(lat * r) * Math.sin(dec)) / (Math.cos(lat * r) * Math.cos(dec))) / r
  return clock(Math.round(720 + 4 * ha - 4 * (lng - 82.5) - eot))
}
