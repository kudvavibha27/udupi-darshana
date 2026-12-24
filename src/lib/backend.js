export const PREVIEW = import.meta.env.MODE === 'preview'
const URL_ = import.meta.env.VITE_SUPABASE_URL, KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
// The optional booking desk and control room; they need a team to answer requests. Login does not use this (see account.js).
export const live = !!(URL_ && KEY) && !PREVIEW && import.meta.env.VITE_BOOKING_DESK === '1'
let client
export async function db() {
  if (!live) return null
  if (!client) { const { createClient } = await import('@supabase/supabase-js'); client = createClient(URL_, KEY) }
  return client
}
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('udupi.' + k)) ?? d } catch { return d } },
  set(k, v) { try { localStorage.setItem('udupi.' + k, JSON.stringify(v)) } catch { /* private mode */ } },
}
export async function loadLive() {
  const c = live && await db(); if (!c) return null
  const get = async (t, q = x => x) => { const { data, error } = await q(c.from(t).select('*')); if (error) throw error; return data }
  const [places, events, status, businesses, media] = await Promise.all([
    get('places', q => q.eq('published', true)), get('events', q => q.eq('published', true)), get('status_board'),
    get('businesses', q => q.eq('published', true).order('name')), get('media', q => q.eq('approved', true).order('sort'))])
  return { places, events, status, businesses, media }
}
export async function watchLive(onChange) {
  const c = live && await db(); if (!c) return () => {}
  const ch = c.channel('live').on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, onChange).on('postgres_changes', { event: '*', schema: 'public', table: 'status_board' }, onChange).subscribe()
  return () => c.removeChannel(ch)
}
const ref = () => 'UD-' + Array.from(crypto.getRandomValues(new Uint8Array(5)), b => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join('')
export async function sendRequest(r) {
  const code = ref(), row = { ...r, code }
  const c = live && await db()
  if (c) { const { error } = await c.from('enquiries').insert(row); if (error) throw new Error('The request did not go through. Check your connection and try again.') }
  store.set('requests', [{ ...row, sent: !!c, at: Date.now() }, ...store.get('requests', [])].slice(0, 30))
  return { code, sent: !!c }
}
export async function nominate(r) {
  const c = live && await db()
  if (c) { const { error } = await c.from('nominations').insert(r); if (error) throw new Error('The place was not sent. Try again.') }
  else store.set('nominations', [{ ...r, at: Date.now() }, ...store.get('nominations', [])])
  return !!c
}
