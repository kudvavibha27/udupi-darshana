// Puts the rows of our own database into the lists that every page already uses. No page has to know where an entry came from.
// Same name as a built-in entry: the row's filled boxes replace it. Same name and show = 0: the built-in entry disappears.
import { PLACES, NEARBY, ALL, byId, TALUKS } from '../data/places.js'
import { TRADITIONS, MIXED, FOOD } from '../data/culture.js'
import { DIRECTORY } from '../data/directory.js'
import { SHOPS, tidy } from './rows.js'
const base = { places: [...PLACES], near: [...NEARBY], trad: [...TRADITIONS], mixed: [...MIXED], food: [...FOOD], dir: [...DIRECTORY] }, pics = new Map()
const fill = (list, l) => list.splice(0, list.length, ...l), low = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const SCENE = { beach: 'beach', temple: 'temple', church: 'church', mosque: 'lamps', jain: 'basadi', heritage: 'ruin', nature: 'falls', view: 'lighthouse', museum: 'house', family: 'mangrove' }
const some = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== null && v !== undefined))
let events = [], hidden = new Set(), last = ''
export const withContent = l => { const mine = new Set(events.map(e => low(e.name))); return [...l.filter(e => !hidden.has(low(e.name)) && !mine.has(low(e.name))), ...events].sort((a, b) => a.from < b.from ? -1 : 1) }
export function applyContent(rows, photos = {}, region = 'udupi') {
  const l = (Array.isArray(rows) ? rows : []).map(r => tidy(r).row).filter(r => r && r.region === region), key = JSON.stringify(l); if (key === last) return false; last = key
  for (const [k, was] of pics) if (was) photos[k] = was; else delete photos[k]; pics.clear()
  const mix = (built, kinds, make, nameOf = x => x.name) => { const mine = l.filter(r => kinds(r.kind)), by = new Map(mine.map(r => [low(r.name), r])), used = new Set()
    const kept = built.flatMap(x => { const r = by.get(low(nameOf(x))); if (!r) return [x]; used.add(r); return r.show ? [make(r, x)] : [] })
    return [mine.filter(r => r.show && !used.has(r)).map(r => make(r)), kept] }
  const pic = (r, id) => { if (!r.photo || pics.has(id)) return; const p = { src: r.photo, small: r.photo, alt: r.name, by: r.photo_by, licence: '', source: '' }; pics.set(id, photos[id]); photos[id] = [p, ...(photos[id] || [])] }
  const place = (r, x) => { const id = x?.id || 'db-' + r.id, holy = ['temple', 'church', 'mosque', 'jain'].includes(r.type) ? r.type : ''; pic(r, id)
    const cat = r.type ? holy && holy !== 'temple' ? 'heritage' : r.type : '', o = some({ name: r.name, kn: r.name_kn, taluk: TALUKS.find(t => low(t) === low(r.taluk || r.area)) || (x ? '' : r.taluk || r.area || 'Udupi'), cat, scene: SCENE[r.type], short: r.about, story: r.story, tip: r.tip, lat: r.lat, lng: r.lng, worship: holy })
    return x ? { ...x, ...o } : { id, kn: '', cat: 'heritage', scene: 'ruin', mins: 60, short: '', tip: '', ...(r.lat === null ? { lat: 13.3409, lng: 74.7421, noplan: true } : {}), ...o, story: r.story || r.about } }
  const [np, kp] = mix(base.places, k => k === 'place', place), [, kn] = mix(base.near, k => k === 'place', place), nearNames = new Set(base.near.map(p => low(p.name)))
  fill(PLACES, [...np.filter(p => !nearNames.has(low(p.name))), ...kp]); fill(NEARBY, kn); fill(ALL, [...PLACES, ...NEARBY]); for (const k of Object.keys(byId)) delete byId[k]; for (const p of ALL) byId[p.id] = p
  const trad = (r, x) => { const id = x?.id || 'db-' + r.id; pic(r, id); const o = some({ name: r.name, kn: r.name_kn, group: r.type, when: r.when_text, short: r.about, story: r.story, visit: r.tip, where: r.area }); return x ? { ...x, ...o } : { id, kn: '', group: 'village', scene: 'lamps', when: 'Ask locally', short: '', visit: 'Ask before taking photos, and follow what the local people do.', where: 'Udupi district', ...o, story: r.story || r.about } }
  const [nt, kt] = mix(base.trad, k => k === 'tradition', trad); fill(TRADITIONS, [...nt, ...kt]); const tid = Object.fromEntries(kt.map(x => [x.id, x])); fill(MIXED, [...nt, ...base.mixed.map(x => tid[x.id]).filter(Boolean)])
  const food = (r, x) => { const id = 'db-' + r.id, own = !!r.photo; if (own) pic(r, id); const d = r.diet === 'veg' || r.diet === 'seafood' ? r.diet : r.diet ? 'non-veg' : x?.[3] || 'veg'; return [r.name, r.name_kn || x?.[1] || '', r.about || x?.[2] || '', d, r.type || x?.[4] || 'tiffin', own ? id : x?.[5] || '', r.story || x?.[6] || r.about, r.area || x?.[7] || 'Ask at restaurants in Udupi'] }
  const [nf, kf] = mix(base.food, k => k === 'food', food, x => x[0]); fill(FOOD, [...nf, ...kf])
  const shop = (r, x) => { pic(r, x?.id || 'db-' + r.id); const area = r.area || x?.area || r.taluk || 'Udupi', t = low(r.taluk) === 'kapu' ? 'Kaup' : r.taluk, o = some({ name: r.name, area: r.area, about: r.about, phone: r.phone, wa: r.whatsapp, web: r.website, price: r.price, taluk: t, lat: r.lat, lng: r.lng, diet: r.diet && (r.diet === 'veg' ? 'veg' : 'nonveg') }); return { ...(x || { id: 'db-' + r.id, about: '', phone: '', wa: '', web: '', rooms: 0, taluk: 'Udupi' }), ...o, area, group: SHOPS[r.kind], type: r.kind === 'restaurant' ? 'food' : r.kind, src: 'L' } }
  const [ns, ks] = mix(base.dir, k => !!SHOPS[k], shop); fill(DIRECTORY, [...ns, ...ks])
  hidden = new Set(l.filter(r => r.kind === 'event' && !r.show).map(r => low(r.name)))
  events = l.filter(r => r.kind === 'event' && r.show).map(r => { const id = 'db-' + r.id; pic(r, id); return { id, kind: r.type || 'festival', name: r.name, place: r.area || r.taluk || 'Udupi', from: r.date_from, ...(r.date_to ? { to: r.date_to } : {}), ...(r.about || r.story ? { note: [r.about, r.story].filter(Boolean).join(' ') } : {}), ...(r.when_text ? { time: r.when_text } : {}), ...(r.photo ? { pic: id } : {}), ...(r.website.startsWith('https:') ? { src: { name: 'Organiser', url: r.website } } : {}) } })
  return true
}
