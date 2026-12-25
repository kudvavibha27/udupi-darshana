// The same promises as hosting/sqlserver.js, kept in memory. For tests only.
import { randomUUID } from 'node:crypto'
export function memory() {
  const codes = new Map(), users = new Map(), sessions = new Map(), items = new Map()
  return { ready: async () => {}, close: async () => {}, code: async e => codes.get(e) && { ...codes.get(e) }, saveCode: async (e, c) => { codes.set(e, { ...c, tries: 0 }) }, tryCode: async e => ++codes.get(e).tries,
    useCode: async (e, h) => { const c = codes.get(e); if (c?.hash !== h) return false; c.hash = '0'.repeat(64); return true }, user: async (e, name = '') => { const fresh = !users.has(e); if (fresh) users.set(e, { id: randomUUID(), email: e, name }); else if (name && !users.get(e).name) users.get(e).name = name; return { ...users.get(e), fresh } },
    addSession: async (h, u, x) => { sessions.set(h, { u, x }) }, session: async h => { const s = sessions.get(h); return s && s.x > Date.now() ? [...users.values()].find(u => u.id === s.u) : undefined }, dropSession: async h => { sessions.delete(h) },
    dropUser: async (id, e) => { users.delete(e); codes.delete(e); items.delete(id); for (const [h, s] of sessions) if (s.u === id) sessions.delete(h) },
    sync: async (u, l) => { const m = items.get(u) || new Map(); items.set(u, m); for (const i of l) if (!m.has(i.id) || i.edited > m.get(i.id).edited) m.set(i.id, i); return [...m.values()] }, count: async u => items.get(u)?.size || 0 }
}
