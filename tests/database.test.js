import { test, expect, beforeAll } from 'vitest'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { readFileSync } from 'node:fs'
let db
const A = '00000000-0000-0000-0000-00000000000a', E = '00000000-0000-0000-0000-00000000000e', L = '00000000-0000-0000-0000-000000000001', N = '00000000-0000-0000-0000-000000000002'
const as = async (role, uid, sql) => { await db.exec(`reset role; select set_config('app.uid','${uid || ''}',false); set role ${role};`); try { return await db.query(sql) } finally { await db.exec('reset role') } }
const enq = (code, phone = '9876543210', extra = '') => `insert into enquiries(code,service,people,name,phone,consent${extra ? ',status,quote' : ''}) values ('${code}','taxi',2,'Asha','${phone}',true${extra})`
beforeAll(async () => {
  db = new PGlite({ extensions: { pgcrypto } })
  await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true),'')::uuid $$; grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;`)
  await db.exec(readFileSync('supabase/migrations/001_schema.sql', 'utf8'))
  await db.exec('grant usage on schema public to anon, authenticated; grant all on all tables in schema public to anon, authenticated;')
  await db.exec(readFileSync('supabase/seed.sql', 'utf8'))
  await db.exec(`insert into auth.users values ('${A}'),('${E}'),('${L}'),('${N}'); insert into staff(user_id,name,role) values ('${A}','Admin','admin'),('${E}','Ed','editor'),('${L}','Vol','live'); update places set published=false where id='gavali';`)
})
test('visitors see published content only and cannot change it', async () => {
  expect((await as('anon', '', `select * from places where id='gavali'`)).rows.length).toBe(0)
  expect((await as('anon', '', 'select * from places')).rows.length).toBeGreaterThan(50)
  expect((await as('anon', '', `update places set name='x' returning id`)).rows.length).toBe(0)
  await expect(as('anon', '', `insert into places(id,name,taluk,cat,short) values('x','x','x','x','x')`)).rejects.toThrow()
})
test('visitors can send a request but never read anyone’s details', async () => {
  await as('anon', '', enq('UD-AAAAA', '9876543210', `,'confirmed',1`))
  expect((await as('anon', '', 'select * from enquiries')).rows.length).toBe(0)
  expect((await as('authenticated', N, 'select * from enquiries')).rows.length).toBe(0)
  expect((await as('authenticated', L, 'select * from enquiries')).rows.length).toBe(0)
  const r = (await as('authenticated', E, 'select * from enquiries')).rows
  expect(r.length).toBe(1); expect(r[0].status).toBe('new'); expect(r[0].quote).toBe(null)
})
test('bad phone numbers, missing consent and floods are refused', async () => {
  await expect(as('anon', '', enq('UD-BBBBB', 'hello'))).rejects.toThrow()
  await expect(as('anon', '', enq('UD-BBBBB').replace(',true', ',false'))).rejects.toThrow()
  for (const c of 'CDEF') await as('anon', '', enq('UD-' + c.repeat(5)))
  await expect(as('anon', '', enq('UD-GGGGG'))).rejects.toThrow(/Too many/)
})
test('race-day volunteers change live details only', async () => {
  await as('authenticated', L, `update events set status='live', crowd='busy' where id='kb-miyar'`)
  const e = (await as('anon', '', `select status, status_at from events where id='kb-miyar'`)).rows[0]
  expect(e.status).toBe('live'); expect(e.status_at).toBeTruthy()
  await expect(as('authenticated', L, `update events set name='x' where id='kb-miyar'`)).rejects.toThrow(/live details only/)
})
test('nobody can make themselves staff', async () => {
  await expect(as('authenticated', N, `insert into staff(user_id,name,role) values('${N}','x','admin')`)).rejects.toThrow()
  await expect(as('authenticated', E, `insert into staff(user_id,name,role) values('${N}','x','admin')`)).rejects.toThrow()
  await expect(as('anon', '', 'select purge_old_enquiries()')).rejects.toThrow()
})
