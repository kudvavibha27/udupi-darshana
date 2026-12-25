import { test, expect } from 'vitest'
import { makePlan, suggest, addEvent, look, googleDay, timeline, budget, seaClosed, sunset, asIcs, asText } from '../src/lib/planner.js'
import { ALL, byId, TALUKS, PLACES, WORSHIP } from '../src/data/places.js'
import { TRADITIONS, EVENTS } from '../src/data/culture.js'

const base = { days: 3, start: '2027-01-02', base: 'Udupi', likes: ['beach', 'temple'], pace: 'steady', people: 4, ride: 'taxi', level: 'comfort' }

test('ids are unique and every taluk is covered', () => {
  for (const l of [ALL, TRADITIONS, EVENTS]) expect(new Set(l.map(x => x.id)).size).toBe(l.length)
  for (const t of TALUKS) expect(PLACES.filter(p => p.taluk === t).length).toBeGreaterThan(3)
  for (const e of EVENTS) if (e.tradition) expect(TRADITIONS.some(t => t.id === e.tradition)).toBe(true)
})
test('no repeats and no late nights, for every base, length and pace', () => {
  for (const b of ['Udupi', 'Malpe', 'Manipal', 'Kundapura', 'Karkala', 'Kollur']) for (const days of [1, 2, 3, 5, 7]) for (const pace of ['easy', 'steady', 'full']) {
    const t = makePlan({ ...base, base: b, days, pace }), ids = t.plan.flatMap(d => d.stops)
    expect(t.plan.length).toBe(days); expect(new Set(ids).size).toBe(ids.length)
    t.plan.forEach((d, i) => { expect(d.stops.length).toBeGreaterThan(0); expect(timeline(t, i).late).toBe(false) })
  }
})
test('monsoon plans never use the sea or treks', () => {
  const ids = makePlan({ ...base, days: 7, start: '2027-07-10', likes: ['beach', 'nature'] }).plan.flatMap(d => d.stops)
  for (const id of ids) { expect(byId[id].sea).toBeFalsy(); expect(byId[id].trek).toBeFalsy() }
  expect(seaClosed('2027-05-14')).toBe(false); expect(seaClosed('2027-05-15')).toBe(true); expect(seaClosed('2027-09-16')).toBe(false)
})
test('elders and children are kept off treks; protected sites are never planned', () => {
  const ids = makePlan({ ...base, days: 7, elders: true, likes: ['nature', 'hidden', 'heritage'] }).plan.flatMap(d => d.stops)
  for (const id of ids) { expect(byId[id].trek).toBeFalsy(); expect(byId[id].noplan).toBeFalsy() }
})
test('likes change the plan', () => {
  const n = k => makePlan({ ...base, days: 2, likes: [k] }).plan.flatMap(d => d.stops).filter(id => byId[id].cat === k).length
  expect(n('beach')).toBeGreaterThan(2); expect(n('temple')).toBeGreaterThan(2)
})
test('budget adds up', () => {
  const t = makePlan(base), b = budget(t)
  expect(b.nights).toBe(2); expect(b.rooms).toBe(2)
  expect(b.items[0][1]).toBe(2800 * 2 * 2); expect(b.items[1][1]).toBe(700 * 3 * 4); expect(b.items[2][1]).toBe(2600 * 3)
  expect(b.total).toBe(b.items.reduce((s, x) => s + x[1], 0))
})
test('exports and sunset', () => {
  const t = makePlan(base); expect(asText(t)).toContain('Day 3'); expect(asIcs(t).match(/BEGIN:VEVENT/g).length).toBe(3)
  expect(sunset(new Date(2026, 11, 23))).toMatch(/^6:(0|1)\d PM$/); expect(sunset(new Date(2027, 5, 21))).toMatch(/^(6:5\d|7:0\d) PM$/)
})
test('places of worship appear only when that kind is picked', () => {
  const kinds = w => new Set(makePlan({ ...base, days: 7, nearby: true, likes: ['heritage', 'beach'], worship: w }).plan.flatMap(d => d.stops).map(id => byId[id].worship).filter(Boolean))
  expect([...kinds([])]).toEqual([])
  for (const [k] of WORSHIP) { expect([...kinds([k])]).toEqual([k]); const t = makePlan({ ...base, likes: [], worship: [k] }); for (let i = 0; i < 3; i++) for (const s of suggest(t, i)) expect([undefined, k]).toContain(s.p.worship) }
  for (const b of ['Udupi', 'Manipal', 'Karkala']) for (const likes of [['beach', 'heritage'], ['museum'], []]) for (const [k] of WORSHIP) expect(makePlan({ ...base, base: b, days: 2, likes, worship: [k] }).plan.flatMap(d => d.stops).some(id => byId[id].worship === k)).toBe(true)
  expect(ALL.filter(p => p.cat === 'temple').every(p => p.worship === 'temple')).toBe(true); expect(byId.kaipunjalu.worship).toBe('mosque')
  for (const b of ['Udupi', 'Kundapura', 'Karkala', 'Kollur']) for (const days of [1, 3, 7]) expect(makePlan({ ...base, base: b, days, likes: [], worship: [] }).plan.every(d => d.stops.length)).toBe(true)
})
test('suggestions are new places that are open that day', () => {
  const t = makePlan({ ...base, start: '2027-07-10', likes: ['beach'], worship: [], elders: true }), used = t.plan.flatMap(d => d.stops)
  for (const s of suggest(t, 0, t.plan[0].stops[0])) { expect(used).not.toContain(s.p.id); expect(s.p.sea || s.p.trek || s.p.noplan).toBeFalsy(); expect(s.mins).toBeGreaterThan(0) }
})
const kambala = { id: 'event-kb-miyar', ev: 'kb-miyar', name: 'Miyar Kambala', short: 'Miyar, Karkala', q: 'Miyar, Karkala, Karnataka', lat: 13.1938, lng: 75.0508, mins: 180, late: true, cat: 'event' }
test('a trip can be built around an event', () => {
  const t = makePlan({ ...base, extra: { [kambala.id]: kambala }, wants: [{ id: kambala.id, date: '2027-01-03' }] })
  expect(t.plan[1].stops.at(-1)).toBe(kambala.id); expect(t.plan[1].stops.length).toBeGreaterThan(1); expect(t.plan[0].stops).not.toContain(kambala.id); expect(timeline(t, 1).late).toBe(false)
  expect(asText(t)).toContain('Miyar Kambala'); expect(asIcs(t)).toContain('Miyar Kambala'); expect(budget(t).total).toBeGreaterThan(0); expect(suggest(t, 1, kambala.id).length).toBeGreaterThan(0)
  expect(makePlan({ ...base, extra: { [kambala.id]: kambala }, wants: [{ id: kambala.id, date: '2027-05-01' }] }).plan.flatMap(d => d.stops)).not.toContain(kambala.id)
})
test('an event joins a finished trip and the day still works', () => {
  for (const pace of ['easy', 'steady', 'full']) { const old = makePlan({ ...base, pace }), { trip, out } = addEvent(old, kambala, 0); expect(trip.plan[0].stops.at(-1)).toBe(kambala.id); expect(timeline(trip, 0).late).toBe(false); for (const p of out) expect(trip.plan[0].stops).not.toContain(p.id); expect(trip.plan[0].stops.length - 1 + out.length).toBe(old.plan[0].stops.length); expect(trip.plan.slice(1)).toEqual(old.plan.slice(1)); expect(look(trip, kambala.id).name).toBe('Miyar Kambala') }
})
test('Google Calendar opens with the trip or one day filled in', () => {
  const t = makePlan({ ...base, start: '2027-01-30' }), n = t.plan.length, a = new URL(googleDay(t)).searchParams, b = new URL(googleDay(t, n - 1)).searchParams
  expect(a.get('dates').split('/')[0]).toBe('20270130'); expect(a.get('dates').split('/')[1]).toBe(b.get('dates').split('/')[1]); expect(a.get('details')).toContain('Day 1'); expect(b.get('text')).toBe('Udupi trip, day ' + n); expect(googleDay(t).length).toBeLessThan(8000)
})
test('two travellers with the same wishes get different trips, and each trip still works', () => {
  const plans = Array.from({ length: 30 }, (_, n) => makePlan({ ...base, days: 3, seed: 1000 + n * 77 })), seen = new Set(plans.map(t => t.plan.map(d => d.stops.join()).join('|')))
  expect(seen.size).toBeGreaterThan(24); for (const t of plans) for (let i = 0; i < 3; i++) { expect(t.plan[i].stops.length).toBeGreaterThan(0); expect(timeline(t, i).late).toBe(false) }
  expect(makePlan({ ...base, seed: 5 })).toEqual(makePlan({ ...base, seed: 5 }))
})
