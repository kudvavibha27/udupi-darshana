// A person's own trips and saved places. They live on the device first, so everything works without a login or a network;
// with a login the same list is kept in the database. An item: { id, body, edited, gone, dirty }. dirty = not in the account yet.
export const isTrip = i => i.id.startsWith('trip:'), isPlace = i => i.id.startsWith('place:')
export const newId = () => 'trip:' + (globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2))
export function put(list, id, body, gone = false, now = Date.now()) {
  const old = list.find(i => i.id === id), item = { id, body: gone ? null : body, edited: Math.max(now, (old?.edited || 0) + 1), gone, dirty: true }
  return old ? list.map(i => i === old ? item : i) : [...list, item]
}
// What earlier versions of the app kept: one trip and a list of place ids.
export function adopt(trip, places, now = Date.now()) {
  let l = []; const id = newId()
  if (trip?.plan) l = put(l, id, { ...trip, id }, false, now)
  for (const p of places || []) l = put(l, 'place:' + p, null, false, now)
  return { list: l, cur: trip?.plan ? id : null }
}
// Joins the account's answer with this device. Anything changed here while the request was on its way stays, and is sent next time.
export function merge(local, sent, remote) {
  const was = new Map(sent.map(i => [i.id, i.edited])), mine = new Map(local.map(i => [i.id, i])), out = []
  for (const r of remote) { const l = mine.get(r.id); mine.delete(r.id); out.push(l && l.dirty && l.edited !== was.get(r.id) && l.edited > r.edited ? l : { id: r.id, body: r.body, edited: Number(r.edited), gone: r.gone, dirty: false }) }
  return [...out, ...[...mine.values()].filter(l => l.dirty)]
}
export const unsent = l => l.filter(i => i.dirty)
export const tripsOf = l => l.filter(i => isTrip(i) && !i.gone && Array.isArray(i.body?.plan) && i.body.plan.length).map(i => ({ ...i.body, id: i.id })).sort((a, b) => a.start < b.start ? -1 : 1)
export const placesOf = l => l.filter(i => isPlace(i) && !i.gone).map(i => i.id.slice(6))
