import { test, expect } from 'vitest'
import { DIRECTORY, GROUPS_GO, SRC, TALUK_GO, fromLive } from '../src/data/directory.js'
test('every listing has a way to reach it, a known group and a source', () => {
  const types = Object.fromEntries(GROUPS_GO.map(g => [g.id, g.types.map(t => t[0])])), seen = new Set()
  for (const b of DIRECTORY) {
    expect(types[b.group], b.name).toContain(b.type); expect(SRC[b.src], b.name).toBeTruthy(); expect(TALUK_GO, b.name).toContain(b.taluk)
    if (b.phone) expect(b.phone, b.name).toMatch(/^([6-9]\d{9}|0\d{10})$/); if (b.wa) expect(b.wa, b.name).toMatch(/^91\d{10}$/); if (b.web) expect(b.web, b.name).toMatch(/^https?:\/\//)
    expect(seen.has(b.id), b.id).toBe(false); seen.add(b.id)
  }
  for (const g of GROUPS_GO) for (const [t] of g.types) expect(DIRECTORY.some(b => b.type === t && b.group === g.id), t).toBe(true)
})
test('live entries join a group and hide unknown kinds', () => { const l = fromLive([{ id: 1, kind: 'taxi', name: 'A', area: 'Karkala', whatsapp: '+91 98765 43210' }, { id: 2, kind: 'shop', name: 'B', area: 'Udupi' }]); expect(l.length).toBe(1); expect(l[0].wa).toBe('919876543210'); expect(l[0].taluk).toBe('Karkala') })
