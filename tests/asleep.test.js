import { expect, test } from 'vitest'
import { sqlServer } from '../hosting/sqlserver.js'
const err = (m, code, number) => Object.assign(new Error(m), { code, number })
const fake = plan => { const seen = { pools: 0, asks: 0 }; class ConnectionPool { constructor() { seen.pools++ } async connect() {} on() {} async close() {} request() { return { input() {}, batch: async () => {}, query: async () => { const e = plan[seen.asks++]; if (e) throw e; return { recordset: [{ id: 'A', email: 'a', name: null, fresh: 1 }] } } } } } return { driver: { ConnectionPool }, seen } }
const make = d => sqlServer({ server: 's', database: 'd', user: 'u', password: 'p', tables: '', driver: d, nap: 1 })
test('a database that fell asleep is asked again on a new connection', async () => { const { driver, seen } = fake([err('not currently available', 'ELOGIN', 40613), err('closed', 'ECONNCLOSED')]); expect((await make(driver).user('a')).fresh).toBe(true); expect(seen).toEqual({ pools: 3, asks: 3 }) })
test('a wrong password or a real mistake is not repeated', async () => { for (const e of [err("Login failed for user 'u'", 'ELOGIN', 18456), err('Invalid column', 'EREQUEST', 207)]) { const { driver, seen } = fake([e, null]); await expect(make(driver).user('a')).rejects.toThrow(); expect(seen.asks).toBe(1) } })
