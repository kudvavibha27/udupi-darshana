import { afterEach, expect, test } from 'vitest'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { applyContent, withContent } from '../src/lib/content.js'
import { tidy } from '../src/lib/rows.js'
import { PLACES, ALL, byId } from '../src/data/places.js'
import { FOOD, TRADITIONS } from '../src/data/culture.js'
import { DIRECTORY } from '../src/data/directory.js'
import { makePlan } from '../src/lib/planner.js'
import { contentOf, login } from '../hosting/login.js'
import { sqlServer } from '../hosting/sqlserver.js'
import { readFileSync } from 'node:fs'
afterEach(() => { applyContent([{}]); applyContent([]) })
const R = (id, kind, name, x = {}) => ({ id, kind, name, show: true, region: 'udupi', ...x })
test('rows of every kind reach the lists the pages use, and leave again', () => {
  const n = [PLACES.length, FOOD.length, TRADITIONS.length, DIRECTORY.length], photos = {}
  applyContent([R(1, 'place', 'New Beach', { type: 'beach', lat: 13.4, lng: 74.7, photo: 'https://x.in/a.jpg' }), R(2, 'homestay', 'Sea Home', { area: 'Malpe', phone: '98450 12345' }), R(3, 'food', 'Neer dose two', { diet: 'veg' }), R(4, 'tradition', 'Boat Pooja', { type: 'festival' }), R(5, 'event', 'Big Fair', { date_from: '2027-02-01', area: 'Malpe' }), R(6, 'place', 'Elsewhere', { region: 'mysuru' })], photos)
  expect([PLACES.length, FOOD.length, TRADITIONS.length, DIRECTORY.length]).toEqual(n.map(x => x + 1)); expect(byId['db-1'].cat).toBe('beach'); expect(photos['db-1'][0].src).toBe('https://x.in/a.jpg')
  expect(DIRECTORY.find(b => b.name === 'Sea Home')).toMatchObject({ group: 'stay', type: 'homestay', phone: '9845012345' }); expect(withContent([]).map(e => e.name)).toEqual(['Big Fair']); expect(ALL.some(p => p.name === 'Elsewhere')).toBe(false)
  applyContent([], photos); expect([PLACES.length, FOOD.length, TRADITIONS.length, DIRECTORY.length]).toEqual(n); expect(photos).toEqual({}); expect(withContent([])).toEqual([])
})
test('the same name corrects a built-in entry, and show = 0 removes it', () => {
  const old = byId['malpe-beach'], tale = old.story, hotel = DIRECTORY[0], n = DIRECTORY.length
  applyContent([R(1, 'place', old.name, { about: 'Fresh words' }), R(2, hotel.type, hotel.name, { phone: '9900011111' }), R(3, 'event', 'Christmas', { show: false })])
  expect(byId['malpe-beach']).toMatchObject({ short: 'Fresh words', story: tale, lat: old.lat }); expect(DIRECTORY.find(b => b.id === hotel.id).phone).toBe('9900011111'); expect(DIRECTORY.length).toBe(n); expect(withContent([{ id: 'a', name: 'Christmas', from: '2026-12-25' }])).toEqual([])
  applyContent([R(1, 'place', old.name, { show: false })]); expect(byId['malpe-beach']).toBeUndefined(); expect(makePlan({ days: 2, start: '2027-01-10' }).plan.length).toBe(2)
})
test('wrong rows are explained and never reach a page', () => {
  expect(tidy({ id: 1, kind: 'hotl', name: 'X' }).bad[0]).toMatch('not known'); expect(tidy({ id: 1, kind: 'event', name: 'X' }).bad[0]).toMatch('date_from')
  const r = tidy({ id: 1, kind: 'hotel', name: '<b>X</b>', website: 'javascript:alert(1)', photo: 'http://x/a.jpg' }); expect(r.row).toMatchObject({ website: '', photo: '' }); expect(r.row.name).not.toMatch('<')
})
test('visitors read the content from memory; the database is asked only when needed', async () => {
  let asks = 0; const c = contentOf(async () => { asks++; return [{ id: 1, show: true, region: 'udupi', kind: 'hotel', name: 'A' }, { id: 2, show: true, region: 'mysuru', kind: 'hotel', name: 'B' }, { id: 3, kind: 'oops', name: 'C' }] }, join(tmpdir(), 'c' + process.pid + Math.random() + '.json'))
  const s = login(null, 'off', c).listen(0), u = 'http://localhost:' + s.address().port
  try { const first = await fetch(u + '/content'); expect([200, 503]).toContain(first.status); const page = await (await fetch(u + '/refresh')).text(); expect(page).toMatch(/Updated|Just updated/); for (let i = 0; i < 5; i++) { const j = await (await fetch(u + '/content?region=udupi')).json(); expect(j.rows.map(x => x.name)).toEqual(['A']) } expect(asks).toBe(1); expect(c.get().notes[0]).toMatch('Row 3') } finally { s.close() }
})
test.runIf(process.env.TEST_DB_PASSWORD)('the content table works on a real SQL Server', async () => { const st = sqlServer({ server: 'localhost', database: 'udupi new', create: true, user: 'sa', password: process.env.TEST_DB_PASSWORD, local: true, tables: readFileSync('hosting/tables.sql', 'utf8') }); expect(Array.isArray(await st.content())).toBe(true); await st.close() }, 60000)
test('the login server never sends anybody to another address and proves its owner only when asked to', async () => {
  process.env.SITE_VERIFY = 'google1234567890abcdef.html'; const s = login(null).listen(0), u = 'http://localhost:' + s.address().port, get = p => fetch(u + p, { redirect: 'manual' })
  try { const h = await get('/'); expect(h.status).toBe(200); expect(await h.text()).not.toMatch(/<form|<input|<script/); expect((await get('/anything')).status).toBe(404); expect(await (await get('/google1234567890abcdef.html')).text()).toBe('google-site-verification: google1234567890abcdef.html') } finally { delete process.env.SITE_VERIFY; s.close() }
})
