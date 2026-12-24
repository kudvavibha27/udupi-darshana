import express from 'express'; import { accounts } from '../hosting/accounts.js'; import { memory } from './memory-store.js'
let down = false; const box = {}, app = express(); let clock = 0
app.get('/down', (q, s) => { down = true; s.end() }); app.get('/up', (q, s) => { down = false; s.end() }); app.get('/tick', (q, s) => { clock += 61000; s.end() }); app.get('/code', (q, s) => s.end(box[q.query.e] || ''))
app.use((q, s, n) => down ? q.socket.destroy() : n()); app.use('/api', accounts({ store: memory(), secret: 'x', now: () => Date.now() + clock, mail: async (e, c) => { box[e] = c } })); app.listen(8141)
