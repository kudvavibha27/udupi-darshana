import express from 'express'; import { accounts } from '../hosting/accounts.js'; import { memory } from './memory-store.js'
let down = false; const box = {}, app = express(); let clock = 0
app.get('/down', (q, s) => { down = true; s.end() }); app.get('/up', (q, s) => { down = false; s.end() }); app.get('/tick', (q, s) => { clock += 61000; s.end() }); app.get('/code', (q, s) => s.end(box[q.query.e] || ''))
const put = async (e, c) => { box[e] = c }
app.use((q, s, n) => down ? q.socket.destroy() : n()); app.use('/api', accounts({ store: memory(), secret: 'x', now: () => Date.now() + clock, mail: put, sms: put, google: { id: 'test-client', check: async t => { if (!t.startsWith('tok:')) throw new Error('bad'); return { key: t.slice(4), show: t.slice(4) } } } })); app.listen(8141)
