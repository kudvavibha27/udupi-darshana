import { PLACES, NEARBY, byId } from '../data/places.js'
import { EVENTS } from '../data/culture.js'
import { RIDES, STAY_COST, FOOD_COST } from '../data/travel.js'

export const BASES = {
  Udupi: { lat: 13.3409, lng: 74.7421 }, Malpe: { lat: 13.35, lng: 74.705 }, Manipal: { lat: 13.35, lng: 74.785 },
  Kundapura: { lat: 13.6269, lng: 74.693 }, Karkala: { lat: 13.2137, lng: 74.9921 }, Kollur: { lat: 13.8638, lng: 74.8145 },
}
// Kinds of worship places the traveller picked. Trips saved before this choice existed keep their temples.
export const picked = o => o.worship ?? (o.likes?.includes('temple') ? ['temple'] : [])
// A stop is one of our places, or an event the traveller chose to build the trip around.
export const look = (t, id) => byId[id] || t?.extra?.[id]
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

// Races are best late in the day; other events come first, while you are fresh.
const arrange = l => [...l.filter(p => p.ev && !p.late), ...l.filter(p => !p.ev), ...l.filter(p => p.ev && p.late)]
// Puts an event into a finished plan. Stops that no longer fit that day are left out and returned.
export function addEvent(trip, ev, i) {
  const b = BASES[trip.base] || BASES.Udupi, t = { ...trip, extra: { ...trip.extra, [ev.id]: ev }, wants: [...(trip.wants || []).filter(w => w.id !== ev.id), { id: ev.id, date: trip.plan[i].date }] }, keep = [], out = []
  for (const p of trip.plan[i].stops.filter(id => id !== ev.id).map(id => look(t, id)).filter(Boolean)) (p.ev || dayLoad(b, arrange([...keep, p, ev])) <= PACE[trip.pace] + 60 ? keep : out).push(p)
  return { trip: { ...t, plan: trip.plan.map((d, n) => n === i ? { ...d, stops: arrange([...keep, ev]).map(p => p.id) } : d) }, out }
}
// Every new trip carries its own number, which nudges the choice of places, so two travellers with the same wishes get different days.
const nudge = (seed, id) => { if (!seed) return 0; let h = 2166136261 ^ seed; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ h >>> 15) >>> 0) / 4294967296 * 6 }
export const newSeed = () => 1 + Math.floor(Math.random() * 2e9)
export function makePlan(opt) {
  const { days, start, base = 'Udupi', likes = [], pace = 'steady', kids, elders, nearby } = opt
  const b = BASES[base] || BASES.Udupi, used = new Set(), out = []
  const likeHidden = likes.includes('hidden'), holy = picked(opt)
  const score = p => (p.must ? 3 : 0) + (likes.includes(p.cat) || p.worship ? 4 : 0) + (likeHidden && p.hidden ? 4 : 0) + (kids && p.cat === 'family' ? 2 : 0) - km(b, p) / 40 + nudge(opt.seed, p.id)
  // Each kind of worship place that was picked gets at least one visit, however far it is.
  const met = new Set(), owed = p => p.worship && !met.has(p.worship) ? 9 : 0
  const wants = (opt.wants || []).filter(w => opt.extra?.[w.id])
  for (let d = 0; d < days; d++) {
    const date = addDays(start, d), limit = PACE[pace], fixed = wants.filter(w => w.date === date).map(w => opt.extra[w.id])
    const ok = p => !used.has(p.id) && !p.noplan && (!p.worship || holy.includes(p.worship)) && !(p.sea && seaClosed(date)) && !(p.trek && (elders || kids || seaClosed(date)))
    // On a long stay the district's places run out, and the day trips to neighbouring districts begin.
    let pool = [...PLACES, ...(nearby ? NEARBY : [])].filter(ok); if (!pool.length) pool = NEARBY.filter(ok)
    if (!pool.length && !fixed.length) { out.push({ date, stops: [] }); continue }
    let chosen = [...fixed]
    const seeds = pool.sort((a, c) => score(c) + owed(c) - score(a) - owed(a))
    if (!fixed.length) for (const seed of seeds) if (dayLoad(b, [seed]) <= limit) { chosen = [seed]; break }
    if (chosen.length) for (;;) {
      const seed = chosen[0]
      const next = pool.filter(p => !chosen.includes(p)).map(p => [p, score(p) - km(seed, p) / 6]).sort((x, y) => y[1] - x[1])
        .find(([p, s]) => s > -3 && dayLoad(b, route(b, [...chosen, p])) <= limit)
      if (!next || chosen.length >= 6) break
      chosen.push(next[0])
    }
    chosen.forEach(p => { used.add(p.id); if (p.worship) met.add(p.worship) })
    out.push({ date, stops: arrange(route(b, chosen)).map(p => p.id) })
  }
  return { ...opt, base, plan: out }
}

