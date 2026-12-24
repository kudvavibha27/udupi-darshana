import { test, expect } from 'vitest'
import { makePlan, timeline, budget, seaClosed, sunset, asIcs, asText } from '../src/lib/planner.js'
import { ALL, byId, TALUKS, PLACES } from '../src/data/places.js'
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
