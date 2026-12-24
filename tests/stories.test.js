import { test, expect } from 'vitest'
import { STORIES, learn } from '../src/data/stories.js'
import { ALL } from '../src/data/places.js'
import { TRADITIONS } from '../src/data/culture.js'
test('every place and tradition has a known-for line, facts and links', () => {
  const ids = [...ALL, ...TRADITIONS].map(x => x.id)
  for (const id of ids) { const s = STORIES[id]; expect(s, id).toBeTruthy(); expect(s.known.length, id).toBeGreaterThan(10); expect(s.facts.length, id).toBeGreaterThan(1); for (const [n, u] of learn(id, id)) { expect(n).toBeTruthy(); expect(u).toMatch(/^https:/) } }
  expect(Object.keys(STORIES).filter(k => !ids.includes(k))).toEqual([])
})

test('the mixed list shows every tradition once, and no filter is a religion or caste', async () => {
  const { MIXED, TRADITIONS, GROUPS } = await import('../src/data/culture.js')
  expect(new Set(MIXED.map(x => x.id)).size).toBe(TRADITIONS.length); const ids = GROUPS.map(g => g[0])
  for (const x of TRADITIONS) expect(ids, x.id).toContain(x.group)
  expect(GROUPS.map(g => g[1]).join(' ')).not.toMatch(/hindu|muslim|christian|jain|communit|caste/i)
})