// Places near this day that fit the traveller's choices: to add, or to put in place of `swap`.
export function suggest(trip, i, swap, n = 4) {
  const day = trip.plan[i], used = new Set(trip.plan.flatMap(d => d.stops)), holy = picked(trip), old = look(trip, swap), round = old ? [old] : day.stops.map(id => look(trip, id)).filter(Boolean), from = round.length ? round : [BASES[trip.base] || BASES.Udupi]
  return [...PLACES, ...(trip.nearby ? NEARBY : [])].filter(p => !used.has(p.id) && !p.noplan && (!p.worship || holy.includes(p.worship)) && !(p.sea && seaClosed(day.date)) && !(p.trek && (trip.elders || trip.kids || seaClosed(day.date))))
    .map(p => { const f = from.reduce((a, b) => km(b, p) < km(a, p) ? b : a); return { p, mins: driveMins(f, p), from: f.name, s: km(f, p) - (p.must ? 6 : 0) - (old?.cat === p.cat ? 5 : 0) - (trip.likes?.includes(p.cat) ? 4 : 0) } }).sort((a, b) => a.s - b.s).slice(0, n)
}

const clock = m => { const h = Math.floor(m / 60) % 24; return `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }
export function timeline(trip, i) {
  const base = BASES[trip.base], day = trip.plan[i], rows = []
  let at = base, t = 8 * 60 + 30, lunch = false, dist = 0
  for (const id of day.stops) {
    const p = look(trip, id); if (!p) continue
    const d = driveMins(at, p), road = Math.max(1, Math.round(km(at, p))); let leg = { drive: d, km: road }; dist += km(at, p); t += d
    if (!lunch && t >= 12 * 60 + 15) { rows.push({ lunch: 1, time: clock(t), leg }); leg = null; t += 45; lunch = true }
    const last = id === day.stops.at(-1)
    if (last && ['beach', 'view'].includes(p.cat) && !p.sea && !p.trek && t < 16 * 60 + 30) { rows.push({ rest: 1, time: clock(t), leg }); leg = null; t = 16 * 60 + 30 }
    rows.push({ p, drive: d, leg, time: clock(t), end: clock(t + p.mins), closed: !!p.sea && seaClosed(day.date) })
    t += p.mins; at = p
  }
  dist += km(at, base); t += driveMins(at, base)
  return { rows, back: clock(t), late: t > 21 * 60, km: Math.round(dist), home: driveMins(at, base) }
}

export function budget(trip) {
  const { days, people = 2, ride = 'taxi', level = 'comfort' } = trip
  const nights = Math.max(0, days - 1), rooms = Math.ceil(people / 2)
  const dist = trip.plan.reduce((s, _, i) => s + timeline(trip, i).km, 0)
  const r = RIDES.find(x => x.id === ride) || RIDES[0]
  const cars = ride === 'bike' ? Math.ceil(people / 2) : ride === 'tempo' ? Math.ceil(people / 16) : ride === 'auto' ? 1 : Math.ceil(people / 4)
  const fuel = ride === 'selfdrive' ? dist * 8 * cars : ride === 'bike' ? dist * 2.5 * cars : 0
  const visits = trip.plan.flatMap(d => d.stops).reduce((s, id) => s + (id === 'st-marys-island' ? 350 : byId[id]?.cat === 'museum' ? 150 : 20), 0) * people
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN'), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
  const items = [['Stay', STAY_COST[level] * nights * rooms, nights ? `${many(nights, 'night')}, ${many(rooms, 'room')} at ${inr(STAY_COST[level])}` : 'Day trip, no room needed'], ['Food', FOOD_COST[level] * days * people, `${many(days, 'day')}, ${many(people, 'person').replace('persons', 'people')} at ${inr(FOOD_COST[level])}`], [r.name, Math.round(r.perDay * days * cars + fuel), `${many(days, 'day')}${cars > 1 ? `, ${cars} vehicles` : ''} at ${inr(r.perDay)}${fuel ? `, plus ${inr(fuel)} fuel for ${dist} km` : `, about ${dist} km`}`], ['Tickets and small costs', visits, 'Entry, boat fares and parking']]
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
// Opens Google Calendar with the entry already filled in: one day, or the whole trip when no day is given.
export function googleDay(trip, i) {
  const all = i == null, d = s => s.replace(/-/g, ''), from = all ? trip.plan[0].date : trip.plan[i].date, last = all ? trip.plan.at(-1).date : from
  const text = all ? asText(trip).split('\n').slice(1).join('\n').trim() : timeline(trip, i).rows.map(r => label(r)).join('\n') || 'Free day'
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: all ? `Udupi trip, ${trip.plan.length} days` : `Udupi trip, day ${i + 1}`, dates: `${d(from)}/${d(addDays(last, 1))}`, details: text.slice(0, 1800), location: `${trip.base}, Karnataka` })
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
