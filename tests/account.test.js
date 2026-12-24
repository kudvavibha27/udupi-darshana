import { test, expect, beforeAll, afterAll, describe } from 'vitest'
import { readFileSync } from 'node:fs'
import express from 'express'
import { accounts, fromSettings, letter } from '../hosting/accounts.js'
import { sqlServer } from '../hosting/sqlserver.js'
import { memory } from './memory-store.js'
import { put, adopt, merge, unsent, tripsOf, placesOf } from '../src/lib/mine.js'
// The same checks run on memory everywhere, and on a real SQL Server on GitHub (.github/workflows/database.yml).
const REAL = process.env.TEST_DB_PASSWORD, kinds = [['memory', () => memory()], ...(REAL ? [['SQL Server', () => sqlServer({ server: 'localhost', database: 'master', user: 'sa', password: REAL, local: true, tables: readFileSync('hosting/tables.sql', 'utf8') })]] : [])]
const trip = (n = 'x') => ({ name: n, start: '2027-01-02', plan: [{ date: '2027-01-02', stops: ['ಉಡುಪಿ ’'] }] }), run = Date.now().toString(36)
for (const [kind, make] of kinds) describe(kind, () => {
  let store, url, web, box = {}, clock = 0, fail = false
  const call = async (path, body, key) => { const r = await fetch(url + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(key ? { authorization: 'Bearer ' + key } : {}) }, body: JSON.stringify(body || {}) }); return { s: r.status, ...(await r.json()) } }
  const mail = n => `${n}.${run}@example.in`, join = async n => { const email = mail(n); clock += 61000; expect((await call('/code', { email })).s).toBe(200); const r = await call('/login', { email, code: box[email] }); expect(r.s).toBe(200); return r.key }
  const go = async (d, key) => { const s = unsent(d.l), r = await call('/sync', { changes: s.map(({ dirty: _, ...i }) => i) }, key); expect(r.s).toBe(200); d.l = merge(d.l, s, r.items) }
  beforeAll(async () => { store = make(); await store.ready(); const app = express(); app.set('trust proxy', true); app.use((q, s, n) => { q.headers['x-forwarded-for'] = '10.0.0.' + Math.floor(Math.random() * 250); n() }); app.use('/api', accounts({ store, secret: 's', now: () => Date.now() + clock, log: () => {}, mail: async (to, c) => { if (fail) throw new Error('no'); box[to] = c } })); web = app.listen(0); url = `http://localhost:${web.address().port}/api` }, 120000)
  afterAll(async () => { web.close(); await store.close() })
  test('a trip made on the phone opens on the computer, and changes travel both ways', async () => {
    const a = await join('asha'), b = await join('asha'), phone = { l: [] }, pc = { l: [] }; expect(a).not.toBe(b)
    phone.l = put(put(phone.l, 'trip:1', trip('phone')), 'place:malpe-beach', null); await go(phone, a); await go(pc, b)
    expect(tripsOf(pc.l)[0]).toMatchObject(trip('phone')); expect(placesOf(pc.l)).toEqual(['malpe-beach']); expect(unsent(phone.l)).toEqual([])
    pc.l = put(pc.l, 'trip:1', trip('pc')); await go(pc, b); await go(phone, a); expect(tripsOf(phone.l)[0].name).toBe('pc')
    phone.l = put(phone.l, 'trip:1', null, true); await go(phone, a); await go(pc, b); expect(tripsOf(pc.l)).toEqual([])
  })
  test('the later edit wins, whichever device connects last', async () => {
    const a = await join('later'), t = Date.now() - 1e5, p = { l: put([], 'trip:2', trip('later'), false, t + 50) }, q = { l: put([], 'trip:2', trip('earlier'), false, t) }
    await go(p, a); await go(q, a); expect(tripsOf(q.l)[0].name).toBe('later')
  })
  test('a wrong code, an old code, a used code and guessing are refused', async () => {
    const email = mail('guess'); clock += 61000; await call('/code', { email }); const good = box[email], bad = good === '111111' ? '222222' : '111111'
    expect((await call('/login', { email, code: bad })).s).toBe(403); expect((await call('/login', { email, code: good })).s).toBe(200); expect((await call('/login', { email, code: good })).s).toBe(403)
    clock += 61000; await call('/code', { email }); for (let i = 0; i < 5; i++) await call('/login', { email, code: '000000' === box[email] ? '1' : '000000' }); expect((await call('/login', { email, code: box[email] })).s).toBe(403)
    clock += 61000; await call('/code', { email }); clock += 11 * 60000; expect((await call('/login', { email, code: box[email] })).s).toBe(403)
  })
  test('codes cannot be used to flood someone’s mailbox', async () => {
    const email = mail('flood'); clock += 36e5 * 2; expect((await call('/code', { email })).s).toBe(200); expect((await call('/code', { email })).s).toBe(429)
    for (let i = 0; i < 4; i++) { clock += 61000; expect((await call('/code', { email })).s).toBe(200) } clock += 61000; expect((await call('/code', { email })).s).toBe(429)
    expect((await call('/code', { email: 'not an address' })).code).toBe('email'); fail = true; expect((await call('/code', { email: mail('nomail') })).code).toBe('mail'); fail = false
  })
  test('nobody can read anything without a login, or see another person’s trips', async () => {
    const a = await join('one'), b = await join('two'), d = { l: put([], 'trip:9', trip('secret')) }; await go(d, a)
    expect((await call('/sync', {}, b)).items).toEqual([]); expect((await call('/sync', {})).s).toBe(401); expect((await call('/sync', {}, 'x'.repeat(43))).s).toBe(401)
    expect((await call('/sync', { changes: [{ id: "trip:x' OR 1=1", edited: 1 }] }, a)).s).toBe(400); expect((await call('/sync', { changes: [{ id: 'trip:b', body: 'x'.repeat(60001), edited: 1 }] }, a)).s).toBe(400)
    await call('/logout', {}, a); expect((await call('/sync', {}, a)).s).toBe(401)
  })
  test('deleting an account removes it and everything in it, and nobody else', async () => {
    const a = await join('gone'), a2 = await join('gone'), b = await join('stays'); await go({ l: put([], 'trip:g', trip()) }, a); await go({ l: put([], 'trip:s', trip()) }, b)
    expect((await call('/delete', {}, a)).s).toBe(200); expect((await call('/sync', {}, a2)).s).toBe(401); expect((await call('/sync', {}, b)).items.length).toBe(1); expect((await call('/sync', {}, await join('gone'))).items).toEqual([])
  })
})
test('an edit made while saving is not lost', () => {
  const l = put([], 'trip:4', trip('one'), false, 1000), sent = unsent(l), later = put(l, 'trip:4', trip('two'), false, 2000), got = merge(later, sent, [{ id: 'trip:4', body: trip('one'), edited: 1000, gone: false }])
  expect(got[0].body.name).toBe('two'); expect(unsent(got).length).toBe(1)
})
test('the trip and places from the older version move over', () => { const { list, cur } = adopt(trip('old'), ['kollur']); expect(tripsOf(list)[0]).toMatchObject({ id: cur, name: 'old' }); expect(placesOf(list)).toEqual(['kollur']) })
test('without settings the website runs and login is simply off', async () => { expect(await fromSettings({}, '')).toBe(null); expect(await fromSettings({ DB_SERVER: 'x' }, '')).toBe(null); expect(letter('012345').text).toContain('012345') })
