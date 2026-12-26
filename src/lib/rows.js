// One row of the content table, checked. Used by the server (to tell the owner what is wrong) and by the app (to stay safe whatever comes in).
export const SHOPS = { hotel: 'stay', resort: 'stay', homestay: 'stay', apartment: 'stay', restaurant: 'stay', taxi: 'drive', auto: 'drive', selfdrive: 'drive', bike: 'drive', kayak: 'play', boat: 'play', houseboat: 'play', surf: 'play', water: 'play', camp: 'play', walk: 'guide', driverguide: 'guide', office: 'guide' }
export const TYPES = { place: ['beach', 'temple', 'heritage', 'nature', 'view', 'museum', 'family', 'church', 'mosque', 'jain'], tradition: ['festival', 'daiva', 'stage', 'village', 'craft'], food: ['tiffin', 'leaf', 'sea', 'sweet'], event: ['festival', 'kambala', 'show'] }
const text = (v, n) => String(v ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n), day = v => /^20\d\d-\d\d-\d\d/.exec(v instanceof Date && !isNaN(v) ? v.toISOString() : String(v ?? ''))?.[0] || ''
const num = v => v === null || v === undefined || v === '' || !Number.isFinite(+v) ? null : +v, web = v => { try { const u = new URL(/^www\./i.test(v) ? 'https://' + v : v); return ['http:', 'https:'].includes(u.protocol) ? u.href : '' } catch { return '' } }
export function tidy(r) {
  const o = { id: num(r?.id), show: !(r?.show === false || r?.show === 0), region: text(r?.region, 40).toLowerCase() || 'udupi', kind: text(r?.kind, 20).toLowerCase(), type: text(r?.type, 30).toLowerCase(), name: text(r?.name, 120), name_kn: text(r?.name_kn, 120), about: text(r?.about, 400), story: text(r?.story, 4000), tip: text(r?.tip, 600), area: text(r?.area, 120), taluk: text(r?.taluk, 40), lat: num(r?.lat), lng: num(r?.lng), phone: String(r?.phone ?? '').replace(/\D/g, '').replace(/^(?:91|0)(?=[6-9]\d{9}$)/, '').slice(0, 13), whatsapp: String(r?.whatsapp ?? '').replace(/\D/g, '').replace(/^0?([6-9]\d{9})$/, '91$1').slice(0, 13), website: web(String(r?.website ?? '').trim()), photo: web(String(r?.photo ?? '').trim()), photo_by: text(r?.photo_by, 80), price: num(r?.price), diet: text(r?.diet, 12).toLowerCase(), date_from: day(r?.date_from), date_to: day(r?.date_to), when_text: text(r?.when_text, 80) }
  if (!o.photo.startsWith('https:')) o.photo = ''
  const bad = []
  if (o.id === null) bad.push('id is missing'); if (!o.name) bad.push('name is empty')
  if (!SHOPS[o.kind] && !TYPES[o.kind]) bad.push('kind "' + o.kind + '" is not known')
  if (o.show && o.kind === 'event' && !o.date_from) bad.push('an event needs date_from')
  if (o.date_to && o.date_to < o.date_from) bad.push('date_to is before date_from')
  if (bad.length) return { row: null, bad }
  const note = []
  if (o.show && TYPES[o.kind] && o.type && !TYPES[o.kind].includes(o.type)) { note.push('type "' + o.type + '" is not known; use ' + TYPES[o.kind].join(', ')); o.type = '' }
  if (o.show && o.kind === 'place' && !(o.lat > 6 && o.lat < 38 && o.lng > 68 && o.lng < 98)) { note.push('lat and lng are missing, so it is not used in trip plans'); o.lat = o.lng = null }
  if (r?.photo && !o.photo) note.push('photo must be a link that starts with https://')
  return { row: o, bad: [], note }
}
