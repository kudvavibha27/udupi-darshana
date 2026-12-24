import { test, expect, vi } from 'vitest'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
test('the hosting server refreshes hourly, keeps the last list, and hides working notes', async () => {
  const keep = mkdtempSync(join(tmpdir(), 'ud-')), pub = mkdtempSync(join(tmpdir(), 'ud-')); process.env.DATA_DIR = keep; writeFileSync(join(pub, 'index.html'), 'home')
  const { site } = await import('../hosting/server.js'); let calls = 0, ok = true, t = Date.now(); const clock = vi.spyOn(Date, 'now').mockImplementation(() => t)
  const run = async () => { calls++; return { v: 1, at: new Date(t).toISOString(), events: [{ id: 'e' + calls }], notices: [], news: [], raw: { secret: 1 }, sources: [{ name: 'x', ok }] } }
  const s = site(pub, run).listen(0), u = `http://localhost:${s.address().port}/`, get = async () => (await fetch(u + 'live.json')).json()
  const a = await get(); expect(a.events[0].id).toBe('e1'); expect(a.raw).toBeUndefined(); expect(JSON.parse(readFileSync(join(keep, 'live.json'), 'utf8')).raw).toEqual({ secret: 1 })
  await get(); expect(calls).toBe(1); t += 61 * 6e4; expect((await get()).events[0].id).toBe('e2')
  ok = false; t += 61 * 6e4; expect((await get()).events[0].id).toBe('e2'); await get(); expect(calls).toBe(3); t += 11 * 6e4; await get(); expect(calls).toBe(4)
  expect((await fetch(u + 'live.json')).headers.get('access-control-allow-origin')).toBe('*'); expect((await fetch(u + 'nope')).status).toBe(404); clock.mockRestore(); s.close()
})
