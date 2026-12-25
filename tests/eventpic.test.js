import { test, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { eventSubject } from '../src/data/eventpic.js'
const read = f => JSON.parse(readFileSync(new URL(f, import.meta.url)))
const P = read('../src/data/photos.json'), L = read('../src/data/live.json')
const s = (name, place = 'Udupi') => eventSubject({ name, place, kind: 'festival' })
test('every event on the list has a photo of its own subject', () => { for (const e of L.events) expect(P[eventSubject(e)]?.length, e.name).toBeGreaterThan(0) })
test('chariots never stand in for something else', () => {
  expect(s('Karnataka State Inter University Athletics Championships')).toBe('ev-athletics'); expect(s('Suggi Mari Pooje, Kaup', 'Marigudi temples, Kaup')).toBe('kaup-marigudi'); expect(s('Jarde Mari Pooje')).toBe('kaup-marigudi')
  expect(s('Maha Shivaratri')).toBe('koteshwara'); expect(s('Ugadi')).toBe('ev-ugadi'); expect(s('Udupi Triathlon')).toBe('ev-triathlon'); expect(s('Uchila Dasara')).toBe('uchila')
  expect(s('Mookambika Temple – Annual Car Festival', 'Kollur')).toBe('kollur'); expect(s('Shankaranarayana Jatre and Rathotsava')).toBe('rathotsava')
  expect(s('Book fair', 'Town hall')).toBe(null)
})
test('nothing is a repeat inside one gallery', () => { for (const [k, l] of Object.entries(P)) expect(new Set(l.map(p => p.source)).size, k).toBe(l.length) })
import { infoOf } from '../src/data/eventinfo.js'
test('a temple car festival is not explained as Shankaracharya', () => { expect(infoOf({ kind: 'festival', name: 'Shankaranarayana Jatre and Rathotsava' }).tradition).toBe('rathotsava'); expect(infoOf({ kind: 'festival', name: 'Sri Shankara Vijayotsava' }).what).toMatch(/Shankaracharya/) })
