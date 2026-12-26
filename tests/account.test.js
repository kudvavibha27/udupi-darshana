import { test, expect, beforeAll, afterAll, describe } from 'vitest'
import { readFileSync } from 'node:fs'
import express from 'express'
import { accounts, fromSettings, letter } from '../hosting/accounts.js'
import { sqlServer } from '../hosting/sqlserver.js'
import { googleLogin } from '../hosting/google.js'
import { msg91 } from '../hosting/sms.js'
import { generateKeyPair, SignJWT } from 'jose'
import { createHash } from 'node:crypto'
import { memory } from './memory-store.js'
import { put, adopt, merge, unsent, tripsOf, placesOf } from '../src/lib/mine.js'
// The same checks run on memory everywhere, and on a real SQL Server on GitHub (.github/workflows/database.yml).
const REAL = process.env.TEST_DB_PASSWORD, kinds = [['memory', () => memory()], ...(REAL ? [['SQL Server', () => sqlServer({ server: 'localhost', database: 'udupi new', create: true, user: 'sa', password: REAL, local: true, tables: readFileSync('hosting/tables.sql', 'utf8') })]] : [])]
const trip = (n = 'x') => ({ name: n, start: '2027-01-02', plan: [{ date: '2027-01-02', stops: ['ಉಡುಪಿ ’'] }] }), run = Date.now().toString(36)
for (const [kind, make] of kinds) describe(kind, () => {
  let store, url, web, box = {}, clock = 0, fail = false
  const call = async (path, body, key) => { const r = await fetch(url + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(key ? { authorization: 'Bearer ' + key } : {}) }, body: JSON.stringify(body || {}) }); return { s: r.status, ...(await r.json()) } }
  const mail = n => `${n}.${run}@example.in`, join = async n => { const email = mail(n); clock += 61000; expect((await call('/code', { email })).s).toBe(200); const r = await call('/login', { email, code: box[email] }); expect(r.s).toBe(200); return r.key }
  const go = async (d, key) => { const s = unsent(d.l), r = await call('/sync', { changes: s.map(({ dirty: _, ...i }) => i) }, key); expect(r.s).toBe(200); d.l = merge(d.l, s, r.items) }
  beforeAll(async () => { store = make(); await store.ready(); const app = express(); app.set('trust proxy', true); app.use((q, s, n) => { q.headers['x-forwarded-for'] = '10.0.0.' + Math.floor(Math.random() * 250); n() }); app.use('/api', accounts({ store, secret: 's', smsDay: 8, sms: async (to, c) => { box[to] = c }, google: { id: 'g', check: async t => { if (!/^ok:/.test(t)) throw new Error('bad'); return { key: t.slice(3), show: t.slice(3) } } }, now: () => Date.now() + clock, log: () => {}, mail: async (to, c) => { if (fail) throw new Error('no'); box[to] = c } })); web = app.listen(0); url = `http://localhost:${web.address().port}/api` }, 120000)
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
  test('without a login each device has its own place, and logging in moves it over', async () => {
    const g1 = await call('/guest'), g2 = await call('/guest'); expect(g1.s).toBe(200); expect(g1.user.guest).toBe(true); expect(g1.user.email).toBeUndefined(); expect(g1.user.id).not.toBe(g2.user.id)
    await go({ l: put([], 'trip:one', trip('one')) }, g1.key); await go({ l: put([], 'trip:two', trip('two')) }, g2.key)
    expect((await call('/sync', {}, g1.key)).items.map(i => i.id)).toEqual(['trip:one']); expect((await call('/sync', {}, g2.key)).items.map(i => i.id)).toEqual(['trip:two'])
    const email = mail('fromguest'); clock += 61000; await call('/code', { email }); const r = await call('/login', { email, code: box[email] }, g1.key); expect(r.s).toBe(200)
    expect((await call('/sync', {}, g1.key)).s).toBe(401); await go({ l: put([], 'trip:one', trip('one')) }, r.key); expect((await call('/sync', {}, g2.key)).items.length).toBe(1)
    expect((await call('/code', { email: 'guest:abc@x.in' })).s).toBe(400)
  })
  test('a mobile number works like an email, and only Indian mobiles get an SMS', async () => {
    const n = '9' + String(Math.floor(Math.random() * 1e9)).padStart(9, '0'), phone = '+91' + n; clock += 864e5 * 2
    expect((await call('/code', { phone: '0' + n.slice(0, 5) + ' ' + n.slice(5) })).s).toBe(200); const r = await call('/login', { phone, code: box[phone] }); expect(r.s).toBe(200); expect(r.user.email).toBe(`+91 ${n.slice(0, 5)} ${n.slice(5)}`)
    await go({ l: put([], 'trip:m', trip('m')) }, r.key); expect((await call('/sync', {}, r.key)).items.length).toBe(1)
    for (const bad of ['12345', '+1 202 555 0100', '5876543210', 'x']) expect((await call('/code', { phone: bad })).code).toBe('phone')
    let last; for (let i = 0; i < 9; i++) last = await call('/code', { phone: '98' + String(10000000 + i) }); expect(last.code).toBe('sms')
    expect((await call('/delete', {}, r.key)).s).toBe(200)
  })
  test('signing up greets a new person by name, logging in later greets them again', async () => {
    const email = mail('newbie'), go2 = async body => { clock += 61000; await call('/code', { email }); return (await call('/login', { email, code: box[email], ...body })).user }
    expect(await go2({ name: '  Asha <b> ಶೆಟ್ಟಿ ' })).toMatchObject({ name: 'Asha b ಶೆಟ್ಟಿ', fresh: true }); expect(await go2({})).toMatchObject({ name: 'Asha b ಶೆಟ್ಟಿ', fresh: false }); expect((await go2({ name: 'Someone else' })).name).toBe('Asha b ಶೆಟ್ಟಿ')
  })
  test('Google login opens the same account as the email, and a false ticket opens nothing', async () => {
    const e = await join('goog'); await go({ l: put([], 'trip:g', trip('g')) }, e); const r = await call('/login', { google: 'ok:' + mail('goog') }); expect(r.s).toBe(200); expect((await call('/sync', {}, r.key)).items.length).toBe(1); expect((await call('/login', { google: 'no' })).code).toBe('google')
  })
  test('the pass for the phone app works once, only for the app that asked, and not for long', async () => {
    const verifier = 'v'.repeat(43), challenge = createHash('sha256').update(verifier).digest('base64url'), get = async () => (await call('/handoff', { google: 'ok:' + mail('app'), challenge })).pass
    let pass = await get(); expect((await call('/login', { pass, verifier: 'w'.repeat(43) })).s).toBe(403); expect((await call('/login', { pass, verifier })).s).toBe(403)
    pass = await get(); expect((await call('/login', { pass, verifier })).s).toBe(200); expect((await call('/login', { pass, verifier })).s).toBe(403)
    pass = await get(); clock += 6 * 60000; expect((await call('/login', { pass, verifier })).s).toBe(403); expect((await call('/handoff', { google: 'no', challenge })).s).toBe(403); expect((await call('/handoff', { google: 'ok:x', challenge: 'x' })).s).toBe(400)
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

test('only a ticket signed by Google, for this app and still fresh, is believed', async () => {
  const k = await generateKeyPair('RS256'), other = await generateKeyPair('RS256'), g = googleLogin('me', async () => k.publicKey)
  const make = (c = {}, { aud = 'me', iss = 'https://accounts.google.com', exp = '5m', key = k.privateKey } = {}) => new SignJWT({ email: 'A@Gmail.com', email_verified: true, ...c }).setProtectedHeader({ alg: 'RS256' }).setSubject('77').setAudience(aud).setIssuer(iss).setExpirationTime(exp).sign(key)
  expect(await g.check(await make())).toEqual({ key: 'a@gmail.com', show: 'a@gmail.com', name: expect.any(String) }); expect((await g.check(await make({ email: 'a@shop.in' }))).key).toBe('google:77'); expect((await g.check(await make({ email: 'a@shop.in', hd: 'shop.in' }))).key).toBe('a@shop.in'); expect((await g.check(await make({ email_verified: false }))).key).toBe('google:77')
  for (const o of [{ aud: 'else' }, { iss: 'https://evil.example' }, { exp: 1 }, { key: other.privateKey }]) await expect(g.check(await make({}, o))).rejects.toThrow()
  await expect(g.check('x')).rejects.toThrow()
})
test('the SMS request carries our code, and a refusal is noticed', async () => {
  let u; const ok = msg91({ key: 'k', template: 't', get: async (x, o) => { u = [x, o]; return new Response('{"type":"success"}') } }); await ok('+919876543210', '012345'); expect(u[0].searchParams.get('mobile')).toBe('919876543210'); expect(u[0].searchParams.get('otp')).toBe('012345'); expect(u[0].href).not.toContain('authkey'); expect(u[1].headers.authkey).toBe('k')
  await expect(msg91({ key: 'k', template: 't', get: async () => new Response('{"type":"error","message":"no"}') })('+919876543210', '1')).rejects.toThrow('no')
})
test('login starts with only the database and Google', async () => { const f = await fromSettings({ DB_SERVER: 'x', DB_NAME: 'x', DB_USER: 'x', DB_PASSWORD: 'x', GOOGLE_CLIENT_ID: 'g' }, ''); expect(f.google.id).toBe('g'); expect(f.mail).toBeFalsy(); expect(f.sms).toBe(null) })
test('Apple: only a real, fresh ticket for this app is believed, and deleting tells Apple', async () => {
  const { appleLogin } = await import('../hosting/apple.js'), { createHash } = await import('node:crypto'), { exportPKCS8 } = await import('jose')
  const k = await generateKeyPair('RS256'), other = await generateKeyPair('RS256'), ec = await generateKeyPair('ES256', { extractable: true }), sent = []
  const a = appleLogin({ team: 'T', keyId: 'K', key: await exportPKCS8(ec.privateKey) }, async () => k.publicKey, async (path, form) => { sent.push([path, form.token || form.code]); return { ok: true, json: async () => ({ refresh_token: 'R' }) } })
  const make = (c = {}, { aud = 'in.udupidarshana.app', iss = 'https://appleid.apple.com', key = k.privateKey, exp = '5m' } = {}) => new SignJWT({ nonce: createHash('sha256').update('n').digest('hex'), email: 'A@Gmail.com', email_verified: 'true', ...c }).setProtectedHeader({ alg: 'RS256' }).setSubject('9').setAudience(aud).setIssuer(iss).setExpirationTime(exp).sign(key)
  expect((await a.check(await make(), 'n')).key).toBe('a@gmail.com'); expect((await a.check(await make({ is_private_email: 'true', email: 'x@privaterelay.appleid.com' }), 'n')).key).toBe('apple:9'); expect((await a.check(await make({ email: 'x@firm.in' }), 'n')).key).toBe('apple:9')
  for (const [t, n] of [[await make(), 'wrong'], [await make({}, { aud: 'x' }), 'n'], [await make({}, { iss: 'x' }), 'n'], [await make({}, { key: other.privateKey }), 'n'], [await make({}, { exp: '-10m' }), 'n']]) await expect(a.check(t, n)).rejects.toThrow()
  expect(await a.forget('C')).toBe(true); expect(sent).toEqual([['/auth/token', 'C'], ['/auth/revoke', 'R']]); expect(await appleLogin().forget('C')).toBe(false)
})
