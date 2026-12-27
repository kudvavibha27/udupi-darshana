import { Component, createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Scene, Panorama, SPOTS, Buffalo } from './art.jsx'
import { PLACES, NEARBY, ALL, byId, CATS, TALUKS, WORSHIP } from './data/places.js'
import { TRADITIONS, GROUPS, MIXED, FOOD, TABLES } from './data/culture.js'
import { REACH, RIDES, SERVICES, HELP, NEAR_ME, PACK, STAY_COST, maps, directions, dayRoute, mapPlace, mapSearch, mapRoute } from './data/travel.js'
import { km, driveMins, makePlan, timeline, budget, asText, asIcs, googleDay, newSeed, iso, parse, addDays, seaClosed, sunset, eventsOn, suggest, picked, look, addEvent, BASES } from './lib/planner.js'
import { live, PREVIEW, store, loadLive, watchLive, sendRequest, nominate } from './lib/backend.js'
import { first, refresh, ago, rowsOf, freshRows } from './lib/live.js'
import { applyContent, withContent } from './lib/content.js'
import { REGION } from './config.js'
import { put, adopt, merge, unsent, tripsOf, placesOf, newId } from './lib/mine.js'
import { possible, loginOn, me, forgetKey, startGuest, sendCode, enterCode, enterGoogle, googleButton, googleOnAndroid, googleOnIphone, enterApple, finishGoogle, handOff, loginWays, sync as syncItems, logOut, removeAccount } from './lib/account.js'
import { spotOf, WIDE } from './data/spots.js'
import { tr, say, LANGS } from './i18n.js'
import { DIRECTORY, GROUPS_GO, TALUK_GO, fromLive, mobile, pretty } from './data/directory.js'
import EMBLEM from './data/emblem.json'
import { PLACE_GUIDE, STORY_GUIDE, bestTime } from './data/guide.js'
import { infoOf, MEALS } from './data/eventinfo.js'
import { FUEL, TOILETS, onTheWay } from './data/ontheway.js'
import NOTES2 from './data/photo-notes.json'
import { STORIES, learn } from './data/stories.js'
import OWN from './data/photos.json'
import { BORROW, NEARVIEW, NOTE as NOTES1 } from './data/captions.js'
import { eventSubject } from './data/eventpic.js'
const NOTE = { ...NOTES2, ...NOTES1 }
// Every photo keeps its credit; a borrowed or out-of-district photo also carries a plain caption.
const base = p => p.src.split('/').pop().replace('.webp', '')
const PHOTOS = Object.fromEntries(Object.entries(OWN).map(([k, l]) => [k, l.map(p => NOTE[base(p)] ? { ...p, alt: NOTE[base(p)], note: NOTE[base(p)] } : p)]))
for (const [id, [from, n, note]] of Object.entries(BORROW)) { const p = OWN[from]?.[n] || OWN[from]?.[0]; if (!PHOTOS[id] && p) PHOTOS[id] = [{ ...p, alt: note, note }] }
// Once any real photo exists the app becomes photographic: no illustrations anywhere.
const REAL = Object.keys(PHOTOS).length > 0
const nameOf = id => ALL.find(p => p.id === id) || TRADITIONS.find(x => x.id === id)
const SCENEPIC = { beach: 'padukere', krishna: 'krishna-matha', ruin: 'barkur', falls: 'kudlu', lighthouse: 'end-point', house: 'hasta-shilpa', mangrove: 'mannapalla', road: 'maravanthe', island: 'st-marys-island' }
const BYSCENE = id => PHOTOS[SCENEPIC[id]]?.[0]

const MAIL = import.meta.env.VITE_CONTACT_EMAIL || 'mahamayaenterprise23@gmail.com'
const Ctx = createContext(null), use = () => useContext(Ctx)
const rs = n => '₹' + Math.round(n).toLocaleString('en-IN')
const nice = (s, o = { day: 'numeric', month: 'long', year: 'numeric' }) => parse(s).toLocaleDateString('en-IN', o)
const ICON = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10', places: 'M12 21s7-6.4 7-12a7 7 0 10-14 0c0 5.600 7 12 7 12zM12 11.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5z', stories: 'M4 20h16M6 20V9m4 11V9m4 11V9m4 11V9M3 9l9-6 9 6z', plan: 'M5 5h14v16H5zM5 10h14M9 3v4M15 3v4', travel: 'M4 16V7l2-3h12l2 3v9zM4 11h16M7 16v3M17 16v3M7.500 13.500h.01M16.500 13.500h.01',
  menu: 'M4 6.500h16M4 12h16M4 17.500h16',
  mute: 'M4 9.500v5h3.500L13 19V5L7.500 9.500zM17 9.500l5 5M22 9.500l-5 5',
  sound: 'M4 9.500v5h3.500L13 19V5L7.500 9.500zM16.500 9a4 4 0 010 6M19 6.500a8 8 0 010 11', book: 'M12 6c-2-1.500-5-2-9-2v14c4 0 7 .5 9 2 2-1.500 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14', bulb: 'M9 18h6M10 21h4M8.500 15.500C7 14.300 6 12.500 6 10.500a6 6 0 0112 0c0 2-1 3.800-2.500 5z', play: 'M8 5l11 7-11 7z',
  heart: 'M12 20s-8-5-8-11a4.500 4.500 0 018-2.800A4.500 4.500 0 0120 9c0 6-8 11-8 11z', left: 'M15 4l-8 8 8 8', right: 'M9 4l8 8-8 8', up: 'M12 19V5M5 12l7-7 7 7', down: 'M12 5v14M5 12l7 7 7-7', x: 'M5 5l14 14M19 5L5 19',
}
Object.assign(ICON, {
  sun: 'M12 16.500a4.500 4.500 0 100-9 4.500 4.500 0 000 9zM12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300L19 19M5 19l1.700-1.700M17.300 6.700L19 5', cloud: 'M7 18.500a4.500 4.500 0 01-.5-9 6 6 0 0111.500 1.500 3.800 3.800 0 01-.5 7.500z', rain: 'M7 14.500a4 4 0 01-.5-8 6 6 0 0111.500 1 3.500 3.500 0 01-.5 7zM8 17.500l-1 3M12.500 17.500l-1 3M17 17.500l-1 3', storm: 'M7 13.500a4 4 0 01-.5-8 6 6 0 0111.500 1 3.500 3.500 0 01-.5 7M13 11l-3 5h4l-3 5', fog: 'M4 9h16M6 13h12M4 17h16M8 5h8',
  museum: 'M4 20h16V8l-8-4-8 4zM8 20v-8h8v8M8 16h8', atm: 'M3 6h18v12H3zM3 10h18M7 14.500h4', hospital: 'M4 4h16v16H4zM12 8v8M8 12h8',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c.6-4.500 3.600-7 8-7s7.400 2.500 8 7', fuel: 'M4 21V5a1 1 0 011-1h8a1 1 0 011 1v16M3 21h12M6.500 7.500h5v4h-5zM14 12h2a1.500 1.500 0 011.500 1.500V17a1.500 1.500 0 003 0V9l-3-3', charge: 'M13 2L5 13h6l-1 9 8-12h-6z', wc: 'M7.500 6a1.800 1.800 0 100-3.600 1.800 1.800 0 000 3.600zM16.500 6a1.800 1.800 0 100-3.600 1.800 1.800 0 000 3.600zM5 21v-6H4V9.500A1.500 1.500 0 015.500 8h4A1.500 1.500 0 0111 9.500V15h-1v6M14.500 21v-5H13l2-8h3l2 8h-1.500v5', star: 'M12 3l2.600 5.800 6.200.6-4.700 4.200 1.400 6.200L12 16.600 6.500 19.800l1.400-6.200L3.200 9.400l6.200-.6z', swap: 'M4 8h14l-4-4M20 16H6l4 4', check: 'M5 12.500l4.500 4.500L19 7.500', plus: 'M12 5v14M5 12h14', beach: 'M3 20h18M12 20V9M4 12a8 8 0 0116 0c-2.500-1.500-5-1.500-8 0-3-1.500-5.500-1.500-8 0z', temple: 'M12 2v3M8 9l4-4 4 4M6 13l2-4h8l2 4M5 21v-8h14v8M3 21h18M10 21v-4h4v4', pillar: 'M4 9l8-5 8 5zM6 9v9M10 9v9M14 9v9M18 9v9M4 21h16', falls: 'M5 3v11M10 3v14M15 3v12M19 3v9M3 20c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 15a3 3 0 100-6 3 3 0 000 6z', people: 'M9 11a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6M16 4.500a3.500 3.500 0 010 6.500M18 14.500c2 .8 3.200 2.800 3.500 5.500', edit: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', cal: 'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5', copy: 'M9 9h11v12H9zM5 15H4V3h11v2', bed: 'M3 19v-9M3 14h18v5M21 14a4 4 0 00-4-4H8v4', clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
  alert: 'M12 3L2 20h20zM12 10v5M12 17.500v.01',
  call: 'M5 4h4l2 5-2.500 1.500a11 11 0 005 5L15 13l5 2v4a1 1 0 01-1 1A16 16 0 014 5a1 1 0 011-1z', chat: 'M4 20l1.300-4.200A8 8 0 118.500 19zM9 10c0 3 2 5 5 5l1-1.500-2-1-1 .8c-.8-.4-1.500-1.100-1.800-1.800l.8-1-1-2z', train: 'M6 4h12v12H6zM6 11h12M9 20l1.500-4M15 20l-1.500-4M9 14h.01M15 14h.01', air: 'M3 14l18-9-6 15-3.500-6.500zM11.500 13.500L21 5', bus: 'M5 4h14v13H5zM5 11h14M8 17v2.500M16 17v2.500M8.500 14h.01M15.500 14h.01', road: 'M8 21L10.500 3M16 21L13.500 3M12 6v2M12 11v2M12 16v2', map: 'M9 4L3 6.500v13L9 17l6 3 6-2.500v-13L15 7zM9 4v13M15 7v13', go: 'M14 4h6v6M20 4l-9 9M18 14v5H5V6h5', find: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l4.500 4.500',
  hotel: 'M5 21V4h14v17M3 21h18M9 8h1M14 8h1M9 12h1M14 12h1M10 21v-5h4v5', resort: 'M3 20c2 0 2-1.500 4.500-1.500S10 20 12 20s2-1.500 4.500-1.500S19 20 21 20M12 17V8M4 11a8 8 0 0116 0zM12 3v0', homestay: 'M3 11l9-7 9 7M6 9.500V20h12V9.500M12 17s-3-1.800-3-3.700a1.600 1.600 0 013-.8 1.600 1.600 0 013 .8c0 1.900-3 3.700-3 3.700z', apartment: 'M4 21V8h8v13M12 21V3h8v18M2 21h20M7 12h2M7 16h2M15 7h2M15 11h2M15 15h2', food: 'M7 3v7a2 2 0 004 0V3M9 12v9M17 3c-2 1-3 3.500-3 6.500S15 14 17 14zM17 14v7',
  taxi: 'M4 17v-4l2.500-6h11L20 13v4zM4 13h16M9 7V4h6v3M7 17v2.500M17 17v2.500M7.500 15h.01M16.500 15h.01', auto: 'M3 17V9l4-4h8l3 5 3 2v5h-2.500M8.500 17h7M3 10h15M11 5v5M6 19.500a2 2 0 100-4 2 2 0 000 4zM17.500 19.500a2 2 0 100-4 2 2 0 000 4z', selfdrive: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 14a2 2 0 100-4 2 2 0 000 4zM3.500 10.500L10 11.500M20.500 10.500L14 11.500M12 14v7', bike: 'M6 20a3 3 0 100-6 3 3 0 000 6zM18 20a3 3 0 100-6 3 3 0 000 6zM9 17h6l1.500-9H14M4 11h6l3 5M16 11l2 3',
  yoga: 'M12 7a2 2 0 100-4 2 2 0 000 4zM12 8v6M12 9c-3 1-5 4-7 6M12 9c3 1 5 4 7 6M12 14c-4 0-8 2-8 4 0 1.500 3 2 8 0 5 2 8 1.500 8 0 0-2-4-4-8-4z', kayak: 'M2 15c5 4 15 4 20 0-5-2-15-2-20 0zM5 5l14 15M4 4l3 1-2 2zM12 13a2 2 0 100-4 2 2 0 000 4z', boat: 'M3 15h18l-3 5H6zM12 15V4l6 8H12M9 12l3-5', houseboat: 'M2 16h20l-2.500 4h-15zM5 16v-5a7 5 0 0114 0v5M9 16v-3h6v3', surf: 'M5 20C5 11 11 4 19 4c0 8-6 15-14 16zM8 17L17 7', water: 'M4 13a8 8 0 0116 0c-2-1.500-4-1.500-5.300 0-1.700-1.500-3.700-1.500-5.400 0C8 11.500 6 11.500 4 13zM9.300 13l2.700 7 2.700-7', camp: 'M3 20L12 4l9 16zM12 12l-4 8M12 12l4 8', walk: 'M13 5.500a1.500 1.500 0 100-3 1.500 1.500 0 000 3zM11 21l1.500-6-3-3 1-5 3.500 1 2 3h3M9.500 12L7 21M10.500 7L7 9v3.500', driverguide: 'M12 11a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0M9 5h6', office: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v6M12 7.500v.01',
})
const Ic = ({ n }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICON[n]} /></svg>
const Logo = () => <img className="lgo" src="./logo.webp" width="240" height="216" alt="" />
const BRAND = { en: ['Udupi', 'Darshana'], kn: ['ಉಡುಪಿ', 'ದರ್ಶನ'], hi: ['उडुपी', 'दर्शन'] }
const Word = ({ lang }) => <span className={'word w-' + lang}>{BRAND[lang].map(w => <b key={w}>{w}</b>)}</span>

// Pauses artwork that is off screen, which keeps phones cool.
function Art({ id, subject, title, still }) {
  const { media } = use(), box = useRef(), [off, setOff] = useState(true)
  const m = media.find(x => x.subject === subject), ph = PHOTOS[subject]?.[0] || (!subject && BYSCENE(id)), nm = nameOf(subject)
  useEffect(() => { const o = new IntersectionObserver(e => setOff(!e.at(-1).isIntersecting)); o.observe(box.current); return () => o.disconnect() }, [])
  return <div ref={box} className={off ? 'off' : ''} style={{ height: '100%' }}>
    {m?.kind === 'photo' ? <img className="shot" src={m.url} alt={m.alt} loading="lazy" /> : m?.kind === 'video' ? <video className="shot" src={m.url} muted loop playsInline autoPlay={!off} aria-label={m.alt} /> : ph ? <Pic p={ph} alt={title || ph.alt} /> : REAL ? <div className={'plate p' + ((subject || id).length % 4)} role={title ? 'img' : undefined} aria-label={title}><span lang="kn" aria-hidden="true">{nm?.kn || ''}</span></div> : <Scene id={id} title={title} still={still} />}
  </div>
}
const Head = ({ title, sub, children }) => <div className="sechead"><div><h2>{title}</h2>{sub ? <p>{sub}</p> : null}</div>{children}</div>

const soft = n => n.replace('Mahamastakabhisheka', 'Mahamasta\u00ADkabhisheka')
const nowSky = () => { const h = new Date().getHours(); return h < 5 || h >= 19 ? 'night' : h < 8 ? 'dawn' : h < 16 ? 'day' : 'sunset' }
function Hero() {
  const { t } = use(), [sky, setSky] = useState(nowSky), pan = useRef()
  const go = d => pan.current.scrollBy({ left: d * pan.current.clientWidth * .6, behavior: 'smooth' })
  useEffect(() => { const e = pan.current; e.scrollLeft = Math.max(0, e.scrollWidth * .5 - e.clientWidth * .58) }, [])
  return <section className={'hero ' + sky}><div className="pan" ref={pan} tabIndex={0} aria-label="Picture of the Udupi coast. Scroll sideways."><div className="strip"><Panorama time={sky} />
    {SPOTS.map(([x, y, n, h]) => <a key={n} className="spot" href={'#' + h} style={{ left: x / 28 + '%', top: (y + 130) / 8.3 + '%', textDecoration: 'none' }}>{n}</a>)}</div></div>
    <div className="say wrap"><h1>{t('hero')}</h1><p>{t('heroSub')}</p></div>
    <div className="sky" role="group" aria-label="Time of day in the picture">{['dawn', 'day', 'sunset', 'night'].map(s => <button key={s} aria-pressed={s === sky} onClick={() => setSky(s)}>{s[0].toUpperCase() + s.slice(1)}</button>)}</div>
    <div className="ctl"><button className="round" aria-label="Towards the sea" onClick={() => go(-1)}><Ic n="left" /></button><button className="round" aria-label="Towards the Ghats" onClick={() => go(1)}><Ic n="right" /></button></div></section>
}

applyContent(rowsOf(first()), PHOTOS, REGION)
const makeIndex = () => [...ALL.map(p => ({ h: 'place-' + p.id, n: p.name, s: p.taluk, k: [p.name, p.kn, p.short, p.taluk, p.cat, p.story, STORIES[p.id]?.known, STORIES[p.id]?.tale].join(' ') })), ...TRADITIONS.map(x => ({ h: 'story-' + x.id, n: x.name, s: x.when, k: [x.name, x.kn, x.short, x.story, STORIES[x.id]?.tale].join(' ') })),
  ...FOOD.map(f => ({ h: 'food', n: f[0], s: 'Food', k: f.join(' ') + ' food eat' })), { h: 'events', n: 'Live events', s: 'Kambala, festivals and feasts', k: 'live events kambala festival calendar dates' }, ...GROUPS_GO.map(g => ({ h: 'travel-' + g.id, n: g.name, s: 'Travel', k: g.name + ' ' + g.lead + ' book rent hire hotel stay ' + g.types.join(' ') })), ...DIRECTORY.map(b => ({ h: 'travel-' + b.group, n: b.name, s: b.area, k: b.name + ' ' + b.area + ' ' + b.type })), ...NEAR_ME.map(n => ({ h: 'help', n, s: 'Find near me', k: n }))]
let INDEX = makeIndex()
const findAll = q => { const w = q.trim().toLowerCase().split(/\s+/).filter(Boolean); if (!w.length) return []
  return INDEX.map(i => [i, w.every(x => i.k.toLowerCase().includes(x)) ? (i.n.toLowerCase().includes(w[0]) ? 2 : 1) : 0]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => x[0]) }
const hitPic = h => { const id = h.replace(/^(place|story)-/, ''); return PHOTOS[id]?.[0] }
function Hits({ q, pick }) {
  const hits = useMemo(() => findAll(q), [q])
  if (!q.trim()) return <div className="tryit"><span>Popular</span>{[['Beaches', 'places-beach'], ['Temples', 'places-temple'], ['Kambala', 'kambala'], ['Falls and forest', 'places-nature'], ['Temple meal', 'meal'], ['Homestays', 'travel-stay']].map(([n, h]) => <a key={h} href={'#' + h} onClick={pick}>{n}</a>)}</div>
  return <div className="hits" aria-live="polite">{hits.length ? hits.map((x, n) => { const p = hitPic(x.h); return <a key={n} href={'#' + x.h} onClick={pick}><span className="hp">{p ? <img src={src(p)} alt="" /> : <Ic n="find" />}</span><span><b>{x.n}</b><small>{x.s}</small></span></a> }) : <p>Nothing matches “{q}”. Try a village, a deity or a dish.</p>}</div>
}
// The same search from every page.
// Hand-picked for the time of year.
const SEASONS = [
  { id: 'winter', name: 'Winter', when: 'November to February', text: 'Clear skies, calm seas and festival nights.', pick: ['st-marys-island', 'varanga', 'kaup-lighthouse', 'gommateshwara', 'saligrama-kayak'] },
  { id: 'summer', name: 'Summer', when: 'March to May', text: 'Early swims, cool hills and long evenings by the water.', pick: ['malpe-beach', 'agumbe', 'maravanthe', 'hasta-shilpa', 'padubidri'] },
  { id: 'rain', name: 'Monsoon', when: 'June to September', text: 'Green fields, full rivers and mist on the Ghats.', pick: ['agumbe', 'kamalashile', 'kollur', 'mannapalla', 'end-point'] },
  { id: 'after', name: 'After the rains', when: 'October', text: 'Waterfalls at their best and every hill in green.', pick: ['kudlu', 'jog', 'belkal', 'kodachadri', 'maravanthe'] },
]
const Bg = ({ id }) => { const [k, n] = (HEADPIC[id] || '').split(':'), p = PHOTOS[k]?.[n || 0]; return p ? <img className="phbg" src={p.src} alt="" /> : null }

// Races run through the night, so one marked live stays listed the next morning.
const upcoming = (list, k) => { const d = iso(new Date()); return list.filter(e => (!k || e.kind === k) && (e.to || e.from) >= (e.status === 'live' ? addDays(d, -1) : d)).sort((a, b) => a.from < b.from ? -1 : 1) }
const daysTo = s => Math.round((parse(s) - parse(iso(new Date()))) / 864e5)
const inDays = s => { const n = daysTo(s); return n <= 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days` }

// The photo always comes from the event's own subject (src/data/eventpic.js). Repeated events take turns through the photos of that one subject.
const evPics = e => { const id = eventSubject(e); return [...(PHOTOS[id] || []), ...(id === 'kambala' ? [2, 11].map(n => PHOTOS.hero?.[n]).filter(Boolean) : [])] }
const EVPIC = e => { const l = evPics(e), id = eventSubject(e), n = parse(e.from).getDate() + parse(e.from).getMonth(); return l.length ? l[id === 'kambala' || id === 'rathotsava' ? n % l.length : 0] : null }
const isNow = e => (e.status === 'live' && e.from >= addDays(iso(new Date()), -1)) || (e.from <= iso(new Date()) && (e.to || e.from) >= iso(new Date()) && !['finished', 'postponed', 'cancelled'].includes(e.status))
const evHref = e => '#event-' + e.id, off = e => ({ postponed: 'Postponed', cancelled: 'Cancelled' })[e.status]
const evKind = e => e.kind === 'kambala' ? 'Kambala' : /championship|athletic|marathon|triathlon|tournament|\brun\b/i.test(e.name) ? 'Sport' : !e.tradition && /food|new year|expo|exhibition|\bfair\b|\bmela\b|concert|\bshow\b|carnival|conference|summit|yakshagana|drama|utsav\b|beach fest/i.test(e.name) ? 'Event' : 'Festival'
const Out = ({ n }) => <li><a href={n.url} target="_blank" rel="noreferrer" lang={n.kn ? 'kn' : undefined}>{n.title}</a><span className="soft">{n.source}, {ago(n.at)}</span></li>
const Notices = () => { const { now: feed } = use(), d = iso(new Date()), l = feed.notices.filter(n => n.until >= d); return l.length ? <section className="heads" aria-label="Good to know before you go"><div className="wrap"><div className="headbox"><h2><Ic n="alert" />Before you go</h2><ul>{l.map(n => <Out key={n.url} n={n} />)}</ul></div></div></section> : null }
const Checked = () => { const { now: feed } = use(), old = Date.now() - Date.parse(feed.at) > 6 * 36e5; return <p className="small soft checked">{PREVIEW ? `This preview shows the list as read on ${nice(feed.at.slice(0, 10))}. The live website and apps refresh it every hour.` : old ? `This list was last refreshed ${ago(feed.at)}. Connect to the internet for newer details.` : `Checked ${ago(feed.at)}. New events are added by themselves from Udupi Tourism and local newspapers.`}</p> }
function Event({ id }) {
  const { events, t } = use(), e = events.find(x => x.id === id); if (!e) return <div className="wrap sec"><h1>This event has finished</h1><p style={{ margin: '12px 0 20px' }}>It is no longer on the list, or its date has changed.</p><a className="btn" href="#events">See what is on</a></div>
  return <EventPage e={e} events={events} t={t} />
}
function EventPage({ e, events, t }) {
  const plan = usePlanEvent(), at = spotOf(e), p = EVPIC(e), on = isNow(e), word = off(e), i = infoOf(e), x = TRADITIONS.find(a => a.id === (e.tradition || i.tradition)), wide = WIDE.test(e.place), sid = eventSubject(e)
  const full = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, days = e.to ? Math.round((parse(e.to) - parse(e.from)) / 864e5) + 1 : 1, there = at ? driveMins(BASES.Udupi, { lat: at[0], lng: at[1] }) : 0, dist = at ? Math.round(km(BASES.Udupi, { lat: at[0], lng: at[1] })) : 0
  const what = e.note ? [e.note, ...(x ? [x.story] : [])] : x ? [x.story, STORY_GUIDE[x.id]?.[0]] : [i.what], does = x ? STORY_GUIDE[x.id]?.[1] || [] : i.happens
  return <Page back="#events" id={sid} name={e.name} lead={word ? `${word}. Check with the organiser before you travel.` : on ? 'On now' : `${inDays(e.from)}, ${e.place}`} first={p}
    about={[word ? `${e.name} was planned for ${nice(e.from)}. It is now reported as ${word.toLowerCase()}.` : null, ...what]} listTitle="What happens" list={does}
    visitTitle="When and where" visit={[['cal', days > 1 ? 'Dates' : 'Date', `${nice(e.from, full)}${e.to ? ` to ${nice(e.to, full)}, ${days} days` : ''}${e.confirm ? '. The final date is still to be confirmed' : ''}`], ['clock', 'Time', e.time || i.time], ['places', 'Venue', wide ? `${e.place}. There is no single venue; ask your host for the one nearest to you.` : e.place], ['road', 'Getting there', at && dist > 1 ? `About ${dist} km from Udupi town, roughly ${there} minutes by road.` : at ? 'In Udupi town. Walk or take an auto.' : 'Open the map for the road from where you are staying.'], ['star', 'Keep aside', i.stay], ['alert', 'Tip', x?.visit || i.tip]]}
    weather={at ? { lat: at[0], lng: at[1] } : null} wname={e.place.split(',')[0]}
    acts={<>{word ? null : <button type="button" className="btn" onClick={() => plan(e)}><Ic n="plus" />Add to my plan</button>}<a className="btn line" href={wide ? maps(e.name + ' Udupi') : directions(asStop(e))} target="_blank" rel="noreferrer"><Ic n="go" />{t('directions')}</a>{e.src ? <a className="btn line" href={e.src.url} target="_blank" rel="noreferrer"><Ic n="office" />More about this event</a> : null}</>}
    map={wide ? mapSearch('Udupi district, Karnataka', MAPKEY, 9) : mapSearch(asStop(e).q, MAPKEY)} open={maps(e.place)} more={<>{x ? <a className="link" href={'#story-' + x.id}>Read about {soft(x.name)}</a> : null}{e.kind === 'kambala' ? <a className="link" href="#kambala">All race dates and safety</a> : null}<p className="small soft">Dates and hours can change. Please confirm locally before you travel.</p></>}
    after={<><div className="wrap"><Head title="Also coming up"><a className="link" href="#events">See all dates</a></Head></div><Rail label="Also coming up">{upcoming(events).filter(y => y.id !== e.id).slice(0, 8).map(y => <EventTile key={y.id} e={y} />)}</Rail></>} />
}
function BigEvent() {
  const { events } = use(), e = upcoming(events).find(x => x.big); if (!e) return null
  return <BigEv e={e} />
}
function BigEv({ e }) {
  const n = daysTo(e.from), plan = usePlanEvent()
  return <section className="big"><div className="pic"><Art id="statue" subject="mahamastaka" title="Bahubali of Karkala being anointed" /></div><div className="txt"><span className="count">{n > 0 ? `${n} days` : 'On now'}</span><h2>Bahubali of Karkala, once in twelve years</h2><p>From {nice(e.from, { day: 'numeric', month: 'long' })} to {nice(e.to)}, priests will pour water, milk, sandal and saffron over the 42-foot statue.</p>
    <div className="acts"><a className="btn" href="#story-mahamastaka">See what happens</a><button type="button" className="btn line" onClick={() => plan(e)}>Add to my plan</button><a className="btn line" href={directions(asStop(e))} target="_blank" rel="noreferrer">{'Directions'}</a></div></div></section>
}

// Drawn district map. With a Google Maps key the app shows a real Google map instead.
// Google's real map. The preview and offline phones cannot load it, so they get a button instead.
const MAPKEY = import.meta.env.VITE_GOOGLE_MAPS_KEY || ''
function GoogleMap({ src: u, open, title, tall }) {
  const [on, setOn] = useState(navigator.onLine)
  useEffect(() => { const f = () => setOn(navigator.onLine); addEventListener('online', f); addEventListener('offline', f); return () => { removeEventListener('online', f); removeEventListener('offline', f) } }, [])
  return <div className={'gmap' + (tall ? ' tall' : '')}>{PREVIEW || !on ? <div className="nomap"><Ic n="map" /><p>{on ? 'The map shows on the live website and in the app.' : 'You are offline. The map comes back with the internet.'}</p><a className="btn line" href={open} target="_blank" rel="noreferrer">Open Google Maps</a></div> : <iframe key={u} src={u} title={title} loading="lazy" allowFullScreen referrerPolicy="no-referrer-when-downgrade" />}</div>
}
const Thumb = ({ p }) => { const h = PHOTOS[p.pic || p.id]?.[0]; return <span className="thumb">{h ? <img src={src(h)} alt="" loading="lazy" /> : <span className="nopic"><Ic n={CATIC[p.worship ? 'temple' : p.cat] || 'places'} /></span>}</span> }
// Weather at one spot: from the hourly list when it is fresh, otherwise straight from Open-Meteo.
const SKY = c => c === 0 ? ['Clear', 'sun'] : c <= 2 ? ['Mostly clear', 'sun'] : c === 3 ? ['Cloudy', 'cloud'] : c <= 48 ? ['Fog', 'fog'] : c <= 57 ? ['Drizzle', 'rain'] : c <= 65 ? ['Rain', 'rain'] : c <= 82 ? ['Showers', 'rain'] : ['Thunderstorm', 'storm']
const wxMem = {}
function useWx(p) {
  const { now: feed } = use(), key = p ? `${(+p.lat).toFixed(2)},${(+p.lng).toFixed(2)}` : '', ready = p && feed.wx && Date.now() - Date.parse(feed.wx.at) < 3 * 36e5 ? feed.wx.p?.[p.id] : null, [got, set] = useState(null)
  useEffect(() => { set(null); if (!key || ready || PREVIEW) return; let on = true; const hit = wxMem[key]; if (hit && Date.now() - hit.at < 36e5) { set(hit.w); return }
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lng}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=7`, { signal: AbortSignal.timeout(12000) }).then(r => r.ok ? r.json() : null).then(j => { if (!j?.current || !j.daily) return; const w = { t: Math.round(j.current.temperature_2m), c: j.current.weather_code, d: j.daily.time.map((x, i) => [x, Math.round(j.daily.temperature_2m_max[i]), Math.round(j.daily.temperature_2m_min[i]), j.daily.precipitation_probability_max[i], j.daily.weather_code[i]]) }; wxMem[key] = { at: Date.now(), w }; if (on) set(w) }).catch(() => {}); return () => { on = false } }, [key, !!ready])
  return ready || got
}
function Weather({ p, name }) {
  const w = useWx(p); if (!w) return null
  const [word, ic] = SKY(w.c), today = iso(new Date()), days = w.d.filter(d => d[0] >= today).slice(0, 5)
  return <section className="wx" aria-label={`Weather at ${name}`}><div className="wxnow"><Ic n={ic} /><b>{w.t}°C</b><span><strong>{word} now</strong><span className="soft small">at {name}</span></span></div><ul>{days.map((d, i) => <li key={d[0]}><b>{i === 0 && d[0] === today ? 'Today' : nice(d[0], { weekday: 'short' })}</b><Ic n={SKY(d[4])[1]} /><span>{d[1]}° <i>{d[2]}°</i></span><small>{d[3] ?? 0}% rain</small></li>)}</ul></section>
}
const DayWx = ({ p, date }) => { const w = useWx(p), d = w?.d.find(x => x[0] === date); return d ? <span className="daywx"><Ic n={SKY(d[4])[1]} />{SKY(d[4])[0]}, {d[1]}°C, {d[3] ?? 0}% chance of rain</span> : null }
const Temp = ({ id }) => { const { now: feed } = use(), w = feed.wx && Date.now() - Date.parse(feed.wx.at) < 6 * 36e5 ? feed.wx.p?.[id] : null; return w ? <span className="tag temp"><Ic n={SKY(w.c)[1]} />{w.t}°C</span> : null }
// An event as a stop in a trip.
const asStop = e => { const at = spotOf(e); return { id: 'event-' + e.id, ev: e.id, name: soft(e.name), short: e.place, q: WIDE.test(e.place) ? 'Udupi, Karnataka' : e.place.replace(/^80 /, '') + ', Karnataka', lat: at?.[0] ?? 13.3412, lng: at?.[1] ?? 74.752, guess: !at, mins: e.kind === 'kambala' ? 180 : 150, late: e.kind === 'kambala', pic: eventSubject(e) || 'none', href: evHref(e), cat: 'event' } }
let openDay = 0, wish = null
function usePlanEvent() {
  const { trip, setTrip, toast } = use()
  return e => { const today = iso(new Date()), from = e.from < today ? today : e.from, to = e.to || e.from, s = asStop(e), i = trip ? trip.plan.findIndex(d => d.date >= from && d.date <= to) : -1; wish = null; openDay = 0
    if (i > -1) { const had = trip.plan.findIndex(d => d.stops.includes(s.id)); openDay = had > -1 ? had : i; if (had > -1) toast(`Already on day ${had + 1} of your trip`); else { const x = addEvent(trip, s, i); setTrip(x.trip); toast(x.out.length ? `Added to day ${i + 1}. ${x.out.map(p => p.name).join(', ')} left out to make room.` : `Added to day ${i + 1} of your trip`) } } else wish = { s, date: from, to }
    location.hash = 'plan' }
}
const CATIC = { beach: 'beach', temple: 'temple', heritage: 'pillar', nature: 'falls', view: 'eye', museum: 'pillar', family: 'people', near: 'places' }
function MapExplorer({ list }) {
  const { saved, toggle, t } = use(), all = list.filter(p => !p.noplan), [id, set] = useState(null), p = all.find(x => x.id === id) || all[0], top = useRef()
  const pick = x => { set(x.id); if (innerWidth < 900) top.current?.scrollIntoView({ block: 'start' }) }
  if (!p) return <div className="note"><b>No place to show here.</b>These sites are visited only with permission from the tourism office.</div>
  return <div className="explore"><div className="exmap" ref={top}><GoogleMap tall src={mapPlace(p, MAPKEY)} open={maps(p.name + ', ' + p.taluk)} title={`Google map of ${p.name}`} /><div className="excard"><Thumb p={p} /><div><h3>{p.name}</h3><p className="soft small">{p.short}</p><Temp id={p.id} /></div><div className="exact"><a className="btn" href={directions(p)} target="_blank" rel="noreferrer"><Ic n="go" />Directions</a><a className="btn line" href={'#place-' + p.id}>Read more</a><button className="btn line" aria-pressed={saved.includes(p.id)} onClick={() => toggle(p.id)}>{saved.includes(p.id) ? t('savedOne') : t('save')}</button></div></div></div>
    <ul className="exlist" aria-label="Places on the map">{all.map(x => <li key={x.id}><button aria-pressed={x.id === p.id} onClick={() => pick(x)}><Thumb p={x} /><span><b>{x.name}</b><span className="soft small">{x.taluk}</span></span></button></li>)}</ul></div>
}

function Nominate() {
  const [open, setOpen] = useState(false), [msg, setMsg] = useState('')
  const go = async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); try { const sent = await nominate(f); setMsg(sent ? 'Thank you. The team will visit before it is published.' : 'Saved on this device. It will reach the team once the live system is connected.'); setOpen(false) } catch (x) { setMsg(x.message) } }
  return <div className="note" style={{ marginTop: 44 }}><h3>Is your village’s story missing?</h3><p>Tell us about a shrine, stone, tree, tank or custom that visitors should know.</p>{msg ? <p role="status"><b>{msg}</b></p> : null}{open ? <form onSubmit={go} style={{ display: 'grid', gap: 12, marginTop: 14, maxWidth: 560 }}><label className="field">Place or custom<input id="n-place" name="place" required minLength={2} maxLength={120} /></label><label className="field">Village<input id="n-village" name="village" required minLength={2} maxLength={120} /></label><label className="field">What should people know?<textarea id="n-story" name="story" rows={3} maxLength={2000} /></label><div><button className="btn">Send the place</button></div></form> : <button className="link" onClick={() => setOpen(true)}>Suggest a place</button>}</div>
}

const StoryCard = ({ id }) => { const x = nameOf(id); return TRADITIONS.some(a => a.id === id) ? <Film x={x} /> : <PlaceCard p={x} /> }
function Meal() {
  const { t } = use(), eat = DIRECTORY.filter(b => b.type === 'food' && b.diet === 'veg')
  return <Page back="#food-leaf" id={null} name="The temple meal" kn="ಊಟ" lead="A free lunch on a banana leaf, eaten together on the floor." first={shot('food-temple')}
    about={['Most large temples of this coast feed everyone who comes. It is called anna dana, the gift of food, or simply prasada. There is no menu and usually no bill; people leave what they wish in the donation box.', 'The food is vegetarian and cooked without onion or garlic. It comes in a fixed order on a leaf or plate: a little salt and pickle, salads and vegetables, rice with saaru and sambar, a sweet called payasa, and buttermilk rice to finish.']}
    listTitle="How it works" list={['Visit the shrine first, then ask for the bhojana shale, the dining hall', 'Leave footwear outside and wash your hands', 'Sit in the row where you are shown; everyone eats together', 'Use your right hand, and take only what you can finish', 'Fold the leaf towards you when you are done, or carry your plate to the wash area']}
    visitTitle="Good to know" visit={[['clock', 'Time', 'Lunch is usually served from about 11.30 AM to 2.30 PM, after the noon worship. Some temples also serve a light dinner.'], ['heart', 'Cost', 'Usually free. A gift is welcome.'], ['temple', 'Dress', 'Cover shoulders and knees. Some temples ask men to remove shirts in the inner hall.'], ['alert', 'Tip', 'On festival days and weekends the wait can be an hour. Go early.']]}
    acts={<><a className="btn" href={maps('Sri Krishna Matha Udupi Bhojana Shale')} target="_blank" rel="noreferrer"><Ic n="map" />Nearest in Udupi</a><a className="btn line" href="#food-leaf"><Ic n="food" />Dishes on the leaf</a></>} map={mapSearch('Sri Krishna Matha, Udupi, Karnataka', MAPKEY, 15)} open={maps('Sri Krishna Matha Udupi')}
    after={<div className="wrap"><Head title="Temples that serve a meal" sub="In Udupi district and on the way to the hills. Ask at the temple for the hour." /><ul className="meals">{MEALS.map(([id, text]) => { const p = byId[id]; return <li key={id}><Thumb p={p} /><div><h3><a href={'#place-' + id}>{p.name}</a></h3><p className="soft small">{p.taluk}{p.km ? `, about ${p.km} km from Udupi` : ''}</p><p>{text}</p><a className="btn line" href={directions(p)} target="_blank" rel="noreferrer"><Ic n="go" />{t('directions')}</a></div></li> })}</ul><Head title="A leaf meal in a restaurant" sub="Vegetarian kitchens in town that serve lunch." /><ul className="bizgrid">{eat.map(b => <Biz key={b.id} b={b} />)}</ul></div>} />
}
function Place({ id }) {
  const { places, saved, toggle, t, trip, setTrip, toast } = use(), p = places.find(x => x.id === id)
  if (!p) return <Missing />
  const on = saved.includes(id), shut = p.sea && seaClosed(iso(new Date())), g = PLACE_GUIDE[id] || [], dist = p.km || Math.round(km(BASES.Udupi, p))
  const near = places.filter(x => x.id !== id && !x.noplan).map(x => [x, Math.hypot(x.lat - p.lat, x.lng - p.lng)]).sort((a, b) => a[1] - b[1]).slice(0, 4).map(x => x[0])
  const add = () => { if (!trip) { toast('Make a trip first, then add places to it.'); location.hash = 'plan'; return } if (trip.plan.some(d => d.stops.includes(id))) return toast('Already in your trip'); const i = trip.plan.reduce((b, d, n) => d.stops.length < trip.plan[b].stops.length ? n : b, 0); setTrip({ ...trip, plan: trip.plan.map((d, n) => n === i ? { ...d, stops: [...d.stops, id] } : d) }); toast(`Added to day ${i + 1}`) }
  return <Page back={p.cat === 'near' ? '#places-near' : '#places'} id={id} name={p.name} kn={p.kn} lead={p.short} note={PHOTOS[id]?.[0].note}
    alert={shut ? <div className="note"><b>Usually closed now</b>Boats and water sports normally stop from 15 May to 15 September.</div> : null}
    about={[p.story, g[0]]} listTitle="What to see" list={g[1]} visitTitle="Plan your visit"
    visit={[['cal', 'Best time', bestTime(p)], ['clock', 'Time to keep', p.mins >= 90 ? `${Math.round(p.mins / 30) / 2} hours` : `${p.mins} minutes`], ['places', 'Where', p.cat === 'near' ? `${p.taluk} district` : `${p.taluk} taluk, Udupi district`], ['road', 'From Udupi town', dist < 2 ? 'In town. Walk or take an auto' : `About ${dist} km, roughly ${p.km ? Math.round(p.km / 40 * 60 / 15) * 15 : driveMins(BASES.Udupi, p)} minutes by road`], ['walk', 'Effort', p.trek ? 'A real walk. Go with a local guide' : 'Easy for most people'], ['clock', 'Hours', p.hours], ['temple', 'Dress', p.worship ? 'Cover shoulders and knees, and leave footwear outside' : null], ['alert', 'Good to know', p.tip]]}
    weather={p.noplan ? null : p} wname={p.name.split(',')[0]}
    acts={<>{p.noplan ? <a className="btn" href="#help">Contact the tourism office</a> : <button className="btn" onClick={add}><Ic n="plus" />{t('addTrip')}</button>}{p.noplan ? null : <a className="btn line" href={directions(p)} target="_blank" rel="noreferrer"><Ic n="go" />{t('directions')}</a>}<button className="btn line" aria-pressed={on} onClick={() => toggle(id)}><Ic n="heart" />{on ? t('savedOne') : t('save')}</button></>}
    map={p.noplan ? null : mapPlace(p, MAPKEY)} open={maps(p.name + ', ' + p.taluk)} more={<a className="link" href={maps(`restaurants near ${p.name}, ${p.taluk}`)} target="_blank" rel="noreferrer">Food nearby on Google Maps</a>}
    after={<div className="wrap"><Head title="Close by" /><div className="pcgrid">{near.map(x => <PlaceCard key={x.id} p={x} />)}</div></div>} />
}

function Story({ id }) {
  const { t, events } = use(), plan = usePlanEvent(), x = TRADITIONS.find(a => a.id === id); if (!x) return <Missing />
  const e = events.filter(e => (e.tradition || infoOf(e).tradition) === id && (e.to || e.from) >= iso(new Date())).sort((a, b) => a.from < b.from ? -1 : 1)[0], g = STORY_GUIDE[id] || [], at = e && spotOf(e), spot = x.where.split(/[;,]/)[0], q = e && at ? e.place + ', Karnataka' : /across|homes|villages|farming|halls|groves|fields|weddings|district|parishes|announced|shrines|catholic|muslim|grounds|basadis|garodis/i.test(spot) ? 'Udupi, Karnataka' : spot + ', Udupi, Karnataka'
  return <Page back="#stories" id={id} name={x.name} kn={x.kn} lead={x.short} note={PHOTOS[id]?.[0].note}
    about={[x.story, g[0]]} listTitle="What you will see" list={g[1]} visitTitle="When and where"
    visit={[['cal', 'When', e ? `${x.when}. The date to note: ${nice(e.from)}${e.to ? ` to ${nice(e.to)}` : ''}` : x.when], ['places', 'Where', x.where], ['alert', 'Being a good guest', x.visit]]}
    weather={at ? { lat: at[0], lng: at[1] } : null} wname={e?.place.split(',')[0]}
    acts={<>{e ? <button type="button" className="btn" onClick={() => plan(e)}><Ic n="plus" />Add to my plan</button> : <a className="btn" href="#plan"><Ic n="plus" />{t('planTrip')}</a>}<a className="btn line" href={e && at ? directions(asStop(e)) : maps(x.name.split(',')[0] + ' ' + spot + ' Udupi')} target="_blank" rel="noreferrer"><Ic n="go" />{t('directions')}</a>{id === 'kambala' ? <a className="btn line" href="#kambala"><Ic n="cal" />See race dates</a> : null}</>}
    map={mapSearch(q, MAPKEY, /^Udupi, /.test(q) ? 10 : 13)} open={maps(q)}
    after={<><div className="wrap"><Head title="More traditions"><a className="link" href="#stories">{t('seeAll')}</a></Head></div><Rail items={MIXED.filter(a => a.id !== id && a.group === x.group).concat(MIXED.filter(a => a.group !== x.group)).slice(0, 8)} /></>} />
}

const RaceDay = ({ e }) => { const { now: feed } = use(), l = feed.news.filter(n => /kambala|ಕಂಬಳ/i.test(n.title)).slice(0, 3); return <div className="livebox"><div className="acts" style={{ alignItems: 'center' }}><span className="tag red" style={{ fontSize: 17, padding: '4px 12px' }}>Race day today</span><h3>{e.name}</h3></div><p>{e.place}. Races usually run from morning into the night. Local channels often show them live.</p><div className="acts"><a className="btn" href={'https://www.youtube.com/results?search_query=' + encodeURIComponent(e.name + ' live ' + e.from.slice(0, 4))} target="_blank" rel="noreferrer">Find the live video</a><a className="btn line" href={maps(e.name + ' ' + e.place)} target="_blank" rel="noreferrer">Directions</a></div>{l.length ? <ul className="outs">{l.map(n => <Out key={n.url} n={n} />)}</ul> : null}</div> }
function Live({ e }) {
  const at = e.status_at ? Math.round((Date.now() - new Date(e.status_at)) / 6e4) : null, stale = (at === null || at > 60)
  return <div className="livebox"><div className="acts" style={{ alignItems: 'center' }}><span className={'tag ' + (stale ? '' : 'red')} style={{ fontSize: 17, padding: '4px 12px' }}>{stale ? 'Not updated' : 'Live now'}</span><h3>{e.name}</h3></div><p>{stale ? 'No update from the ground in the last hour. Call the organiser before you travel.' : e.live_note}</p>
    {!stale ? <div className="meter"><span>Crowd</span><i style={{ '--v': { easy: '30%', busy: '70%', full: '100%' }[e.crowd] || '0%' }} role="img" aria-label={e.crowd} /><span>Parking</span><b>{e.parking || 'Ask at the gate'}</b>{e.results ? <><span>Results</span><b>{e.results}</b></> : null}</div> : null}{e.stream_url ? <a className="btn" href={e.stream_url} target="_blank" rel="noreferrer">Watch the stream</a> : null}</div>
}
function Kambala() {
  const { events, t } = use(), [all, setAll] = useState(false), d = iso(new Date())
  const list = upcoming(events, 'kambala'), now = list.filter(e => e.status === 'live' || (e.from <= d && isNow(e))), show = all ? list : list.filter(e => !e.near)
  return <><Banner id="kambala" back="#events" title={t('kambala')} sub="The buffalo race of the coast: dates, live video and how to watch safely." /><div className="wrap page">
    <div className="split"><div><div className="chips" style={{ marginBottom: 6 }}><button className="chip" aria-pressed={!all} onClick={() => setAll(false)}>In Udupi district</button><button className="chip" aria-pressed={all} onClick={() => setAll(true)}>All coastal races</button></div>
      {show.length ? <ul className="list">{show.map(e => <li key={e.id}><div className="date">{parse(e.from).getDate()}<small>{nice(e.from, { month: 'short', year: 'numeric' })}</small></div><div><h3><a href={'#event-' + e.id}>{e.name}</a></h3><span className="soft">{e.place}. {off(e) || inDays(e.from)}{e.confirm ? '. Date varies by source' : ''}</span></div><a className="btn line" href={maps(e.name + ' ' + e.place)} target="_blank" rel="noreferrer">{t('directions')}</a></li>)}</ul> : <div className="note" style={{ marginTop: 14 }}><b>The season has finished.</b>Races return in November.</div>}
      <p className="small soft" style={{ marginTop: 14 }}>Dates come from published 2026–27 calendars and can move. Confirm with the organising committee before you travel.</p></div>
      <div style={{ display: 'grid', gap: 20 }}><h2>On race day</h2>{now.map(e => live ? <Live key={e.id} e={e} /> : <RaceDay key={e.id} e={e} />)}{!now.length ? <p>No race is on today. On race days this space links to the live video, directions and the latest reports.</p> : null}
        <div className="note"><b>First time at a Kambala?</b>Go from late afternoon, when lights come on and finals build. Stand behind the barriers, wear shoes you can wash, and never cross the return path. Races are run under rules on animal care; report any cruelty to the organisers.</div><a className="link" style={{ justifySelf: 'start' }} href="#story-kambala">Read the story of Kambala</a></div></div></div></>
}

const LIKES = [['beach', 'Beaches', 'malpe-beach'], ['nature', 'Falls and forest', 'kudlu'], ['heritage', 'Heritage', 'suralu'], ['view', 'Viewpoints', 'end-point'], ['museum', 'Museums', 'hasta-shilpa'], ['hidden', 'Little known', 'maravanthe']]
const PACES = [['easy', 'Easy', '6 hours a day'], ['steady', 'Steady', '8 hours a day'], ['full', 'Full', '10 hours a day']], LEVELS = [['budget', 'Simple'], ['comfort', 'Comfortable'], ['premium', 'Premium']]
const RIDEIC = { taxi: 'taxi', selfdrive: 'selfdrive', bike: 'bike', auto: 'auto', tempo: 'bus', bus: 'bus' }
const people = n => `${n} ${n === 1 ? 'person' : 'people'}`, dayz = n => `${n} ${n === 1 ? 'day' : 'days'}`
const Step = ({ label: l, v, set, min, max }) => <div className="field"><span>{l}</span><div className="step"><button type="button" aria-label={`Fewer: ${l}`} disabled={v <= min} onClick={() => set(v - 1)}>−</button><output aria-live="polite">{v}</output><button type="button" aria-label={`More: ${l}`} disabled={v >= max} onClick={() => set(v + 1)}>+</button></div></div>
const PicTile = ({ on, name, pic, flip }) => <button type="button" className="ptile" aria-pressed={on} onClick={flip}>{PHOTOS[pic]?.[0] ? <img src={src(PHOTOS[pic][0])} alt="" /> : null}<span className="tick"><Ic n="check" /></span><b>{name}</b></button>
const Seg = ({ name, opts, v, set }) => <div className="seg" role="group" aria-label={name}>{opts.map(([id, n, sub]) => <button type="button" key={id} aria-pressed={v === id} onClick={() => set(id)}><b>{n}</b>{sub ? <small>{sub}</small> : null}</button>)}</div>

const Leg = ({ r }) => r.leg ? <div className="tdrive"><span className="soft small">{r.leg.drive} min drive, {r.leg.km} km</span></div> : null
const Tool = ({ n, tip, ...p }) => <button type="button" className="tool" {...p}><Ic n={n} /><span className="tip">{tip}</span></button>
function Choices({ trip, i, swap, choose, close }) {
  const l = suggest(trip, i, swap); return <div className="choices"><div className="chead"><b>{swap ? `Instead of ${look(trip, swap).name}` : 'Add a place to this day'}</b><button type="button" className="link" onClick={close}>Close</button></div>{l.length ? <ul>{l.map(({ p, mins, from }) => <li key={p.id}><button type="button" onClick={() => choose(p.id)}><Thumb p={p} /><span><b>{p.name}</b><span className="soft small">{mins} min from {from}</span></span></button></li>)}</ul> : <p className="soft">Nothing else fits your choices. Edit your choices to see more.</p>}</div>
}
// Petrol, charging and toilets for one day's drive.
function OnTheWay({ base, stops }) {
  const [k, set] = useState('fuel'), pts = [{ ...BASES[base], name: base }, ...stops.filter(p => p.id !== 'st-marys-island')], l = k === 'fuel' ? onTheWay(pts, FUEL, 4) : k === 'wc' ? onTheWay(pts, TOILETS, 4) : [], word = { fuel: 'petrol pump', charge: 'EV charging station', wc: 'public toilet' }[k]
  const go = x => `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${x.lat},${x.lng}`, here = p => `https://www.google.com/maps/search/${encodeURIComponent(word)}/@${p.lat},${p.lng},13z`
  return <section className="otw" aria-label="On the way"><h3>On the way</h3><div className="seg" role="group" aria-label="Show">{[['fuel', 'Petrol'], ['charge', 'EV charging'], ['wc', 'Toilets']].map(([id, n]) => <button type="button" key={id} aria-pressed={k === id} onClick={() => set(id)}><b>{n}</b></button>)}</div>
    {l.length ? <ul>{l.map(x => <li key={x.lat + ',' + x.lng}><Ic n={k} /><span><b>{k === 'fuel' ? (x.name ? x.name + ' petrol pump' : 'Petrol pump') : x.name || 'Public toilet'}</b><small>{x.d < 1 ? 'Under 1' : Math.round(x.d)} km from {x.by.split(',')[0]}</small></span><a className="mini" href={go(x)} target="_blank" rel="noreferrer">Directions</a></li>)}</ul> : null}
    <p className="small">{k === 'charge' ? 'Charging points change often, so find a working one near:' : k === 'wc' ? 'Petrol pumps, temples and beaches usually have toilets too. Search near:' : 'More pumps near:'}</p><div className="nearby">{pts.slice(0, 5).map(p => <a key={p.name} href={here(p)} target="_blank" rel="noreferrer">{p.name.split(',')[0]}</a>)}</div></section>
}
function DayView({ i }) {
  const { trip, setTrip, toast, events } = use(), d = trip.plan[i], tl = timeline(trip, i), [ask, setAsk] = useState(null), [see, setSee] = useState(null), map = useRef(), stops = d.stops.map(id => look(trip, id)).filter(Boolean), ev = eventsOn(d.date, events), seen = stops.find(p => p.id === see)
  const edit = (l, say) => { const old = trip; setTrip({ ...trip, plan: trip.plan.map((x, n) => n === i ? { ...x, stops: l } : x) }); setAsk(null); if (say) toast(say); return old }
  const move = (k, by) => { const l = [...d.stops]; [l[k], l[k + by]] = [l[k + by], l[k]]; edit(l) }
  const choose = id => ask === 'add' ? edit([...d.stops, id], `${byId[id].name} added`) : edit(d.stops.map(x => x === ask ? id : x), `Changed to ${byId[id].name}`)
  const show = id => { setSee(id === see ? null : id); if (innerWidth < 980) map.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }
  return <div className="dayview"><section className="day" aria-label={`Day ${i + 1}`}><div className="dayh"><h2>{nice(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}</h2><p className="soft">{stops.length ? `${stops.length} ${stops.length === 1 ? 'stop' : 'stops'}, about ${tl.km} km, back in ${trip.base} by ${tl.back}` : 'A free day. Rest, go back to a place you liked, or tap Add a place. To see more kinds of places, open Edit choices.'}</p>{stops[0] ? <DayWx p={stops[0]} date={d.date} /> : null}</div>
    {ev.filter(e => !d.stops.includes('event-' + e.id)).map(e => <div key={e.id} className="evnote">{EVPIC(e) ? <img src={src(EVPIC(e))} alt="" /> : null}<span><b><a href={evHref(e)}>{e.name} is on this day</a></b><span>{e.place}</span></span><button type="button" className="btn line" onClick={() => { const x = addEvent(trip, asStop(e), i); setTrip(x.trip); toast(x.out.length ? `Added. ${x.out.map(p => p.name).join(', ')} left out to make room.` : 'Added to this day') }}>Add</button></div>)}{tl.late ? <div className="note"><b>This is a long day.</b>Remove a stop to be back before 9 PM.</div> : null}
    <ol className="tl">{tl.rows.map((r, n) => { if (r.lunch || r.rest) return <li key={n} className="tbreak"><Leg r={r} /><time>{r.time}</time><span className="dot" /><span>{r.lunch ? <>Lunch. <a href="#food">See local dishes to try</a></> : 'Free time until the light softens'}</span></li>
      const p = r.p, k = d.stops.indexOf(p.id); return <li key={p.id} className="tstop">{p.id === 'st-marys-island' ? <div className="tdrive"><span className="soft small">Drive to Malpe, then a boat</span></div> : <Leg r={r} />}<time>{r.time}</time><button type="button" className="tnum" aria-label={`Show ${p.name} on the map`} aria-pressed={see === p.id} onClick={() => show(p.id)}>{k + 1}</button>
        <div className="tbox"><a className="tpic" href={p.href || '#place-' + p.id} tabIndex={-1} aria-hidden="true"><Thumb p={p} /></a><div className="tinfo"><h3><a href={p.href || '#place-' + p.id}>{p.name}</a></h3><p className="soft small">{p.short}{p.guess ? '. Check the driving time on the map' : ''}</p><p className="small"><Ic n="clock" />{r.time} to {r.end}{r.closed ? '. Usually closed on this date' : ''}</p></div>
          <div className="tools"><a className="tool go" href={directions(p)} target="_blank" rel="noreferrer"><Ic n="go" /><span className="tip">Directions</span></a><Tool n="swap" tip="Change" aria-label={`Change ${p.name}`} aria-expanded={ask === p.id} onClick={() => setAsk(ask === p.id ? null : p.id)} /><Tool n="up" tip="Move earlier" aria-label={`Move ${p.name} earlier`} disabled={k === 0} onClick={() => move(k, -1)} /><Tool n="down" tip="Move later" aria-label={`Move ${p.name} later`} disabled={k === stops.length - 1} onClick={() => move(k, 1)} /><Tool n="x" tip="Remove" aria-label={`Remove ${p.name}`} onClick={() => edit(d.stops.filter(x => x !== p.id), `${p.name} removed`)} /></div></div>
        {ask === p.id ? <Choices trip={trip} i={i} swap={p.id} choose={choose} close={() => setAsk(null)} /> : null}</li> })}
      {stops.length ? <li className="tbreak"><time>{tl.back}</time><span className="dot" /><span>Back in {trip.base}, {tl.home} min drive</span></li> : null}</ol>
    {ask === 'add' ? <Choices trip={trip} i={i} choose={choose} close={() => setAsk(null)} /> : <button type="button" className="btn line addstop" onClick={() => setAsk('add')}><Ic n="plus" />Add a place</button>}</section>
    <aside className="daymap" ref={map}>{stops.length ? <><GoogleMap tall src={seen ? mapPlace(seen, MAPKEY) : mapRoute(trip.base, stops, MAPKEY)} open={dayRoute(trip.base, stops)} title={seen ? `Google map of ${seen.name}` : `Google map of the route for day ${i + 1}`} /><div className="mapbar">{seen ? <button type="button" className="btn line" onClick={() => setSee(null)}>Show the whole route</button> : null}<a className="btn" href={dayRoute(trip.base, stops)} target="_blank" rel="noreferrer"><Ic n="go" />Start this route in Google Maps</a></div><p className="small soft">Tap a number to see that place on the map.</p><OnTheWay base={trip.base} stops={stops} /></> : null}</aside></div>
}
function Estimate() {
  const { trip, setTrip } = use(), b = budget(trip), tone = ['#c8102e', '#f7b51b', '#1f7a4d', '#0b7285'], other = l => budget({ ...trip, level: l }).total
  return <section className="est" aria-label="Estimated cost"><div className="esthead"><div><h2>Estimated cost</h2><p className="soft">For {people(trip.people)}, {dayz(trip.days)}. Travel to Udupi is extra.</p></div><div className="esttotal"><b>{rs(b.total)}</b><span>{rs(b.total / trip.people)} a person</span></div></div>
    <Seg name="Budget" opts={LEVELS.map(([id, n]) => [id, n, rs(other(id))])} v={trip.level} set={v => setTrip({ ...trip, level: v })} />
    <div className="estbar" aria-hidden="true">{b.items.map(([n, v], k) => v ? <i key={n} style={{ flexGrow: v, background: tone[k] }} /> : null)}</div>
    <table><tbody>{b.items.map(([n, v, how], k) => <tr key={n}><th scope="row"><i style={{ background: tone[k] }} />{n}<span>{how}</span></th><td>{rs(v)}</td></tr>)}</tbody></table><p className="small soft">Based on usual local prices, not a quote. Agree the final price with the owner.</p></section>
}
function Calendar({ trip, close }) {
  const d = useRef(), url = useMemo(() => URL.createObjectURL(new Blob([asIcs(trip)], { type: 'text/calendar' })), [trip]), native = window.Capacitor?.isNativePlatform?.(), ext = { target: '_blank', rel: 'noreferrer' }
  useEffect(() => { d.current.showModal(); const f = () => d.current?.close(); addEventListener('hashchange', f); return () => { removeEventListener('hashchange', f); URL.revokeObjectURL(url) } }, [])
  return <dialog className="calbox" ref={d} onClose={close} onClick={e => e.target === d.current && d.current.close()} aria-labelledby="cal-h"><div className="in"><div className="x"><h2 id="cal-h">Add to calendar</h2><button className="round" aria-label="Close" onClick={() => d.current.close()}><Ic n="x" /></button></div>
    <p>Google Calendar opens with your trip filled in. Press Save there.</p><a className="btn" href={googleDay(trip)} {...ext}><Ic n="cal" />Add the whole trip</a>
    <h3>Or add one day</h3><ul>{trip.plan.map((x, i) => <li key={x.date}><span><b>Day {i + 1}</b><small>{nice(x.date, { weekday: 'long', day: 'numeric', month: 'long' })}</small></span><a className="mini" href={googleDay(trip, i)} {...ext} aria-label={`Add day ${i + 1} to Google Calendar`}><Ic n="plus" />Add</a></li>)}</ul>
    {native || PREVIEW ? null : <p className="small soft">Using Apple Calendar or Outlook? <a href={url} download="Udupi-trip.ics">Download the calendar file</a> and open it.</p>}</div></dialog>
}
function Planner() {
  const { trip, trips, user, accounts, newTrip, setTrip, toast, ask, lang } = use(), today = iso(new Date()), [asked] = useState(() => store.get('ask', null)), [day, setDay] = useState(openDay), [want] = useState(wish), [editing, setEditing] = useState(!!wish)
  useEffect(() => { openDay = 0; wish = null; store.set('ask', null) }, [])
  const fresh = () => trip ? { ...trip, plan: undefined, worship: picked(trip), likes: trip.likes.filter(x => x !== 'temple') } : { days: Math.min(MAXDAYS, asked?.days || 0), start: asked?.start >= today ? asked.start : addDays(today, 1), base: 'Udupi', likes: [], seed: newSeed(), worship: [], pace: 'steady', people: 2, ride: 'taxi', level: 'comfort', kids: false, elders: false, nearby: false }
  const [o, set] = useState(() => { const f = fresh(); return want ? { ...f, start: want.date, extra: { ...f.extra, [want.s.id]: want.s }, wants: [{ id: want.s.id, date: want.date }] } : f }), i = Math.min(day, (trip?.plan.length || 1) - 1)
  const done = () => { const t = makePlan(o), n = t.plan.findIndex(d => d.stops.some(id => id.startsWith('event-'))); openDay = o.id ? 0 : Math.max(0, n); setTrip(t); setDay(Math.max(0, n)); setEditing(false); scrollTo(0, 0) }
  const [prev, setPrev] = useState(null), other = () => { let t; for (let n = 0; n < 60; n++) { t = makePlan({ ...trip, plan: undefined, seed: newSeed() }); if (t.plan.some((d, n) => d.stops.join() !== trip.plan[n]?.stops.join())) break } setPrev(trip); setTrip(t); setDay(0); toast('Here is another plan') }
  const copy = async () => { try { await navigator.clipboard.writeText(asText(trip)); toast('Trip copied') } catch { toast('Copy is blocked here. Use WhatsApp instead.') } }
  const [cal, setCal] = useState(false)
  if (!trip || editing) return <><Banner id="plan" title={trip ? 'Change your trip' : tr(lang)('planTrip')} sub={say('Tell us your dates. We make the plan for every day.', lang)} /><div className="wrap page planwrap">{!trip && trips.length ? <p className="tripsline">You have {trips.length} saved {trips.length === 1 ? 'trip' : 'trips'}. <a href="#trips">Open my trips</a></p> : null}<TripForm o={o} set={set} done={done} cancel={trip ? () => setEditing(false) : null} /></div></>
  const short = { day: 'numeric', month: 'short' }, act = (n, t, s, p, go) => { const X = p.href ? 'a' : 'button'; return <X key={t} className={'nextb' + (go ? ' main' : '')} {...p}><Ic n={n} /><span><b>{t}</b><small>{s}</small></span></X> }
  return <div className="wrap planwrap page2"><header className="triph2"><div><h1>{dayz(trip.days)} in Udupi</h1><p><span><Ic n="cal" />{nice(trip.start, short)}{trip.days > 1 ? ` to ${nice(addDays(trip.start, trip.days - 1), short)}` : ''}</span><span><Ic n="people" />{people(trip.people)}</span><span><Ic n={ICON[RIDEIC[trip.ride]] ? RIDEIC[trip.ride] : 'taxi'} />{RIDES.find(r => r.id === trip.ride)?.name}</span><span><Ic n="bed" />{trip.base}</span></p></div><div className="hacts"><button type="button" className="btn line" onClick={() => { set(fresh()); setEditing(true); scrollTo(0, 0) }}><Ic n="edit" />Edit choices</button><button type="button" className="btn line" onClick={other}><Ic n="swap" />Show another plan</button>{prev ? <button type="button" className="btn line" onClick={() => { setTrip(prev); setPrev(null); setDay(0); toast('Your last plan is back') }}><Ic n="left" />Undo</button> : null}<button type="button" className="btn line" onClick={newTrip}><Ic n="plus" />New trip</button></div></header>
    <div className="dtabs" role="group" aria-label="Days">{trip.plan.map((d, n) => <button type="button" key={d.date} aria-pressed={n === i} onClick={() => setDay(n)}><b>Day {n + 1}</b><small>{nice(d.date, { weekday: 'short', day: 'numeric', month: 'short' })}</small></button>)}</div>
    <DayView key={i + trip.start} i={i} />
    <div className="tripfoot"><Estimate /><section className="nexts"><h2>Book and share</h2><div>{live ? [act('taxi', 'Request the ride', 'A partner replies with a price', { type: 'button', onClick: () => ask(trip.ride === 'auto' ? 'stay' : trip.ride === 'tempo' ? 'taxi' : trip.ride) }, 1), act('bed', 'Request a room', 'A partner replies with a price', { type: 'button', onClick: () => ask('stay') }, 1)] : [act('taxi', 'Book a ride', 'Taxis, self-drive, scooters', { href: '#travel-drive' }, 1), act('bed', 'Book a room', 'Hotels, resorts, homestays', { href: '#travel-stay' }, 1)]}
      {act('chat', 'Share on WhatsApp', 'Send the full plan to family', { href: 'https://wa.me/?text=' + encodeURIComponent(asText(trip)), target: '_blank', rel: 'noreferrer' })}{act('copy', 'Copy the plan', 'Paste it anywhere', { type: 'button', onClick: copy })}{act('cal', 'Add to calendar', 'Opens Google Calendar', { type: 'button', onClick: () => setCal(true) })}</div><p className="small soft">{user ? <>Saved in your account. <a href="#trips">My trips</a></> : accounts && loginWays().ways.length ? <>Saved on this device. <a href="#login">Log in</a> to open it on your other devices too.</> : <>Saved on this device. <a href="#trips">My trips</a></>}</p></section></div>{cal ? <Calendar trip={trip} close={() => setCal(false)} /> : null}</div>
}

function Biz({ b: item }) {
  const { trip, now: feed } = use(), b = feed.dead?.includes(item.web) ? { ...item, web: '' } : item, stay = b.group === 'stay' && b.type !== 'food', wa = b.wa || (mobile(b.phone) ? '91' + b.phone : '')
  const when = trip ? ` We plan to come on ${nice(trip.start)}, ${trip.people} people.` : '', hello = `Hello ${b.name}, I am planning a trip to Udupi.${when} ` + (stay ? 'Do you have a room, and what is the price?' : b.type === 'food' ? 'Can I book a table?' : 'Are you available, and what is the price?')
  const chat = wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(hello) : '', ext = { target: '_blank', rel: 'noreferrer' }, mapq = maps(b.name.replace(/:.*/, '') + ', ' + b.area + ', Karnataka'), photo = PHOTOS[b.id]?.[0], word = b.type === 'food' || b.type === 'office' ? 'Open website' : /udupitourism/.test(b.web) ? 'See details' : /justdial/.test(b.web) ? 'Compare now' : /uber/.test(b.web) ? 'Open Uber' : 'Book now'
  const main = b.web ? <a className="btn" href={b.web} {...ext}><Ic n="go" />{word}</a> : chat && b.type !== 'food' ? <a className="btn wa" href={chat} {...ext}><Ic n="chat" />WhatsApp</a> : b.phone ? <a className="btn" href={'tel:' + b.phone}><Ic n="call" />Call {b.type === 'food' ? 'for a table' : 'to book'}</a> : <a className="btn" href={mapq} {...ext}><Ic n="map" />Open the map</a>
  const small = [b.phone && (b.web || (chat && b.type !== 'food')) ? <a key="c" className="mini" href={'tel:' + b.phone} aria-label={`Call ${b.name}`}><Ic n="call" />Call</a> : null, chat && (b.web || b.type === 'food') ? <a key="w" className="mini w" href={chat} {...ext} aria-label={`WhatsApp ${b.name}`}><Ic n="chat" />WhatsApp</a> : null, b.web || b.phone ? <a key="m" className="mini" href={mapq} {...ext} aria-label={`${b.name} on Google Maps`}><Ic n="map" />Map</a> : null]
  const kind = { yoga: 'Yoga and wellness', hotel: 'Hotel', resort: 'Resort', homestay: 'Homestay', apartment: 'Service apartment', food: 'Restaurant', taxi: 'Taxi', auto: 'Auto and bus', selfdrive: 'Self-drive car', bike: 'Scooter and bike', kayak: 'Kayaking', boat: 'Boat ride', houseboat: 'Houseboat', surf: 'Surfing', water: 'Beach sports', camp: 'Tent stay', walk: 'Walks and stories', driverguide: 'Driver guide', office: 'Tourist office' }[b.type]
  return <li className={'biz b-' + b.group}>{photo ? <div className="bshot"><img src={photo.src} alt={b.name} loading="lazy" decoding="async" onError={e => { e.currentTarget.parentElement.hidden = true }} /></div> : null}<div className="bhead"><span className="bic"><Ic n={b.type} /></span><div><h3>{b.name}</h3><span className="bkind">{b.sponsored ? 'Sponsored, ' : ''}{kind}</span></div></div><p>{b.about}{b.price ? ` From ${rs(b.price)}.` : ''}</p><ul className="binfo"><li><Ic n="places" />{b.area}{b.far !== undefined ? `, ${farText(b.far)}` : ''}</li>{b.phone ? <li><Ic n="call" /><a href={'tel:' + b.phone}>{pretty(b.phone)}</a></li> : <li><Ic n="map" />{b.web ? 'Contact on their website' : 'Find it on the map'}</li>}</ul><div className="bact">{main}<div className="minis">{small}</div></div></li>
}
const shot = id => PHOTOS[id]?.[0], src = p => PREVIEW || !p ? p?.src : p.small
const Diet = ({ k }) => <span className={'diet ' + (k === 'veg' ? 'v' : 'n')}><i />{k === 'veg' ? 'Veg' : k === 'seafood' ? 'Seafood' : 'Non-veg'}</span>
function DishReader({ x, close }) {
  const d = useRef(), p = shot(x[5])
  useEffect(() => { d.current.showModal(); const f = () => d.current?.close(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return <dialog className="reader" ref={d} onClose={close} onClick={e => e.target === d.current && d.current.close()} aria-label={x[0]}><div className="rpic"><img className="shot" src={p?.src} alt={p?.alt || x[0]} /><button className="round" aria-label="Close" onClick={() => d.current.close()}><Ic n="x" /></button><h2>{x[0]}</h2></div>
    <div className="rtext"><p className="lead2">{x[2]}</p><p>{x[6]}</p><h3>Where to try it</h3><p>{x[7]}</p><div className="chips"><a className="btn" href={maps(x[0] + ' Udupi')} target="_blank" rel="noreferrer"><Ic n="map" />Find it near Udupi</a></div>{p?.note ? <p className="small soft">Photo: {p.note}</p> : null}</div></dialog>
}
// Trips and saved places: on the device first, and in the account when someone is logged in.
function useMine(toast) {
  const [mine, show] = useState(() => { const l = store.get('mine', null); if (l) return l; const a = adopt(store.get('trip', null), store.get('saved', [])); store.set('mine', a.list); store.set('cur', a.cur); return a.list })
  const [cur, setCur] = useState(() => store.get('cur', null)), [user, setPerson] = useState(() => me()?.guest ? null : me()), setUser = u => setPerson(u?.guest ? null : u), [accounts, setOn] = useState(() => possible && store.get('login-on', false)), [state, setState] = useState(''), ref = useRef(mine), who = useRef(me()), making = useRef(false), busy = useRef(false), timer = useRef()
  const keep = l => { ref.current = l; show(l); store.set('mine', l) }, openTrip = id => { setCur(id); store.set('cur', id) }
  const syncNow = async () => {
    if (!who.current) return true
    if (busy.current) { clearTimeout(timer.current); timer.current = setTimeout(syncNow, 800); return false }
    const id = who.current.id, sent = unsent(ref.current); busy.current = true; setState('saving')
    try { const all = await syncItems(sent.map(({ dirty: _, ...i }) => i)); if (who.current?.id !== id) return false; keep(merge(ref.current, sent, all)); setState('saved'); if (unsent(ref.current).length) { clearTimeout(timer.current); timer.current = setTimeout(syncNow, 800) } return true }
    catch (e) { if (e.status === 401 && who.current?.id === id) { const g = who.current.guest; who.current = null; forgetKey(); setUser(null); if (!g) toast('Please log in again') } setState('offline'); return false } finally { busy.current = false }
  }
  const again = () => keep(ref.current.map(i => ({ ...i, dirty: true })))
  // Without a login, the first trip or saved place quietly opens a nameless place in the database, so nothing depends on this browser alone.
  const guest = async () => { if (making.current || who.current || !store.get('login-on', false)) return; making.current = true; try { const u = await startGuest(); if (who.current) return; who.current = u; again(); store.set('owner', u.id); store.set('guest', u.id); syncNow() } catch { /* offline or not set up: the device keeps everything */ } finally { making.current = false } }
  const change = l => { keep(l); if (!who.current) guest(); if (who.current) { clearTimeout(timer.current); timer.current = setTimeout(syncNow, 1200) } }
  const clear = () => { keep([]); openTrip(null); store.set('owner', null) }
  useEffect(() => { if (!possible) return
    const start = () => { const u = me(); who.current = u; setUser(u); if (!u) return
      // Another person's trips never move into this account.
      const owner = store.get('owner', null), g = store.get('guest', null); if (owner && owner !== u.id) { if (owner === g) again(); else clear() } store.set('owner', u.id); if (u.guest) store.set('guest', u.id); syncNow() }
    const pass = e => finishGoogle(e.detail).then(u => loggedIn(toast, u)).catch(x => toast(x.message)); addEventListener('udupi-google', pass); loginOn().then(v => { setOn(v); store.set('login-on', v); if (v && !who.current && ref.current.length) guest() }); start(); addEventListener('udupi-login', start)
    const back = () => { if (!document.hidden) syncNow() }, other = e => { if (e.key === 'udupi.mine' && e.newValue) { const l = store.get('mine', []); ref.current = l; show(l) } }
    document.addEventListener('visibilitychange', back); addEventListener('online', back); addEventListener('storage', other)
    return () => { clearTimeout(timer.current); removeEventListener('udupi-google', pass); removeEventListener('udupi-login', start); document.removeEventListener('visibilitychange', back); removeEventListener('online', back); removeEventListener('storage', other) } }, [])
  const trips = useMemo(() => tripsOf(mine), [mine]), saved = useMemo(() => placesOf(mine), [mine])
  return { trips, saved, user, accounts, state, syncNow, openTrip, trip: trips.find(x => x.id === cur) || null,
    setTrip: x => { const id = x.id || newId(); if (!x.id && trips.length >= 50) return toast('You have 50 trips. Delete an old one first.'); change(put(ref.current, id, { ...x, id })); openTrip(id) },
    dropTrip: id => { change(put(ref.current, id, null, true)); if (cur === id) openTrip(null) },
    toggle: id => change(put(ref.current, 'place:' + id, null, saved.includes(id))),
    // Logging out clears this device, so the next person who uses it sees nothing of yours.
    leave: async force => { clearTimeout(timer.current); if (!force) { while (busy.current) await new Promise(f => setTimeout(f, 100)); if (unsent(ref.current).length && !(await syncNow())) return false } who.current = null; await logOut().catch(() => {}); setUser(null); clear(); return true },
    forget: async () => { clearTimeout(timer.current); await removeAccount(); who.current = null; setUser(null); clear() } }
}
function GoogleButton({ onTicket, onError }) {
  const el = useRef(), f = useRef(); f.current = { onTicket, onError }
  useEffect(() => { googleButton(el.current, t => f.current.onTicket(t)).catch(e => f.current.onError(e.message)) }, [])
  return <div className="gbtn" ref={el} />
}
// Opened in the phone's browser by the Android app: Google first, then back to the app.
function AppLogin({ id }) {
  const [pass, setPass] = useState(''), [err, setErr] = useState(''), ok = /^[A-Za-z0-9_-]{43}$/.test(id || ''), [ready, setReady] = useState(false)
  useEffect(() => { loginOn().then(() => setReady(true)) }, [])
  return <div className="wrap" style={{ paddingBottom: 70 }}><div className="pagehead"><h1>Log in to the app</h1></div>{!ok ? <p>Open the Udupi Darshana app and choose Continue with Google again.</p> : pass ? <><p style={{ marginBottom: 18 }}>Google has confirmed you. One more step.</p><a className="btn" href={'in.udupidarshana.app://login?pass=' + pass}>Go back to the app</a></> : <><p style={{ marginBottom: 18 }}>Choose your Google account. Do this only if you just pressed Continue with Google in the app yourself.</p>{ready && loginWays().google ? <GoogleButton onTicket={t => { setErr(''); handOff(t, id).then(setPass).catch(e => setErr(e.message)) }} onError={setErr} /> : ready ? <p>Google login is not available now.</p> : null}</>}{err ? <p className="err" role="alert">{err}</p> : null}</div>
}
function Trips() {
  const { t, trips, saved, user, accounts, state, openTrip, dropTrip, newTrip, syncNow, leave, forget, toast } = use(), [sure, setSure] = useState(null), [busy, setBusy] = useState(false), today = iso(new Date()), short = { day: 'numeric', month: 'short', year: 'numeric' }
  const coming = trips.filter(x => x.plan.at(-1).date >= today), past = trips.filter(x => x.plan.at(-1).date < today).reverse()
  const out = async force => { setBusy(true); const ok = await leave(force); setBusy(false); if (ok) toast('You are logged out') }
  const wipe = async () => { setBusy(true); try { await forget(); setSure(null); toast('Your account is deleted') } catch { toast('Not deleted. Check your internet and try again.') } setBusy(false) }
  const card = x => { const stops = x.plan.flatMap(d => d.stops).map(id => look(x, id)).filter(Boolean), pic = stops.find(p => PHOTOS[p.pic || p.id]) || byId['malpe-beach']; return <li key={x.id} className="tripcard"><Thumb p={pic} /><div className="tcbody"><h3>{dayz(x.days)} from {x.base}</h3><p>{nice(x.start, short)}{x.days > 1 ? ` to ${nice(x.plan.at(-1).date, short)}` : ''}, {people(x.people)}</p><p className="soft small">{stops.slice(0, 3).map(p => p.name).join(', ')}{stops.length > 3 ? ` and ${stops.length - 3} more` : ''}</p>{sure === x.id ? <div className="tcacts" role="group" aria-label="Delete this trip?"><button type="button" className="btn" onClick={() => { dropTrip(x.id); setSure(null); toast('Trip deleted') }}>Delete trip</button><button type="button" className="btn line" onClick={() => setSure(null)}>Keep it</button></div> : <div className="tcacts"><button type="button" className="btn" onClick={() => { openTrip(x.id); location.hash = 'plan' }}>Open</button><button type="button" className="btn line" onClick={() => setSure(x.id)}>Delete</button></div>}</div></li> }
  return <><Banner id="trips" title={t('trips')} sub="Every trip you plan is kept here." /><div className="wrap page tripspage">
    {user ? state === 'offline' ? <section className="mebar" aria-label="Your account"><Ic n="alert" /><div><b>Not saved to your account yet</b><span aria-live="polite">Connect to the internet and try again.</span></div><button type="button" className="btn line" onClick={syncNow}>Try again</button><p><button type="button" className="link" disabled={busy} onClick={() => out(true)}>Log out and lose the last changes</button></p></section> : null : <a className="mlogin inpage" href="#login"><span><Ic n="user" /></span><b>Log in to open your trips on any phone</b><Ic n="right" /></a>}
    <Head title={coming.length ? 'Coming up' : 'No trips yet'}><button type="button" className="btn" onClick={newTrip}><Ic n="plus" />Plan a new trip</button></Head>
    {coming.length ? <ul className="tripcards">{coming.map(card)}</ul> : <p className="soft">Pick your dates and what you enjoy, and your plan appears here.</p>}
    {past.length ? <><Head title="Earlier trips" /><ul className="tripcards">{past.map(card)}</ul></> : null}
    <p className="tripsline"><a href="#saved">Saved places</a> ({saved.length})</p>
    {user ? <section className="wipe">{sure === 'account' ? <><p><b>Delete your account?</b> Your login, {trips.length} {trips.length === 1 ? 'trip' : 'trips'} and {saved.length} saved places are removed for good from our database and from this device.</p><div className="tcacts"><button type="button" className="btn" disabled={busy} onClick={wipe}>Delete my account</button><button type="button" className="btn line" onClick={() => setSure(null)}>Keep it</button></div></> : <button type="button" className="link" onClick={() => setSure('account')}>Delete my account</button>}</section> : null}</div></>
}
const Privacy = () => { const { accounts } = use(); return <div className="wrap" style={{ paddingBottom: 70 }}><div className="pagehead"><h1>Privacy</h1></div><div style={{ display: 'grid', gap: 14, maxWidth: 720 }}><p><b>You can use everything without an account, and we do not track you.</b></p>{accounts ? <p>When you plan a trip without logging in, a copy is kept in our database under a random number, without your name, phone or email. It is removed after about 180 days.</p> : null}<p>Without a login, your saved places, trips, packing lists and language are kept on your own device. Clearing the app’s data removes them.</p>{accounts ? <><p>If you log in, we keep the mobile number or email address you log in with, your trips and your saved places, so that you can open them on other devices. They are kept in our own database, hosted by Microsoft, and the login code is sent by SMS or email through a messaging company. If you choose Google, Google tells us your email address and name. We keep them so that we can show whose account is open. We use them only for logging in, and never sell them.</p><p id="delete-account">To delete your account and everything in it, open <a href="#trips">My trips</a>, log in and choose Delete my account. It happens at once. You can also write to us.</p></> : null}{live ? <p>When you send a booking request, we receive your name, phone number, dates and notes. They are used only to answer that request, are seen only by staff and the partner who serves you, and are deleted within 180 days.</p> : <p>Booking buttons connect you straight to the owner: their website, phone or WhatsApp. What you tell them is between you and them.</p>}<p>The app downloads its event list from its own website. The company that hosts that website sees your internet address, as with any site.</p><p>Maps inside the app come from Google, so Google receives your internet address and the place shown. If you use Near me, your location is used on your phone only; we do not receive or save it. Videos, news and booking links open other companies’ sites or apps, which have their own policies.</p>{MAIL ? <p>Questions: <a href={'mailto:' + MAIL}>{MAIL}</a></p> : null}<p className="soft small">Last changed on 24 December 2026.</p></div></div> }
const Credits = () => <div className="wrap" style={{ paddingBottom: 70 }}><div className="pagehead"><h1>Photo credits</h1></div><ul className="list">{[<li key="emblem" style={{ gridTemplateColumns: '110px minmax(0,1fr)', alignItems: 'start' }}><img src="./logo.webp" alt="" style={{ width: 110, height: 100, objectFit: 'contain' }} loading="lazy" /><div><h3>Udupi Darshana logo</h3><span className="soft">Shared under CC BY-SA 4.0. Cut and combined from: {EMBLEM.map((m, i) => <span key={m.source}>{i ? '; ' : ''}<a href={m.source} target="_blank" rel="noreferrer">{m.name}</a> by {m.by}, {m.licence}</span>)}.</span></div></li>, <li key="film" style={{ gridTemplateColumns: '110px minmax(0,1fr)', alignItems: 'start' }}><img src="./film/udupi.webp" alt="" style={{ width: 110, height: 70, objectFit: 'cover', borderRadius: 10 }} loading="lazy" /><div><h3>Opening film of Udupi</h3><span className="soft">Shared under CC BY-SA 4.0. Cut and combined from the tiger dance, St Mary’s Islands and buffalo films listed below, and from: {[...['malpe-beach', 'malpe-beach-9'].map(f => PHOTOS['malpe-beach'].find(p => p.src.endsWith('/' + f + '.webp'))), ...[1, 9, 8, 2, 10, 3, 0].map(n => PHOTOS.hero[n])].filter(Boolean).map((p, i) => <span key={p.src}>{i ? '; ' : ''}<a href={p.source} target="_blank" rel="noreferrer">{p.name || p.alt}</a> by {p.by}, {p.licence}</span>)}.</span></div></li>, ...FILMS.map(f => <li key={f.id} style={{ gridTemplateColumns: '110px minmax(0,1fr)' }}><img src={`./film/${f.id}.webp`} alt="" style={{ width: 110, height: 76, objectFit: 'cover' }} loading="lazy" /><div><h3>Film: {f.name}</h3><span className="soft">{f.by}, {f.licence}. <a href={f.source} target="_blank" rel="noreferrer">Source</a>. Shortened and resized.</span></div></li>), ...Object.entries(OWN).flatMap(([id, l]) => l.map(p => <li key={p.src} style={{ gridTemplateColumns: '110px minmax(0,1fr)' }}><img src={PREVIEW ? p.src : p.small} alt="" style={{ width: 110, height: 76, objectFit: 'cover' }} loading="lazy" /><div><h3>{p.alt}</h3><span className="soft">{p.by}, {p.licence}{/^https:/.test(p.source) ? <>. <a href={p.source} target="_blank" rel="noreferrer">Source</a></> : ''}. Resized.</span></div></li>))]}</ul></div>
const Missing = () => <div className="wrap sec"><h1>That page isn’t here</h1><p style={{ margin: '12px 0 20px' }}>It may have moved. Start again from the coast.</p><a className="btn" href="#home">Go home</a></div>

function Ask({ kind, close }) {
  const { trip } = use(), dlg = useRef(), [s, setS] = useState(kind), [res, setRes] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false), today = iso(new Date())
  useEffect(() => { dlg.current.showModal() }, [])
  const go = async e => { e.preventDefault(); setErr(''); const f = Object.fromEntries(new FormData(e.target)); if (f.date_to && f.date_to < f.date_from) return setErr('The last day must be after the first day.'); if (!/^\+?[0-9 ]{8,16}$/.test(f.phone.trim())) return setErr('Enter a phone number with digits only, such as 98765 43210.')
    setBusy(true); try { setRes({ ...(await sendRequest({ service: s, date_from: f.date_from, date_to: f.date_to || null, people: +f.people, pickup: f.pickup, notes: f.notes, name: f.name.trim(), phone: f.phone.trim(), consent: true })), f }) } catch (x) { setErr(x.message) } setBusy(false) }
  const road = ['taxi', 'selfdrive', 'bike'].includes(s), end = trip ? trip.plan.at(-1).date : ''
  return <dialog ref={dlg} onClose={close} onClick={e => e.target === dlg.current && dlg.current.close()}>{res ? <div className="in"><h2>{res.sent ? 'Request sent' : 'Request saved, not sent'}</h2><p>Your reference is <b>{res.code}</b>. {res.sent ? 'A local partner will call with a price. Pay only after you agree.' : 'This preview has no booking desk connected yet, so nobody has received it. Once it is connected, the same button sends it to local partners.'}</p><div><button className="btn" onClick={() => dlg.current.close()}>Done</button></div></div> :
    <form onSubmit={go}><div className="x"><h2>Request a booking</h2><button type="button" className="round" aria-label="Close" onClick={() => dlg.current.close()}><Ic n="x" /></button></div><label className="field">What do you need?<select id="a-service" value={s} onChange={e => setS(e.target.value)}>{SERVICES.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      <div className="two"><label className="field">From<input id="a-from" name="date_from" type="date" min={today} required defaultValue={trip?.start} /></label><label className="field">To<input id="a-to" name="date_to" type="date" min={today} defaultValue={end} /></label></div><div className="two"><label className="field">People<input id="a-people" name="people" type="number" min={1} max={200} required defaultValue={trip?.people || 2} /></label><label className="field">{road ? 'Pickup place' : 'Area you prefer'}<input id="a-pickup" name="pickup" maxLength={200} placeholder={road ? 'Udupi station' : 'Near Malpe'} /></label></div>
      <label className="field">Anything else?<textarea id="a-notes" name="notes" rows={2} maxLength={1000} placeholder="Child seat, ground-floor room, vegetarian kitchen" /></label><div className="two"><label className="field">Your name<input id="a-name" name="name" required minLength={2} maxLength={80} autoComplete="name" /></label><label className="field">Phone<input id="a-phone" name="phone" type="tel" required autoComplete="tel" /></label></div><label className="check"><input type="checkbox" required id="a-ok" />Share these details with a local partner to answer my request</label>{err ? <p className="err" role="alert">{err}</p> : null}<button className="btn" disabled={busy}>{busy ? 'Sending' : 'Send request'}</button></form>}</dialog>
}

const useW = () => { const { lang } = use(); return s => say(s, lang) }
// A photo that stays sharp on every screen: the browser takes the small or the large copy.
const Pic = ({ p, sizes = '(max-width:680px) 50vw, 320px', alt = '', eager, pos }) => p ? <img className="shot" src={PREVIEW ? p.src : p.small} srcSet={PREVIEW || !p.w ? undefined : `${p.small} ${Math.round(680 * Math.min(1, p.w / p.h))}w, ${p.src} ${p.w}w`} sizes={sizes} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable="false" style={pos || p.h > p.w ? { objectPosition: pos || '50% 22%' } : undefined} /> : null
const ready = p => new Promise(ok => { const i = new Image(); i.onload = i.onerror = ok; if (p.w) { i.sizes = '100vw'; i.srcset = `${p.small} 680w, ${p.src} ${p.w}w` } i.src = p.src; setTimeout(ok, 6000) })
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches

const farText = d => d < 1 ? 'under 1 km' : `about ${d < 10 ? d.toFixed(1).replace('.0', '') : Math.round(d)} km`
const PlaceCard = ({ p }) => {
  const { saved, toggle, t } = use(), w = useW(), on = saved.includes(p.id)
  return <article className="pc"><div className="pcimg"><Art id={p.scene} subject={p.id} still /><button className="heart2" aria-pressed={on} aria-label={`${on ? t('savedOne') : t('save')}: ${p.name}`} onClick={() => toggle(p.id)}><Ic n="heart" /></button><Temp id={p.id} />{NEARVIEW[p.id] ? <span className="picnote">{NEARVIEW[p.id]}</span> : null}</div>
    <div className="pctext"><h3><a href={'#place-' + p.id}>{p.name}</a></h3><span className="kn" lang="kn">{p.kn}</span><p>{p.short}</p><span className="pcat"><Ic n="places" />{w(p.taluk)}{p.far !== undefined ? `, ${farText(p.far)}` : p.km ? `, ${p.km} km` : ''}</span></div></article>
}
const Film = ({ x }) => { const w = useW(); return <article className="pc"><div className="pcimg"><Art id={x.scene} subject={x.id} /></div><div className="pctext"><h3><a href={'#story-' + x.id}>{soft(x.name)}</a></h3><span className="kn" lang="kn">{x.kn}</span><p>{x.short}</p><span className="pcat"><Ic n="cal" />{w(x.when.split(/[;,.]/)[0])}</span></div></article> }
function Rail({ items, children, label = 'Traditions' }) {
  const r = useRef(), [at, setAt] = useState(0), go = d => r.current.scrollBy({ left: d * r.current.clientWidth * .8, behavior: 'smooth' })
  return <div className="railbox"><div className="rail" ref={r} onScroll={e => setAt(e.target.scrollLeft < 8 ? 0 : e.target.scrollLeft > e.target.scrollWidth - e.target.clientWidth - 8 ? 2 : 1)} tabIndex={0} aria-label={label} onKeyDown={e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }}>{children || items.map(x => <Film key={x.id} x={x} />)}</div>
    <button className="rnav l" aria-label="Previous" disabled={!at} onClick={() => go(-1)}><Ic n="left" /></button><button className="rnav r" aria-label="Next" disabled={at === 2} onClick={() => go(1)}><Ic n="right" /></button></div>
}
// Filters people can use without reading: a round photo or a sign, with one or two words under it.
function Picks({ items, value, label, small }) {
  const w = useW(), r = useRef()
  useEffect(() => { const e = r.current, a = e.querySelector('[aria-current],[aria-pressed=true]'); if (a) e.scrollLeft = a.offsetLeft - e.clientWidth / 2 + a.clientWidth / 2 }, [value])
  return <nav className={'picks' + (small ? ' sm' : '')} aria-label={label} ref={r}>{items.map(x => { const on = value === x.id, inner = <><span className="pk" style={{ '--tone': x.tone || '#a5132c' }}>{x.pic && PHOTOS[x.pic]?.[0] ? <Pic p={PHOTOS[x.pic][0]} sizes="90px" /> : <Ic n={x.ic || 'places'} />}</span><b>{w(x.name)}</b>{x.sub ? <small>{w(x.sub)}</small> : null}</>
    return x.href ? <a key={x.id} href={x.href} aria-current={on ? 'page' : undefined}>{inner}</a> : <button type="button" key={x.id} aria-pressed={on} onClick={x.go}>{inner}</button> })}</nav>
}
const Finder = ({ q, setQ, hint, area, setArea, areas, all = 'All areas', children }) => { const w = useW(); return <div className="finder"><label className="fbox"><Ic n="find" /><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={w(hint)} aria-label={w(hint)} /></label>{areas ? <label className="fbox sel"><Ic n="places" /><select value={area} onChange={e => setArea(e.target.value)} aria-label={w('Area')}><option value="">{w(all)}</option>{areas.map(x => <option key={x} value={x}>{w(x)}</option>)}</select></label> : null}{children}</div> }

// The opening: a full-screen film of Udupi (public/film/udupi.mp4, and udupi-tall.mp4 for phones). To change it, replace those two files and this list.
// Each scene is SCENE seconds long; the link shows the place on screen.
const SCENE = 4, SCENES = [
  ['Malpe beach', '#place-malpe-beach', 'ಮಲ್ಪೆ ಕಡಲತೀರ', 'मालपे समुद्र तट'], ['The car festivals', '#story-rathotsava', 'ರಥೋತ್ಸವ', 'रथोत्सव'], ['Hulivesha, the tiger dance', '#story-hulivesha', 'ಹುಲಿವೇಷ', 'हुलिवेष'], ['Udupi Sri Krishna Matha', '#place-krishna-matha', 'ಉಡುಪಿ ಶ್ರೀಕೃಷ್ಣ ಮಠ', 'उडुपी श्रीकृष्ण मठ'],
  ['Malpe beach', '#place-malpe-beach', 'ಮಲ್ಪೆ ಕಡಲತೀರ', 'मालपे समुद्र तट'], ['Kambala, the buffalo race', '#story-kambala', 'ಕಂಬಳ', 'कंबला'], ['St Mary’s Islands', '#place-st-marys-island', 'ಸೇಂಟ್ ಮೇರಿಸ್ ದ್ವೀಪ', 'सेंट मेरीज़ द्वीप'], ['Yakshagana', '#story-yakshagana', 'ಯಕ್ಷಗಾನ', 'यक्षगान'],
  ['Kambala, the buffalo race', '#story-kambala', 'ಕಂಬಳ', 'कंबला'], ['Varanga lake temple', '#place-varanga', 'ವರಂಗ ಕೆರೆ ಬಸದಿ', 'वरंगा झील मंदिर'], ['Malpe beach', '#place-malpe-beach', 'ಮಲ್ಪೆ ಕಡಲತೀರ', 'मालपे समुद्र तट'], ['Kaup lighthouse', '#place-kaup-lighthouse', 'ಕಾಪು ದೀಪಸ್ತಂಭ', 'कापू प्रकाश स्तंभ'],
]
// The film at the top of the home page. It plays in YouTube's own player, silent at first, which brings the speaker and full-screen buttons.
// Nothing may lie over that player. To change the film, change the id here and in public/watch.html.
// It starts again at second 163, before the closing title.
const TOPFILM = 'VHqrgSQJBrI'
const skyUrl = (id, top) => window.Capacitor?.isNativePlatform?.() ? 'https://udupi.mahamayahomestays.cloud/watch.html?' + id + (top ? '&top' : '') : `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0${top ? '&mute=1&start=1&end=163&enablejsapi=1&origin=' + encodeURIComponent(location.origin) : ''}`
// Places that have no photo of their own yet show a short film instead. Add each id to the list in public/watch.html too.
const PLACEFILM = { 'vivekananda-statue': 'q1A9JHkGXyE', 'hanuman-kundapura': '8_RIgXPin78' }
function PlaceFilm({ id, name }) {
  const { toast } = use(), w = useW(), [on, set] = useState(false), v = PLACEFILM[id]
  if (!v || PREVIEW || PHOTOS[id]?.length) return null
  return <div className="sky pfilm">{on ? <iframe src={skyUrl(v)} title={name} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> : <button type="button" onClick={() => navigator.onLine === false ? toast('Connect to the internet to watch the film.') : set(true)} aria-label={w('Watch the film')}><img src={`https://i.ytimg.com/vi/${v}/hqdefault.jpg`} alt={name} onError={e => { e.currentTarget.style.visibility = 'hidden' }} /><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg></i></button>}</div>
}
// Without internet, on a data saver, or for people who switch moving pictures off, our own film inside the app shows instead.
const topOk = () => REAL && !PREVIEW && navigator.onLine !== false && !navigator.connection?.saveData && !calm()
const YT = 'https://www.youtube-nocookie.com'
// Asks the player to tell us when the film ends, and plays it again.
const again4 = frame => {
  const say = o => frame.contentWindow?.postMessage(JSON.stringify(o), YT), hi = () => say({ event: 'listening', id: 1 })
  const on = e => { if (e.origin !== YT || e.source !== frame.contentWindow) return; let d; try { d = JSON.parse(e.data) } catch { return } if (d?.info?.playerState === 0) { say({ event: 'command', func: 'seekTo', args: [1, true] }); say({ event: 'command', func: 'playVideo', args: [] }) } }
  frame.addEventListener('load', hi); addEventListener('message', on); return () => { frame.removeEventListener('load', hi); removeEventListener('message', on) }
}
function TopFilm() {
  const { lang } = use(), w = useW(), native = window.Capacitor?.isNativePlatform?.(), [ok, setOk] = useState(topOk), [away, setAway] = useState(false)
  useEffect(() => { const off = () => setOk(false), hide = () => { if (native) setAway(document.hidden) }; addEventListener('offline', off); document.addEventListener('visibilitychange', hide); return () => { removeEventListener('offline', off); document.removeEventListener('visibilitychange', hide) } }, [])
  const box = useRef(); useEffect(() => { const f = box.current?.querySelector('iframe'); return f && !native ? again4(f) : undefined }, [ok, away])
  if (!ok) return <FilmHero />
  return <section className="topfilm"><div className="topbox" ref={box}>{away ? null : <iframe src={skyUrl(TOPFILM, true)} title={w('A film of Udupi')} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}</div>
    <div className="wrap toptext"><h1>{BRAND[lang][0]}</h1><p>{say('Temples, beaches and living traditions', lang)}</p></div></section>
}
function FilmHero() {
  const { lang } = use(), v = useRef(), [i, set] = useState(0), [tall] = useState(() => innerWidth < innerHeight), k = lang === 'kn' ? 2 : lang === 'hi' ? 3 : 0, f = './film/udupi' + (tall ? '-tall' : '')
  useEffect(() => {
    const x = v.current; x.muted = true; const go = () => { if (!document.hidden && x.paused) x.play().catch(() => {}) }
    // Some phones hold a film back to save battery; the first touch, or coming back to the page, starts it.
    go(); const ev = ['pointerdown', 'touchend', 'scroll']; ev.forEach(e => addEventListener(e, go, { passive: true })); document.addEventListener('visibilitychange', go)
    return () => { ev.forEach(e => removeEventListener(e, go)); document.removeEventListener('visibilitychange', go) }
  }, [])
  const c = SCENES[i]
  return <section className="film0" aria-label="A film of Udupi"><video ref={v} src={f + '.mp4'} poster={f + '.webp'} autoPlay muted loop playsInline preload="auto" disablePictureInPicture onTimeUpdate={e => { const n = Math.floor((e.currentTarget.currentTime + .4) / SCENE) % SCENES.length; if (n !== i) set(n) }} />
    <div className="showtext"><div className="wrap"><h1>{BRAND[lang][0]}</h1><p className="oline">{say('Temples, beaches and living traditions', lang)}</p><a className="osee" href={c[1]}><Ic n="places" />{c[k]}</a></div></div></section>
}
// The top of every page: up to three bright photos that change quietly, with the page name below them on white.
const HEADPIC = { nearme: ['hero:7'], places: ['hero:3', 'hero:6', 'hero:8'], stories: ['hero:4', 'hero:10', 'bhuta-kola'], events: ['hero:1', 'hero:2', 'rathotsava'], food: ['food-temple', 'food-dosa', 'food-thali'], travel: ['hero:7', 'hasta-shilpa', 'play-para'], plan: ['hero:7', 'hero:3', 'hero:5'], trips: ['hero:8'], help: ['hero:0'], saved: ['hero:6'], login: ['hero:5'], kambala: ['hero:2', 'hero:11'] }
const picOf = s => { const [k, n] = s.split(':'); return PHOTOS[k]?.[n || 0] }
// The top of every page: the name on one side and up to three whole photos that change by themselves on the other.
function Banner({ id, title, sub, back, children }) {
  const l = (HEADPIC[id] || []).map(picOf).filter(Boolean), [i, set] = useState(0), { t } = use(), n = l.length
  const go = async m => { await ready(l[m]); set(m) }
  useEffect(() => { if (n < 2) return; let on = true; const x = setInterval(async () => { if (document.hidden) return; const m = (i + 1) % n; await ready(l[m]); if (on) set(m) }, 5000); return () => { on = false; clearInterval(x) } }, [i])
  return <header className="ban"><div className="wrap"><div className="bantext">{back ? <a className="crumb2" href={back}><Ic n="left" />{t('back')}</a> : null}<h1>{title}</h1>{sub ? <p>{sub}</p> : null}{children}</div>
    <div className="bpics">{l.map((p, m) => <div key={p.src} className={m === i ? 'on' : ''}><Pic p={p} sizes="(max-width:680px) 100vw, 640px" eager={!m} alt={m === i ? p.alt : ''} /></div>)}{n > 1 ? <div className="sdots">{l.map((p, m) => <button type="button" key={p.src} aria-label={`Photo ${m + 1}`} aria-current={m === i ? 'true' : undefined} onClick={() => go(m)}><i /></button>)}</div> : null}</div></div></header>
}
// Short real films, silent, that play only while they are on the screen.
const FILMS = [
  { id: 'kaup', at: 'kaup-lighthouse', href: '#place-kaup-lighthouse', name: 'Kaup beach from the lighthouse', by: 'Subhashish Panigrahi', licence: 'CC BY-SA 3.0', source: 'https://commons.wikimedia.org/wiki/File:Kapu_beach.webm' },
  { id: 'hulivesha', at: 'hulivesha', href: '#story-hulivesha', name: 'Hulivesha, the tiger dance', by: 'Pavanaja', licence: 'CC BY-SA 4.0', source: 'https://commons.wikimedia.org/wiki/File:Hulivesha_Video_01.webm' },
  { id: 'islands', at: 'st-marys-island', href: '#place-st-marys-island', name: 'St Mary’s Islands', by: 'Subhashish Panigrahi', licence: 'CC BY-SA 3.0', source: 'https://commons.wikimedia.org/wiki/File:St.Mary_Island,_Malpe_beach,_Malpe,_Karnataka.webmhd.webm' },
  { id: 'kambala', at: 'kambala', href: '#story-kambala', name: 'Buffaloes in a village field', by: 'Bharathesha Alasandemajaualu', licence: 'CC BY-SA 4.0', source: 'https://commons.wikimedia.org/wiki/File:Kori_Kambala.webm' },
]
// Short real films with their own sound. Phones and browsers start films silent, so one tap turns the sound on; only one film sounds at a time.
function Clip({ f, children }) {
  const v = useRef(), w = useW(), [loud, setLoud] = useState(false)
  useEffect(() => { const o = new IntersectionObserver(e => { if (PREVIEW) return; if (!e.at(-1).isIntersecting) v.current?.pause(); else if (!calm()) v.current?.play().catch(() => {}) }, { threshold: .4 }); o.observe(v.current); const quiet = e => { if (e.detail !== f.id) setLoud(false) }; addEventListener('udupi-sound', quiet); return () => { o.disconnect(); removeEventListener('udupi-sound', quiet) } }, [])
  useEffect(() => { if (v.current) v.current.muted = !loud }, [loud])
  const tap = () => { const on = !loud; setLoud(on); if (on) { dispatchEvent(new CustomEvent('udupi-sound', { detail: f.id })); v.current.muted = false; v.current.play().catch(() => {}) } }
  return <div className="clip"><video ref={v} src={PREVIEW ? undefined : `./film/${f.id}.mp4`} poster={`./film/${f.id}.webp`} muted loop playsInline preload="none" controls={calm()} aria-label={f.name} /><button type="button" className="snd" aria-pressed={loud} onClick={tap}><Ic n={loud ? 'sound' : 'mute'} />{w(loud ? 'Sound on' : 'Tap for sound')}</button>{children}</div>
}
const Motion = () => { const w = useW(); return <section className="sec tint"><div className="wrap"><Head title={w('See Udupi in motion')} sub={w('Short films from the coast.')} /></div><Rail label="Short films">{FILMS.map(f => <Clip key={f.id} f={f}><a href={f.href}><b>{f.name}</b><Ic n="right" /></a></Clip>)}</Rail></section> }

// A date field that says "Choose date" while it is empty and opens the calendar wherever it is tapped.
function DateBox({ value, box, ...p }) { const w = useW(); return <span className={value ? 'dt' : 'dt empty'}>{value ? null : <em aria-hidden="true">{w('Choose date')}</em>}<input type="date" ref={box} value={value} onClick={e => { try { e.currentTarget.showPicker?.() } catch { /* the usual keyboard entry still works */ } }} {...p} /></span> }
const MAXDAYS = 30, spanOf = (a, b) => Math.round((parse(b) - parse(a)) / 864e5) + 1
function TripBar() {
  const { t, openTrip } = use(), w = useW(), [q, setQ] = useState(''), [on, setOn] = useState(false), today = iso(new Date()), [date, setDate] = useState(() => addDays(today, 1)), [end, setEnd] = useState(''), box = useRef()
  useEffect(() => { const f = e => { if (!box.current?.contains(e.target)) setOn(false) }; document.addEventListener('pointerdown', f); return () => document.removeEventListener('pointerdown', f) }, [])
  const first = d => { const x = d || addDays(today, 1); setDate(x); if (end && (end < x || spanOf(x, end) > MAXDAYS)) setEnd('') }
  const go = e => { e.preventDefault(); store.set('ask', { start: date >= today ? date : today, days: end ? spanOf(date, end) : 0 }); openTrip(null); location.hash = 'plan'; scrollTo(0, 0) }
  return <div className="tripbar"><div className="wrap"><div className="tbar"><div className="tsearch" ref={box} onKeyDown={e => { if (e.key === 'Escape') setOn(false) }}><label className="tcell tfind"><Ic n="find" /><input id="find" type="search" autoComplete="off" value={q} onFocus={() => { if (innerWidth <= 980) scrollTo({ top: scrollY + box.current.getBoundingClientRect().top - 90, behavior: 'smooth' }); setOn(true) }} onChange={e => { setQ(e.target.value); setOn(true) }} placeholder={w('Find a place, temple or food')} aria-label={w('Find a place, temple or food')} /></label>{on ? <div className="drop"><Hits q={q} pick={() => { setOn(false); setQ('') }} /></div> : null}</div>
    <form className="twhen" onSubmit={go}><label className="tcell"><Ic n="cal" /><span><small>{w('Coming on')}</small><DateBox min={today} value={date} onChange={e => first(e.target.value)} /></span></label><label className="tcell"><Ic n="cal" /><span><small>{w('Going back on')}</small><DateBox min={date} max={addDays(date, MAXDAYS - 1)} value={end} onChange={e => setEnd(e.target.value)} /></span></label><button className="btn">{t('planTrip')}</button></form></div></div></div>
}
const QUICK = [['Beaches', 'beach', '#0b7fab', 'places-beach'], ['Temples', 'temple', '#d4561f', 'places-temple'], ['Waterfalls', 'falls', '#1f8a4c', 'places-nature'], ['Food', 'food', '#c2410c', 'food'], ['Festivals', 'cal', '#a5132c', 'events'], ['Hotels', 'bed', '#5b45b0', 'travel-stay'], ['Taxi and auto', 'taxi', '#b07a00', 'travel-drive'], ['Emergency', 'call', '#c81e1e', 'help']]
const Quick = () => { const w = useW(); return <section className="sec quick"><div className="wrap"><h2>{w('What are you looking for?')}</h2><nav className="qgrid" aria-label="Quick links">{QUICK.map(([n, ic, tone, h]) => <a key={n} href={'#' + h} style={{ '--tone': tone }}><span><Ic n={ic} /></span><b>{w(n)}</b></a>)}</nav><a className="nearbtn" href="#nearme"><span><Ic n="places" /></span><b>{w('Near me')}<small>{w('Places, petrol, toilets and food close to you.')}</small></b><Ic n="right" /></a></div></section> }
function Seasons() {
  const m = new Date().getMonth(), now = m >= 10 || m < 2 ? 0 : m < 5 ? 1 : m < 9 ? 2 : 3, [i, set] = useState(now), x = SEASONS[i], w = useW(), ic = { winter: 'star', summer: 'sun', rain: 'rain', after: 'falls' }
  return <section className="sec seasons"><div className="wrap"><Head title={w('Best places for each season')} sub={x.text} /><div className="stabs2" role="group" aria-label="Season">{SEASONS.map((y, n) => <button type="button" key={y.id} aria-pressed={n === i} onClick={() => set(n)}><Ic n={ic[y.id]} /><span><b>{w(y.name)}</b><small>{y.when}</small></span></button>)}</div></div>
    <Rail key={x.id} label={x.name}>{x.pick.map(id => <PlaceCard key={id} p={byId[id]} />)}</Rail></section>
}
function Today() {
  const { t, now: feed, events } = use(), w = useW(), x = feed.weather && Date.now() - Date.parse(feed.weather.at) < 6 * 36e5 ? feed.weather : null, e = upcoming(events)[0]
  const item = (ic, tone, k, b, d, href) => <a href={href} style={{ '--tone': tone }}><i><Ic n={ic} /></i><span><small>{w(k)}</small><b>{b}</b><small>{d}</small></span></a>
  return <section className="today" aria-label={t('today')}><div className="wrap"><div className="now3">{x ? item(x.rain > 50 ? 'rain' : 'sun', '#0b7fab', 'Weather in Udupi', `${x.t}°C`, `${x.rain}% chance of rain${x.wave ? `, waves to ${x.wave} m` : ''}`, '#place-malpe-beach') : null}{item('eye', '#d4561f', 'Sunset today', sunset(), 'Best from Kaup or Malpe Sea Walk', '#place-kaup-lighthouse')}{e ? item('cal', '#a5132c', isNow(e) ? 'On now' : 'Next event', soft(e.name), isNow(e) ? e.place : `${inDays(e.from)}, ${e.place}`, evHref(e)) : null}</div></div></section>
}

const evWhen = e => { const n = daysTo(e.from); return off(e) || (isNow(e) ? 'On now' : n < 1 ? 'Ended' : n === 1 ? 'Tomorrow' : `In ${n} days`) }
const EVNAME = { Kambala: 'Buffalo race', Event: 'Show or fair', Sport: 'Sport', Festival: 'Festival' }
function EventTile({ e }) {
  const p = EVPIC(e), on = isNow(e), w = useW()
  return <article className="pc evc"><div className="pcimg">{p ? <Pic p={p} /> : <span className="plainpic"><Ic n="cal" /></span>}<span className="evday2"><b>{parse(e.from).getDate()}</b>{nice(e.from, { month: 'short' })}</span><span className={'evtag2' + (on ? ' on' : '') + (off(e) ? ' off' : '')}>{w(evWhen(e))}</span></div>
    <div className="pctext"><span className="ekind">{w(EVNAME[evKind(e)])}</span><h3><a href={evHref(e)}>{soft(e.name)}</a></h3><span className="pcat"><Ic n="places" />{e.place}</span>{e.to ? <span className="pcat"><Ic n="cal" />{`Until ${nice(e.to, { day: 'numeric', month: 'short' })}`}</span> : null}</div></article>
}
const Events4Home = () => { const { events, t } = use(), w = useW(), l = upcoming(events).slice(0, 9); return l.length ? <section className="sec"><div className="wrap"><Head title={w('Festivals and events')} sub={w('What is on now and what comes next.')}><a className="link" href="#events">{t('seeAll')}</a></Head></div><Rail label="Festivals and events">{l.map(e => <EventTile key={e.id} e={e} />)}</Rail></section> : null }
const EVTYPES = [{ id: 'all', name: 'All events', pic: 'hulivesha' }, { id: 'festival', name: 'Festivals', pic: 'rathotsava' }, { id: 'kambala', name: 'Buffalo race', sub: 'Kambala', pic: 'kambala' }, { id: 'fair', name: 'Shows and fairs', pic: 'yakshagana' }, { id: 'sport', name: 'Sports', pic: 'ev-run' }]
const EVK = { Festival: 'festival', Kambala: 'kambala', Event: 'fair', Sport: 'sport' }
function Events({ sub }) {
  const { events, now: feed } = use(), w = useW(), kind = EVTYPES.some(x => x.id === sub) ? sub : 'all', [when, setWhen] = useState('any'), [q, setQ] = useState(''), d = iso(new Date()), sun = addDays(d, (7 - new Date().getDay()) % 7), mEnd = d.slice(0, 8) + '31', nm = iso(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1)).slice(0, 7)
  const span = { any: [d, '9999'], today: [d, d], week: [d, sun], month: [d, mEnd], next: [nm + '-01', nm + '-31'] }[when], every = upcoming(events)
  const l = every.filter(e => (kind === 'all' || EVK[evKind(e)] === kind) && e.from <= span[1] && (e.to || e.from) >= (when === 'any' ? '' : span[0]) && (!q || (e.name + ' ' + e.place).toLowerCase().includes(q.toLowerCase()))), now = l.filter(isNow), next = l.filter(e => !isNow(e)), months = [...new Set(next.map(e => e.from.slice(0, 7)))]
  return <><Banner id="events" title={w('Festivals and events')} sub={w('See what is happening in Udupi, day by day.')} /><div className="wrap page">
    <Picks label="Kind of event" value={kind} items={EVTYPES.map(x => ({ ...x, href: x.id === 'all' ? '#events' : '#events-' + x.id }))} />
    <div className="whens" role="group" aria-label="When">{[['any', 'Any day'], ['today', 'Today'], ['week', 'This week'], ['month', 'This month'], ['next', 'Next month']].map(([k, n]) => <button key={k} type="button" aria-pressed={when === k} onClick={() => setWhen(k)}>{w(n)}</button>)}</div>
    <Finder q={q} setQ={setQ} hint="Search a festival or village" />
    {kind === 'all' && when === 'any' && !q ? <Notices /> : null}<p className="count2" aria-live="polite">{l.length} {l.length === 1 ? 'event' : 'events'}</p>
    {now.length ? <section className="evsec"><h2>{w('On now')}</h2><div className="pcgrid">{now.map(e => <EventTile key={e.id} e={e} />)}</div></section> : null}
    {months.map(m => <section key={m} className="evsec"><h2>{nice(m + '-01', { month: 'long', year: 'numeric' })}</h2><div className="pcgrid">{next.filter(e => e.from.startsWith(m)).map(e => <EventTile key={e.id} e={e} />)}</div></section>)}
    {l.length ? null : <div className="none"><Ic n="cal" /><b>{w('Nothing on these days')}</b><p>Try another day or another kind of event.</p><button type="button" className="btn" onClick={() => { setWhen('any'); setQ(''); location.hash = 'events' }}>{w('Show all events')}</button></div>}
    {kind === 'kambala' || kind === 'all' ? <a className="wide" href="#kambala"><Pic p={PHOTOS.kambala?.[0]} sizes="(max-width:680px) 100vw, 400px" /><span><b>{w('All Kambala race dates')}</b><span>Where to watch, live video and how to stay safe.</span></span><Ic n="right" /></a> : null}
    {kind === 'all' && feed.news.length ? <section className="town"><Head title={w('Local news')} sub="From the newspapers of the coast." /><ul>{feed.news.slice(0, 8).map(n => <Out key={n.url} n={n} />)}</ul></section> : null}
    <Checked /><p className="small soft">Dates can move. Please confirm with the organisers before you travel.</p></div></>
}

function Home() {
  const { t } = use(), w = useW(), pick = ['panjurli', 'christmas', 'kambala', 'ramzan', 'rathotsava', 'mahamastaka', 'yakshagana', 'monti-fest', 'hulivesha', 'duff', 'nagamandala', 'mogaveera', 'vitlapindi', 'manasthambha']
  return <>{!REAL ? <Hero /> : PREVIEW ? <FilmHero /> : <TopFilm />}<TripBar /><Quick /><Today /><div className="wrap"><Notices /></div><Events4Home /><Seasons /><Motion />
    <section className="sec"><div className="wrap"><Head title={t('traditions')} sub={w('Festivals, dances and customs of the people of this coast.')}><a className="link" href="#stories">{t('seeAll')}</a></Head></div><Rail items={pick.map(i => TRADITIONS.find(x => x.id === i))} /></section>
    <BigEvent />
    <section className="sec"><div className="wrap"><Head title={w('Eat like Udupi')} sub={w('The town that gave its name to a kitchen.')}><a className="link" href="#food">{t('seeAll')}</a></Head><div className="four4">{TABLES.map(x => <TableTile key={x.id} x={x} />)}</div></div></section>
    <section className="sec tint"><div className="wrap"><Head title={w('Places by type')}><a className="link" href="#places">{t('seeAll')}</a></Head><Picks label="Places by type" items={PLACEPICKS.slice(1)} /></div></section>
    <section className="sec"><div className="wrap"><Head title={t('hidden')} sub={w('Beautiful places most visitors miss.')}><a className="link" href="#places-hidden">{t('seeAll')}</a></Head><div className="pcgrid">{['varanga', 'mekkekattu', 'barkur', 'kodi-bengre'].map(i => <PlaceCard key={i} p={byId[i]} />)}</div></div></section>
    <section className="sec"><div className="wrap"><div className="cta"><Pic p={PHOTOS.hero?.[3]} sizes="100vw" pos="50% 60%" /><div><h2>{w('Tell us your days. We make the plan.')}</h2><p>Timings, route on the map and the cost, for every day of your trip.</p><a className="btn" href="#plan"><Ic n="plan" />{t('planTrip')}</a></div></div></div></section>
    <section className="sec"><div className="wrap"><Head title={w('Stay, travel and guides')} sub={w('Call, WhatsApp or book directly.')}><a className="link" href="#travel">{t('seeAll')}</a></Head><Services /></div></section>
    <section className="sec"><div className="wrap"><Head title={t('nearby')} sub={w('Day trips near Udupi.')}><a className="link" href="#places-near">{t('seeAll')}</a></Head><div className="pcgrid">{['murudeshwar', 'agumbe', 'sringeri', 'mulki-surf'].map(i => <PlaceCard key={i} p={byId[i]} />)}</div></div></section><Stories4Home /></>
}
const PLACEPICKS = [{ id: 'all', name: 'All places', pic: 'st-marys-island' }, { id: 'beach', name: 'Beaches', pic: 'malpe-beach' }, { id: 'temple', name: 'Temples', pic: 'krishna-matha' }, { id: 'nature', name: 'Falls and forest', pic: 'jog' }, { id: 'view', name: 'Viewpoints', pic: 'end-point' }, { id: 'heritage', name: 'Heritage', pic: 'chaturmukha' }, { id: 'museum', name: 'Museums', pic: 'hasta-shilpa' }, { id: 'family', name: 'Family', pic: 'mannapalla' }, { id: 'hidden', name: 'Little known', pic: 'varanga' }, { id: 'near', name: 'Nearby districts', pic: 'murudeshwar' }].map(x => ({ ...x, href: x.id === 'all' ? '#places' : '#places-' + x.id }))
function Places({ sub }) {
  const { places, t } = use(), w = useW(), [taluk, setTaluk] = useState(''), [q, setQ] = useState(''), [map, setMap] = useState(false), cat = sub || 'all'
  const list = (cat === 'near' ? places.filter(p => p.cat === 'near') : places.filter(p => p.cat !== 'near')).filter(p => (cat === 'all' || cat === 'near' || (cat === 'hidden' ? p.hidden : p.cat === cat)) && (!taluk || p.taluk === taluk) && (!q || [p.name, p.kn, p.short, p.taluk].join(' ').toLowerCase().includes(q.toLowerCase())))
  return <><Banner id="places" title={w('Places to visit')} sub={w('Tap a picture to choose what you want to see.')} /><div className="wrap page"><Picks label="Kind of place" value={cat} items={PLACEPICKS} />
    <Finder q={q} setQ={setQ} hint="Search a place" area={taluk} setArea={setTaluk} areas={cat === 'near' ? null : TALUKS}>{cat !== 'near' ? <button type="button" className="btn line mapbtn" onClick={() => setMap(!map)}><Ic n={map ? 'eye' : 'map'} />{w(map ? 'Show pictures' : 'Show on map')}</button> : null}</Finder>
    <p className="count2" aria-live="polite">{list.length} {list.length === 1 ? 'place' : 'places'}</p>
    {!list.length ? <div className="none"><Ic n="places" /><b>{w('No place found')}</b><p>Try another name or area.</p><button type="button" className="btn" onClick={() => { setQ(''); setTaluk('') }}>{w('Show all places')}</button></div> : map && cat !== 'near' ? <><p className="maphint">{w('Tap a place in the list to see it on the map.')}</p><MapExplorer list={list} /></> : <div className="pcgrid">{list.map(p => <PlaceCard key={p.id} p={p} />)}</div>}
    {live ? <Nominate /> : null}</div></>
}
// What is close to the person. The position is used on the phone only; it is never sent to our server or saved.
const NEARKINDS = [['all', 'All places', 'places', '#0b7fab'], ['beach', 'Beaches', 'beach', '#0b7fab'], ['temple', 'Temples', 'temple', '#d4561f'], ['eat', 'Food', 'food', '#c2410c'], ['stay', 'Hotels', 'bed', '#5b45b0'], ['fuel', 'Petrol', 'fuel', '#334155'], ['wc', 'Toilets', 'wc', '#1f8a4c'], ['charge', 'EV charging', 'charge', '#1f8a4c'], ['hospital', 'Hospitals', 'hospital', '#c81e1e'], ['atm', 'ATM', 'atm', '#b07a00']]
const NEARWORD = { eat: 'restaurants', stay: 'hotels', fuel: 'petrol pump', wc: 'public toilet', charge: 'EV charging station', hospital: 'hospital', atm: 'ATM' }
function NearMe() {
  const { places, businesses } = use(), w = useW(), [at, setAt] = useState(null), [state, setState] = useState(''), [kind, setKind] = useState('all'), [max, setMax] = useState(10), alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  const find = () => {
    if (!navigator.geolocation) return setState('no'); setState('wait')
    const got = p => { if (!alive.current) return; const me = { lat: p.coords.latitude, lng: p.coords.longitude }, d = km(BASES.Udupi, me); setMax(10); if (d > 200) { setAt({ ...BASES.Udupi, town: 'Udupi' }); setState('far') } else { setAt(me); setState('ok') } }
    const fail = e => { if (alive.current) setState(e.code === 1 ? 'denied' : 'no') }
    // A quick rough position first; phones indoors often never get the exact one.
    navigator.geolocation.getCurrentPosition(got, e => e.code === 1 ? fail(e) : navigator.geolocation.getCurrentPosition(got, fail, { enableHighAccuracy: true, timeout: 20000, maximumAge: 6e5 }), { enableHighAccuracy: false, timeout: 9000, maximumAge: 3e5 })
  }
  const town = n => { if (!n) return; setAt({ ...BASES[n], town: n }); setState('ok'); setMax(10) }
  const sort = l => l.filter(x => Number.isFinite(x.lat) && Number.isFinite(x.lng)).map(x => ({ ...x, far: km(at, x) })).sort((a, b) => a.far - b.far)
  const isPlace = ['all', 'beach', 'temple'].includes(kind), spots = kind === 'fuel' ? FUEL : kind === 'wc' ? TOILETS : null
  const list = !at ? [] : isPlace ? sort(places.filter(p => !p.noplan && (kind === 'all' || p.cat === kind))) : spots ? sort(spots.map(([lat, lng, name]) => ({ lat, lng, name }))).filter(x => x.far < 40) : kind === 'eat' || kind === 'stay' ? sort([...fromLive(businesses), ...DIRECTORY].filter(b => b.group === 'stay' && (b.type === 'food') === (kind === 'eat'))) : []
  const word = NEARWORD[kind], find2 = word ? maps(word + (at?.town ? ' near ' + at.town + ', Karnataka' : ' near me')) : '', shown = list.slice(0, max)
  return <><Banner id="nearme" title={w('Near me')} sub={w('Places, petrol, toilets and food close to you.')} /><div className="wrap page">
    <div className="nearask">{state === 'wait' ? <p role="status">{w('Finding where you are')}…</p> : <button type="button" className="btn" onClick={find}><Ic n="places" />{w(at && !at.town ? 'Find me again' : 'Use my location')}</button>}<label><span>{w('or choose a town')}</span><select value={at?.town || ''} onChange={e => town(e.target.value)}><option value="">{w('Choose a town')}</option>{Object.keys(BASES).map(n => <option key={n} value={n}>{w(n)}</option>)}</select></label></div>
    {state === 'denied' ? <p className="nearnote" role="alert">{w('Location is off for this app. Allow it in your phone settings, or choose a town.')}</p> : state === 'no' ? <p className="nearnote" role="alert">{w('Your location could not be found. Turn on location, or choose a town.')}</p> : state === 'far' ? <p className="nearnote" role="status">{w('You are far from Udupi now, so this shows places near Udupi city.')}</p> : null}
    {!at ? <p className="small soft">{w('Your location stays on your phone. We do not save it.')}</p> : <><Picks small label="What do you need" value={kind} items={NEARKINDS.map(([id, name, ic, tone]) => ({ id, name, ic, tone, go: () => { setKind(id); setMax(10) } }))} />
      {isPlace ? <div className="pcgrid">{shown.map(p => <PlaceCard key={p.id} p={p} />)}</div> : spots ? <section className="otw nearl"><ul>{shown.map(x => <li key={x.lat + ',' + x.lng}><Ic n={kind} /><span><b>{kind === 'fuel' ? (x.name ? x.name + ' petrol pump' : 'Petrol pump') : x.name || 'Public toilet'}</b><small>{farText(x.far)}</small></span><a className="mini" href={`https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${x.lat},${x.lng}`} target="_blank" rel="noreferrer">{w('Directions')}</a></li>)}</ul></section> : shown.length ? <ul className="bizgrid">{shown.map(b => <Biz key={b.id} b={b} />)}</ul> : null}
      {list.length > max ? <p className="more"><button type="button" className="btn line" onClick={() => setMax(max + 10)}>{w('Show more')}</button></p> : null}
      {word && !list.length ? <p className="nearnote">{w('Google Maps shows the ones closest to you.')}</p> : null}
      {word ? <p className="more"><a className="btn" href={find2} target="_blank" rel="noreferrer"><Ic n="map" />{w('Search on Google Maps')}</a></p> : null}</>}</div></>
}
// All photos of a page side by side, each one whole; a tap opens the full screen.
function Gallery({ id, name, first }) {
  const own = PHOTOS[id] || [], l = first && !own.some(p => p.src === first.src) ? [first, ...own] : first ? [first, ...own.filter(p => p.src !== first.src)] : own, w = useW(), [at, set] = useState(-1), [side, setSide] = useState(0), r = useRef(), d = useRef(), open = at > -1, go = k => set((at + k + l.length) % l.length)
  const look2 = () => { const e = r.current; if (e) setSide(e.scrollWidth - e.clientWidth < 8 ? 3 : e.scrollLeft < 8 ? 0 : e.scrollLeft + e.clientWidth > e.scrollWidth - 8 ? 2 : 1) }, slide = k => r.current.scrollBy({ left: k * r.current.clientWidth * .75, behavior: 'smooth' })
  useEffect(() => { look2(); addEventListener('resize', look2); return () => removeEventListener('resize', look2) }, [])
  useEffect(() => { if (open) d.current?.showModal(); const f = () => d.current?.close(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [open])
  if (!l.length) return null
  return <><div className="gal"><div className="galrow" ref={r} tabIndex={0} aria-label={`Photos of ${name}`} onScroll={look2}>{l.map((p, i) => <button type="button" key={p.src} style={{ '--ar': (p.w || 3) / (p.h || 2) }} onClick={() => set(i)} aria-label={`Open photo ${i + 1} of ${l.length}: ${p.alt}`}><Pic p={p} sizes="(max-width:680px) 100vw, 800px" eager={i < 2} alt={p.alt} /></button>)}</div>
    {side < 3 ? <><button className="rnav l" aria-label={w('Previous')} disabled={!side} onClick={() => slide(-1)}><Ic n="left" /></button><button className="rnav r" aria-label={w('Next')} disabled={side === 2} onClick={() => slide(1)}><Ic n="right" /></button></> : null}{l.length > 1 ? <button type="button" className="galn" onClick={() => set(0)}><Ic n="eye" />{w('See all photos')} ({l.length})</button> : null}</div>
    {open ? <dialog className="viewer" ref={d} onClose={() => set(-1)} onClick={e => e.target === d.current && d.current.close()} onKeyDown={e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }} aria-label={`Photos of ${name}`}><img src={l[at].src} alt={l[at].alt} /><div className="vbar"><button className="round" aria-label="Previous photo" onClick={() => go(-1)}><Ic n="left" /></button><p><b>{l[at].alt}</b><span>{at + 1} of {l.length}. Photo: {l[at].by}, {l[at].licence}</span></p><button className="round" aria-label="Next photo" onClick={() => go(1)}><Ic n="right" /></button></div><button className="round vx" aria-label="Close" onClick={() => d.current.close()}><Ic n="x" /></button></dialog> : null}</>
}
// Reads the page aloud, for people who would rather listen. Hidden where the phone has no voice.
function Listen({ text }) {
  const [on, set] = useState(false), w = useW(), ok = 'speechSynthesis' in window
  useEffect(() => () => { if (ok) speechSynthesis.cancel() }, [])
  if (!ok) return null
  const go = () => { speechSynthesis.cancel(); if (on) return set(false); const l = text.filter(Boolean).join('. ').match(/[^.!?]+[.!?]*/g) || []; l.forEach((s, i) => { const u = new SpeechSynthesisUtterance(s.trim()); u.lang = 'en-IN'; u.rate = .92; if (i === l.length - 1) u.onend = () => set(false); u.onerror = () => set(false); speechSynthesis.speak(u) }); set(true) }
  return <button type="button" className="btn line listen" aria-pressed={on} onClick={go}><Ic n={on ? 'x' : 'sound'} />{w(on ? 'Stop' : 'Listen')}</button>
}
// One layout for every place, tradition and event, so nothing moves around between pages.
function Page({ back, id, name, kn, lead, note, first, about, listTitle, list, visitTitle, visit, weather, wname, acts, map, open, more, after, alert }) {
  const s = STORIES[id], links = id ? learn(id, name.split(',')[0]) : [], { t } = use(), w = useW(), film = FILMS.find(f => f.at === id)
  return <article className="dp"><div className="galbox"><Gallery key={id + name} id={id} name={name} first={first} /><PlaceFilm key={'f' + id} id={id} name={name} /><a className="crumb2" href={back}><Ic n="left" />{t('back')}</a></div><div className="wrap"><header className="dphead"><div className="kn" lang="kn">{kn}</div><h1>{soft(name)}</h1><p className="lead">{lead}</p>{note ? <p className="pnote">Photo: {note}</p> : null}<div className="dpacts">{acts}<Listen text={[name, lead, ...about, ...(list || []), s?.tale]} /></div></header>
    <div className="dpbody"><div className="main">{alert}
      <section className="sect"><h2>{w(visitTitle)}</h2><dl className="info">{visit.filter(v => v && v[2]).map(([ic, k, v]) => <div key={k} className={String(v).length > 70 ? 'long' : ''}><span><Ic n={ic} /></span><dt>{w(k)}</dt><dd>{v}</dd></div>)}</dl></section>
      <section className="sect"><h2>{w('About')}</h2>{about.filter(Boolean).map(a => <p key={a} className="tell">{a}</p>)}</section>
      {list?.length ? <section className="sect"><h2>{w(listTitle)}</h2><ul className="ticks">{list.map(a => <li key={a}><Ic n="check" />{a}</li>)}</ul></section> : null}
      {film ? <section className="sect"><h2>{w('Watch')}</h2><Clip f={film} /></section> : null}
      {s?.tale ? <section className="tale"><span className="tic"><Ic n="book" /></span><div><h2>{w('The story people tell')}</h2><p>{s.tale}</p></div></section> : null}
      {s?.facts?.length ? <section className="sect"><h2>{w('Did you know?')}</h2><ul className="know">{s.facts.map(f => <li key={f}><span><Ic n="bulb" /></span><p>{f}</p></li>)}</ul></section> : null}
      {links.length ? <section className="sect"><h2>{w('Learn more')}</h2><ul className="learn">{links.map(([n, u]) => { const yt = /youtube/.test(u), wk = /wikipedia/.test(u); return <li key={u + n}><a href={u} target="_blank" rel="noreferrer"><span className={yt ? 'yt' : ''}><Ic n={yt ? 'play' : wk ? 'book' : 'office'} /></span><span><b>{yt ? w('Watch videos') : n}</b><small>{yt ? 'YouTube' : wk ? 'Wikipedia' : u.split('/')[2].replace('www.', '')}</small></span><Ic n="right" /></a></li> })}</ul></section> : null}</div>
    <aside className="side">{weather ? <Weather p={weather} name={wname} /> : null}{map ? <GoogleMap src={map} open={open} title={`Google map of ${name}`} /> : null}{more}</aside></div></div><div className="after">{after}</div></article>
}
const Stories4Home = () => {
  const w = useW(), pick = ['krishna-matha', 'panjurli', 'kollur', 'nagamandala', 'st-marys-island', 'bobbarya', 'balindra', 'mahamastaka', 'chaturmukha', 'attur', 'barkur'], n = Math.floor(Date.now() / 864e5) % pick.length, l = [...pick.slice(n), ...pick.slice(0, n)]
  return <section className="sec tint"><div className="wrap"><Head title={w('Stories of Udupi')} sub={w('Old legends and little-known facts.')} /></div><Rail label="Stories of Udupi">{l.map(id => <StoryCard key={id} id={id} />)}</Rail></section>
}
const STORYPICKS = [{ id: 'all', name: 'All', pic: 'hulivesha' }, { id: 'festival', name: 'Festivals', pic: 'rathotsava' }, { id: 'daiva', name: 'Daiva and Naga', pic: 'bhuta-kola' }, { id: 'stage', name: 'Dance and stage', pic: 'yakshagana' }, { id: 'village', name: 'Life and customs', pic: 'mogaveera' }, { id: 'craft', name: 'Made in Udupi', pic: 'udupi-saree' }]
function Stories({ sub }) {
  const { t } = use(), w = useW(), g = STORYPICKS.some(x => x.id === sub) ? sub : 'all', [q, setQ] = useState(''), l = MIXED.filter(x => (g === 'all' || x.group === g) && (!q || [x.name, x.kn, x.short].join(' ').toLowerCase().includes(q.toLowerCase())))
  return <><Banner id="stories" title={t('stories')} sub={w('Festivals, dances and customs. See when they happen and how to join.')} /><div className="wrap page"><Picks label="Kind of tradition" value={g} items={STORYPICKS.map(x => ({ ...x, href: x.id === 'all' ? '#stories' : '#stories-' + x.id }))} /><Finder q={q} setQ={setQ} hint="Search a festival, dance or custom" /><p className="count2" aria-live="polite">{l.length} {l.length === 1 ? 'tradition' : 'traditions'}</p>
    {l.length ? <div className="pcgrid">{l.map(x => <Film key={x.id} x={x} />)}</div> : <div className="none"><Ic n="stories" /><b>{w('Nothing found')}</b><button type="button" className="btn" onClick={() => setQ('')}>{w('Show all')}</button></div>}</div></>
}

// Six plain boxes first; the rest wait under More choices.
const WANTS = [['likes', 'beach', 'Beaches', 'beach'], ['worship', 'temple', 'Temples', 'temple'], ['likes', 'nature', 'Waterfalls', 'falls'], ['likes', 'heritage', 'Heritage', 'stories'], ['likes', 'view', 'Viewpoints', 'eye'], ['likes', 'museum', 'Museums', 'museum']]
const WANTS2 = [['likes', 'hidden', 'Little known places'], ...WORSHIP.filter(x => x[0] !== 'temple').map(x => ['worship', x[0], x[1]])]
function TripForm({ o, set, done, cancel }) {
  const w = useW(), up = (k, v) => set({ ...o, [k]: v }), holy = picked(o), flip = (k, id) => { const l = k === 'worship' ? holy : o.likes; up(k, l.includes(id) ? l.filter(x => x !== id) : [...l, id]) }, today = iso(new Date()), [ask, setAsk] = useState(false), back = useRef()
  const end = o.days ? addDays(o.start, o.days - 1) : '', short = { day: 'numeric', month: 'short' }, mine = (o.wants || []).map(x => [x, o.extra?.[x.id]]).filter(x => x[1])
  const want = ([k, id, x, ic]) => <button type="button" key={id} aria-pressed={(k === 'worship' ? holy : o.likes).includes(id)} onClick={() => flip(k, id)}>{ic ? <Ic n={ic} /> : null}<span>{w(x)}</span></button>
  const go = e => { e.preventDefault(); if (!o.days) { setAsk(true); back.current.focus(); return } done() }
  return <form className="ask2" onSubmit={go} noValidate>
    {mine.map(([x, y]) => { const inside = x.date >= o.start && x.date <= (end || o.start); return <section key={x.id} className="wantcard"><Thumb p={y} /><div><h2>{y.name}</h2><p>{inside ? `In your plan on ${nice(x.date, { weekday: 'long', day: 'numeric', month: 'long' })}` : `This is on ${nice(x.date, short)}, outside your dates`}</p><p className="small">{y.short}</p></div><button type="button" className="btn line" onClick={() => set({ ...o, wants: o.wants.filter(z => z.id !== x.id) })}>Remove</button></section> })}
    <section className="tcard3"><div className="f4"><label className="field">{w('Coming on')}<DateBox id="p-start" min={today} value={o.start} onChange={e => e.target.value && up('start', e.target.value)} /></label>
      <label className="field">{w('Going back on')}<DateBox id="p-end" box={back} min={o.start} max={addDays(o.start, MAXDAYS - 1)} value={end} aria-invalid={ask && !o.days} onChange={e => { const n = e.target.value ? spanOf(o.start, e.target.value) : 0; up('days', n >= 1 && n <= MAXDAYS ? n : 0); setAsk(false) }} /></label>
      <Step label={w('People')} v={o.people} set={v => up('people', v)} min={1} max={16} />
      <label className="field">{w('Staying in')}<select id="p-base" value={o.base} onChange={e => up('base', e.target.value)}>{Object.keys(BASES).map(x => <option key={x}>{x}</option>)}</select></label></div>
      {ask && !o.days ? <p className="err" role="alert">{w('Please choose the day you will go back.')}</p> : null}
      <div className="field"><span>{w('What do you like to see?')} <small>{w('You can leave this empty.')}</small></span><div className="likes six">{WANTS.map(want)}</div></div>
      <details open={!!cancel}><summary>{w('More choices')}</summary><div className="f4 f3"><label className="field">{w('Travel by')}<select id="p-ride" value={o.ride} onChange={e => up('ride', e.target.value)}>{RIDES.map(r => <option key={r.id} value={r.id}>{r.name}, {rs(r.perDay)} a day</option>)}</select></label>
        <label className="field">{w('Hotel for one night')}<select id="p-level" value={o.level} onChange={e => up('level', e.target.value)}>{LEVELS.map(([id, x]) => <option key={id} value={id}>{w(x)}, {rs(STAY_COST[id])}</option>)}</select></label>
        <label className="field">{w('Each day')}<select id="p-pace" value={o.pace} onChange={e => up('pace', e.target.value)}>{PACES.map(([id, x, y]) => <option key={id} value={id}>{x}, {y}</option>)}</select></label></div>
        <div className="field"><span>{w('Also show')}</span><div className="likes">{WANTS2.map(want)}</div>{holy.includes('mosque') && !o.nearby ? <p className="small soft">The oldest mosque and the Ullal dargah are in Mangaluru. Choose “Places outside the district” under More choices to include them.</p> : null}</div>
        <div className="ticks3">{[['elders', 'With elders'], ['kids', 'With children'], ['nearby', 'Places outside the district']].map(([k, x]) => <label key={k} className="check"><input type="checkbox" id={'p-' + k} checked={!!o[k]} onChange={e => up(k, e.target.checked)} />{w(x)}</label>)}</div></details>
      <div className="goline"><p>{o.days ? <><b>{dayz(o.days)}</b> {`from ${nice(o.start, short)}${o.days > 1 ? ` to ${nice(end, short)}` : ''}`}</> : null}</p>{cancel ? <button type="button" className="btn line" onClick={cancel}>{w('Keep the old plan')}</button> : null}<button className="btn">{w(cancel ? 'Update my plan' : 'Create my plan')}</button></div></section></form>
}
const GoTile = ({ g }) => { const w = useW(); return <a className="pc simple" href={'#travel-' + g.id}><div className="pcimg"><Pic p={PHOTOS[g.cover]?.[0]} /></div><div className="pctext"><h3>{w(g.name)}</h3><span className="kn" lang="kn">{g.kn}</span></div></a> }
const Services = () => <div className="four4">{GROUPS_GO.map(g => <GoTile key={g.id} g={g} />)}</div>
const TableTile = ({ x }) => { const w = useW(); return <a className="pc simple" href={'#food-' + x.id}><div className="pcimg"><Pic p={shot(x.cover)} /></div><div className="pctext"><h3>{w(x.name)}</h3><span className="pcat"><Ic n="clock" />{x.when}</span></div></a> }
const GOTONE = { stay: '#5b45b0', drive: '#b07a00', play: '#0b7fab', guide: '#1f8a4c' }
function Travel({ sub }) {
  const { businesses, ask } = use(), w = useW(), g = GROUPS_GO.find(x => x.id === sub) || GROUPS_GO[0], [type, setType] = useState('all'), [taluk, setTaluk] = useState(''), [q, setQ] = useState(''), [max, setMax] = useState(12), top = useRef()
  const all = useMemo(() => [...fromLive(businesses), ...DIRECTORY], [businesses, DIRECTORY.length]), mine = all.filter(b => b.group === g.id), words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const hits = mine.filter(b => (type === 'all' || b.type === type) && (!taluk || b.taluk === taluk) && words.every(w => (b.name + ' ' + b.area + ' ' + b.about).toLowerCase().includes(w)))
  // On "All", take turns between kinds so homestays do not push everything else off the page.
  const list = type !== 'all' ? hits : (() => { const by = g.types.map(([k]) => hits.filter(b => b.type === k)), out = []; for (let i = 0; out.length < hits.length; i++) by.forEach(l => l[i] && out.push(l[i])); return out })()
  const pick = v => { setType(v); setMax(12) }, rides = { taxi: 'taxi', selfdrive: 'selfdrive', bike: 'bike', auto: 'auto' }
  useEffect(() => { if (sub) requestAnimationFrame(() => top.current?.scrollIntoView({ block: 'start' })) }, [])
  return <><Banner id="travel" title={w('Stay and travel')} sub={w('Hotels, taxis, fun and guides. Call or WhatsApp them directly.')} /><div className="wrap page" ref={top} style={{ scrollMarginTop: 70 }}>
    <Picks label="What do you need" value={g.id} items={GROUPS_GO.map(x => ({ id: x.id, name: x.name, pic: x.id === 'play' ? 'saligrama-kayak' : x.cover, href: '#travel-' + x.id }))} />
    <Picks small label="Kind" value={type} items={[{ id: 'all', name: 'All', ic: 'check', tone: GOTONE[g.id], go: () => pick('all') }, ...g.types.map(([k, n]) => ({ id: k, name: n, ic: k, tone: GOTONE[g.id], go: () => pick(k) }))]} />
    <Finder q={q} setQ={v => { setQ(v); setMax(12) }} hint="Search a name or village" area={taluk} setArea={v => { setTaluk(v); setMax(12) }} areas={TALUK_GO} />
    {g.id === 'drive' ? <section className="fares" aria-label="What rides usually cost"><h3>{w('Usual prices for one day')}</h3><ul>{RIDES.filter(r => type === 'all' || rides[type] === r.id).map(r => <li key={r.id}><Ic n={RIDEIC[r.id]} /><span>{r.name}</span><b>{rs(r.perDay)}</b></li>)}</ul></section> : null}
    <p className="count2" aria-live="polite">{hits.length} {hits.length === 1 ? 'result' : 'results'}{g.id === 'drive' ? '. Prices are a guide; agree yours before you start.' : ''}</p>
    {list.length ? <ul className="bizgrid">{list.slice(0, max).map(b => <Biz key={b.id} b={b} />)}</ul> : <div className="none"><Ic n="find" /><b>{w('Nothing found')}</b><p>Try another area or clear the search.</p><a className="btn" href={maps((type === 'all' ? g.name : g.types.find(x => x[0] === type)[1]) + ' ' + (q || taluk || 'Udupi'))} target="_blank" rel="noreferrer">Search on Google Maps</a></div>}
    {list.length > max ? <div className="more"><button className="btn line" onClick={() => setMax(max + 24)}>Show more ({list.length - max} left)</button></div> : null}
    {live ? <div className="askband"><div><h2>Can’t decide?</h2><p>Tell us your dates once and let local partners reply with a price.</p></div><button className="btn tur" onClick={() => ask({ stay: 'stay', drive: type === 'bike' || type === 'selfdrive' ? type : 'taxi', play: 'boat', guide: 'guide' }[g.id])}>Send one request</button></div> : null}
    <section className="evsec"><h2>{w('Places to visit')}</h2><Picks label="Places to visit" items={PLACEPICKS} /></section>
    <section className="reach"><h2>{w('How to reach Udupi')}</h2><ul className="ways">{REACH.map(r => <li key={r.id}><span className="bic"><Ic n={r.id} /></span><h3>{r.name}</h3><p className="soft">{r.text}</p><a className="btn line" href={r.link[1]} target="_blank" rel="noreferrer">{r.link[0]}</a></li>)}</ul></section></div></>
}
const FOODPICKS = [{ id: 'all', name: 'All food', pic: 'food-dosa', href: '#food' }, ...TABLES.map(x => ({ id: x.id, name: x.name, pic: x.cover, href: '#food-' + x.id }))]
function Food({ sub }) {
  const w = useW(), g = TABLES.find(x => x.id === sub), [f, set] = useState('all'), okay = k => f === 'all' || (f === 'non-veg' ? k !== 'veg' : k === f), [open, setOpen] = useState(null), l = FOOD.filter(x => (!g || x[4] === g.id) && okay(x[3])), kitchens = DIRECTORY.filter(b => b.type === 'food' && (f === 'all' || b.diet === (f === 'veg' ? 'veg' : 'nonveg')))
  return <><Banner id="food" title={w('Food of Udupi')} sub={w('Tap a dish to know about it and where to eat it.')} /><div className="wrap page"><Picks label="Kind of food" value={g?.id || 'all'} items={FOODPICKS} />
    <div className="diets" role="group" aria-label="Veg or non-veg">{[['all', 'All'], ['veg', 'Veg'], ['non-veg', 'Non-veg'], ['seafood', 'Seafood only']].filter(([k]) => k === 'all' || FOOD.some(x => (!g || x[4] === g.id) && (k === 'non-veg' ? x[3] !== 'veg' : x[3] === k))).map(([id, n]) => <button key={id} type="button" aria-pressed={f === id} onClick={() => set(id)}>{id === 'all' ? null : <i className={id === 'veg' ? 'v' : 'n'} />}{w(n)}</button>)}</div>
    <p className="count2" aria-live="polite">{l.length} {l.length === 1 ? 'dish' : 'dishes'}{g ? `, ${g.when}` : ''}</p>
    <div className="pcgrid dishes2">{l.map(x => <article key={x[0]} className="pc"><div className="pcimg"><Pic p={shot(x[5])} /><Diet k={x[3]} /></div><div className="pctext"><h3><button type="button" onClick={() => setOpen(x)}>{x[0]}</button></h3><span className="kn" lang="kn">{x[1]}</span><p>{x[2]}</p></div></article>)}</div>
    <a className="wide" href="#meal"><Pic p={shot('food-temple')} sizes="(max-width:680px) 100vw, 400px" /><span><b>{w('Free temple meal')}</b><span>Where to have lunch on a banana leaf, and how to eat it.</span></span><Ic n="right" /></a>
    <section className="evsec"><Head title={w('Where to eat')} sub={f === 'all' ? 'Local favourites. Check hours before you go.' : `${f === 'veg' ? 'Vegetarian' : 'Non-vegetarian'} kitchens we are sure about. Choose All to see every one.`}><a className="link" href={maps('restaurants near me')} target="_blank" rel="noreferrer">{w('Near me')}</a></Head><ul className="bizgrid">{kitchens.map(b => <Biz key={b.id} b={b} />)}</ul></section></div>{open ? <DishReader x={open} close={() => setOpen(null)} /> : null}</>
}
const NEARIC = ['wc', 'plus', 'heart', 'office', 'fuel', 'charge', 'taxi', 'bus', 'alert', 'water', 'copy', 'people'], HELPIC = ['alert', 'plus', 'water', 'train', 'office', 'user']
function Help() {
  const { t } = use(), w = useW(), [done, set] = useState(() => store.get('pack', [])), tick = k => { const n = done.includes(k) ? done.filter(x => x !== k) : [...done, k]; set(n); store.set('pack', n) }, reqs = store.get('requests', [])
  return <><Banner id="help" title={w('Emergency and help')} sub={w('Tap a number to call.')} /><div className="wrap page"><div className="dial2">{HELP.map(([n, x], i) => <a key={n} href={'tel:' + n}><span><Ic n={HELPIC[i]} /></span><span><b>{n}</b><small>{w(x)}</small></span><Ic n="call" /></a>)}</div>
    <section className="evsec"><h2>{w('Find near me')}</h2><nav className="qgrid near" aria-label="Find near me">{NEAR_ME.map((n, i) => <a key={n} href={maps(n + ' near me')} target="_blank" rel="noreferrer" style={{ '--tone': ['#0b7fab', '#c81e1e', '#1f8a4c', '#5b45b0', '#c2410c', '#0f766e', '#b07a00', '#334155', '#a5132c', '#0b7fab', '#5b45b0', '#1f8a4c'][i] }}><span><Ic n={NEARIC[i]} /></span><b>{w(n)}</b></a>)}</nav></section>
    <section className="evsec"><h2>{w('Stay safe')}</h2><div className="split"><p className="safe"><Ic n="water" />Swim only between lifeguard flags. Red flag means stay out. After rain, stay off rocks near waterfalls because water rises within minutes. Carry drinking water, tell someone your route, and turn back before dark.</p><p className="safe"><Ic n="temple" />At temples, ask before photographing people or rituals. At a naga grove or daiva shrine, do not step inside or touch anything. Take your plastic home.</p></div></section>
    <section className="evsec"><h2>{w('Packing list')}</h2><div className="packs">{Object.entries(PACK).map(([h, l]) => <div key={h}><h3>{h}</h3>{l.map(x => <label key={x} className="check"><input type="checkbox" checked={done.includes(x)} onChange={() => tick(x)} /><span className={done.includes(x) ? 'done' : ''}>{x}</span></label>)}</div>)}</div></section>
    {live && reqs.length ? <section className="evsec"><h2>Your booking requests</h2><ul className="list">{reqs.map(r => <li key={r.code} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><div><h3>{SERVICES.find(s => s.id === r.service)?.name}</h3><span className="soft">{r.date_from ? nice(r.date_from) : ''}, {r.people} people. {r.sent ? 'Sent' : 'Not sent: saved on this device only'}</span></div><b>{r.code}</b></li>)}</ul></section> : null}</div></>
}
function Saved() {
  const { saved, places, t } = use(), w = useW(), l = places.filter(p => saved.includes(p.id))
  return <><Banner id="saved" title={t('saved')} sub={w('Places you marked with a heart.')} /><div className="wrap page">{l.length ? <div className="pcgrid">{l.map(p => <PlaceCard key={p.id} p={p} />)}</div> : <div className="none"><Ic n="heart" /><b>{w('Nothing saved yet')}</b><p>{w('Tap the heart on a place to keep it here.')}</p><a className="btn" href="#places">{w('See places')}</a></div>}</div></>
}
const loggedIn = (toast, u) => { store.set('login', null); dispatchEvent(new window.Event('udupi-login')); const n = u?.name ? ', ' + u.name : ''; toast(u?.fresh ? `Welcome${n}. Your account is ready.` : `Welcome back${n}.`); location.hash = 'trips' }
// One page for everybody: a known person is let in, a new person gets an account.
function AccountMenu() {
  const { t, user, saved, trips, leave, toast, lang } = use(), [open, setOpen] = useState(false), [busy, setBusy] = useState(false), box = useRef(), mouse = useRef(false), hide = useRef()
  useEffect(() => { if (!open) return; const off = e => { if (e.type === 'keydown' ? e.key === 'Escape' : e.type === 'hashchange' || !box.current?.contains(e.target)) setOpen(false) }; for (const k of ['pointerdown', 'keydown', 'hashchange']) addEventListener(k, off); return () => { for (const k of ['pointerdown', 'keydown', 'hashchange']) removeEventListener(k, off) } }, [open])
  const out = async () => { setBusy(true); const ok = await leave(); setBusy(false); setOpen(false); if (ok) { toast('You are logged out'); location.hash = 'home' } else { toast('Your last changes are not saved yet. Connect to the internet and try again.'); location.hash = 'trips' } }
  const over = on => e => { if (e.pointerType !== 'mouse') return; clearTimeout(hide.current); mouse.current = on; if (on) setOpen(true); else hide.current = setTimeout(() => setOpen(false), 250) }
  return <div className="acct" ref={box} onPointerEnter={over(true)} onPointerLeave={over(false)}><button type="button" className="hb logh" aria-expanded={open} aria-haspopup="true" onClick={e => { if (e.detail && mouse.current) { setOpen(false); location.hash = 'trips' } else setOpen(o => !o) }}><Ic n="user" /><small>{t('trips')}</small></button>
    {open ? <div className="acctm"><p><b>{user.name || say('Your account', lang)}</b><span>{user.email}</span></p><a href="#trips"><Ic n="plan" />{t('trips')}{trips.length ? <i>{trips.length}</i> : null}</a><a href="#saved"><Ic n="heart" />{t('saved')}{saved.length ? <i>{saved.length}</i> : null}</a><button type="button" disabled={busy} onClick={out}><Ic n="left" />{say(busy ? 'Logging out' : 'Log out', lang)}</button></div> : null}</div>
}
function Login() {
  const { toast, user, trips, accounts } = use(), w = useW(), { ways: real, apple } = loginWays(), soon = !accounts || !(real.length || apple), ios = window.Capacitor?.getPlatform?.() === 'ios', ways = soon ? ['google'] : real, old = store.get('login', null), codes = ways.filter(x => x !== 'google'), [way, setWay] = useState(codes.includes(old?.way) ? old.way : codes[0]), [to, setTo] = useState(old?.to || ''), [sent, setSent] = useState(old?.to && Date.now() - old.at < 36e5 ? old.at : 0), [code, setCode] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [, tick] = useState(0), wait = Math.max(0, 60 - Math.floor((Date.now() - sent) / 1000)), phone = way === 'mobile', native = window.Capacitor?.isNativePlatform?.()
  useEffect(() => { if (!sent) return; const i = setInterval(() => tick(n => n + 1), 1000); return () => clearInterval(i) }, [sent])
  const later = () => setErr('Login opens soon. You can already use everything; your trips are kept on this phone.')
  const run = async f => { if (soon) return later(); if (busy) return; setBusy(true); setErr(''); try { await f() } catch (e) { if (!e.closed) setErr(e.message) } finally { setBusy(false) } }
  const who = x => phone ? { phone: x } : { email: x }, clean = () => phone ? to.replace(/\D/g, '').slice(-10) : to.trim().toLowerCase()
  const send = () => run(async () => { const a = clean(); await sendCode(who(a)); setTo(a); setSent(Date.now()); store.set('login', { way, to: a, at: Date.now() }) })
  const enter = () => run(async () => { loggedIn(toast, await enterCode(who(to), code.replace(/\D/g, ''))) })
  const ticket = x => run(async () => { loggedIn(toast, await enterGoogle(x)) }), swap = x => { setWay(x); setTo(''); setErr(''); setSent(0); setCode(''); store.set('login', null) }
  const other = codes.find(x => x !== way), oops = err ? <p className="err" role="alert">{err}</p> : null, G = <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M45 24.500c0-1.600-.1-2.800-.4-4H24v7.500h12c-.2 2-1.600 5-4.500 7l6.900 5.300C42.500 36.600 45 31 45 24.500z" /><path fill="#34A853" d="M24 46c5.900 0 10.900-1.900 14.500-5.300L31.500 35.300c-1.900 1.300-4.400 2.200-7.500 2.200-5.800 0-10.700-3.800-12.400-9.100l-7.100 5.500C8 41.100 15.400 46 24 46z" /><path fill="#FBBC05" d="M11.600 28.400A13.500 13.500 0 0111 24c0-1.500.2-3 .6-4.400l-7.200-5.500A22 22 0 002 24c0 3.500.9 6.900 2.400 9.900z" /><path fill="#EA4335" d="M24 10.500c4.100 0 6.900 1.800 8.500 3.300l6.200-6C34.900 4.200 29.900 2 24 2 15.400 2 8 6.900 4.400 14.100l7.200 5.500C13.300 14.300 18.200 10.500 24 10.500z" /></svg>
  if (user) return <><Banner id="login" title={w('You are logged in')} /><div className="wrap page"><p>{user.email}</p><a className="btn" href="#trips">{w('My trips')}</a></div></>
  return <div className="lpage"><div className="lpic"><Pic p={PHOTOS.hero?.[5]} sizes="100vw" eager /></div><img className="lemb" src="./logo-big.webp" width="960" height="866" alt="Udupi Darshana" /><section className="lbox" aria-labelledby="login-h"><header><h1 id="login-h">{w('Welcome to Udupi')}</h1><p>{w('Keep your trips and open them on any phone. It is free.')}</p></header>
    <div className="lways">{!sent && apple ? <button type="button" className="gown aown" onClick={() => run(async () => { loggedIn(toast, await enterApple()) })}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.050 12.540c-.03-2.620 2.140-3.880 2.240-3.940-1.220-1.780-3.120-2.030-3.790-2.060-1.610-.16-3.150.95-3.970.95-.82 0-2.080-.93-3.420-.9-1.760.03-3.380 1.020-4.290 2.600-1.830 3.170-.47 7.870 1.310 10.440.87 1.260 1.910 2.670 3.270 2.620 1.310-.05 1.810-.85 3.390-.85 1.590 0 2.030.85 3.420.82 1.410-.03 2.310-1.280 3.170-2.550 1-1.460 1.410-2.880 1.430-2.950-.03-.01-2.740-1.050-2.760-4.180zM14.440 4.850c.72-.88 1.210-2.090 1.080-3.300-1.040.04-2.300.69-3.050 1.570-.67.77-1.250 2.010-1.100 3.190 1.160.09 2.350-.59 3.070-1.460z" /></svg>{w('Continue with Apple')}</button> : null}{!sent && apple && !ways.includes('google') && !codes.length ? oops : null}{!sent && ways.includes('google') ? <>{ios && !soon ? <button type="button" className="gown" onClick={() => run(async () => { loggedIn(toast, await googleOnIphone()) })}>{G}{w('Continue with Google')}</button> : native || soon ? <button type="button" className="gown" onClick={() => run(async () => { loggedIn(toast, await googleOnAndroid()) })}>{G}{w('Continue with Google')}</button> : <GoogleButton onTicket={ticket} onError={setErr} />}{codes.length ? <p className="or"><span>{w('or')}</span></p> : oops}</> : null}
    {!codes.length ? null : sent ? <form onSubmit={e => { e.preventDefault(); enter() }}><label className="field">Code sent to {phone ? '+91 ' + to.slice(0, 5) + ' ' + to.slice(5) : to}<input className="otp" value={code} onChange={e => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,12}" title={phone ? 'The number from the SMS' : 'The number from the email'} required autoFocus /></label><button className="btn" disabled={busy}>{busy ? 'Checking' : w('Log in')}</button>{oops}<p className="small">{phone ? 'Not there yet? An SMS can take a minute.' : 'Not there? Look in spam too.'} {wait ? `You can ask for a new code in ${wait} seconds.` : <button type="button" className="link" onClick={send}>Send a new code</button>} <button type="button" className="link" onClick={() => swap(way)}>{phone ? 'Use another number' : 'Use another email'}</button></p></form>
      : <form onSubmit={e => { e.preventDefault(); send() }}>{phone ? <label className="field">{w('Your mobile number')}<span className="tel"><i>+91</i><input type="tel" inputMode="numeric" value={to} onChange={e => setTo(e.target.value)} autoComplete="tel-national" pattern="[+0-9 \-]{10,16}" title="Your 10-digit mobile number" placeholder="98765 43210" required /></span></label> : <label className="field">{w('Your email')}<input type="email" value={to} onChange={e => setTo(e.target.value)} autoComplete="email" required /></label>}<button className="btn" disabled={busy}>{busy ? 'Sending' : w(phone ? 'Send OTP' : 'Send me a code')}</button>{oops}{other ? <button type="button" className="link" onClick={() => swap(other)}>{phone ? 'Use email instead' : 'Use mobile number instead'}</button> : null}</form>}</div>
    {busy && !sent ? <p className="lnote" role="status">{w('Opening your account. The first time can take a minute.')}</p> : <p className="lnote">{w('New here? Your account is made by itself.')}</p>}<p className="lfoot"><a href="#home">{w('Skip for now')}</a>{trips.length ? <a href="#trips">{w('My trips')}</a> : null}<a href="./privacy.html">{w('Privacy')}</a></p></section></div>
}
function Menu({ close, lang, setLang, here }) {
  const { t, saved, trips, user } = use(), w = useW(), d = useRef()
  useEffect(() => { d.current.showModal(); const f = () => d.current?.close(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const row = [['home', 'home', '#334155'], ['places', 'places', '#0b7fab'], ['events', 'cal', '#a5132c'], ['stories', 'stories', '#d4561f'], ['food', 'food', '#c2410c'], ['travel', 'taxi', '#b07a00'], ['plan', 'plan', '#1f8a4c'], ['help', 'call', '#c81e1e']]
  return <dialog className="menu2" ref={d} onClose={close} onClick={x => (x.target === d.current || x.target.closest('a')) && d.current.close()} aria-label="Menu"><div className="msheet2"><div className="mtop2"><span className="logo"><Logo /><Word lang={lang} /></span><button className="xbtn" aria-label="Close the menu" onClick={() => d.current.close()}><Ic n="x" /></button></div>
    <div className="mlang2" role="group" aria-label="Language">{LANGS.map(([k, n]) => <button key={k} lang={k} aria-pressed={lang === k} onClick={() => setLang(k)}>{n}</button>)}</div>
    <a className="mlogin" href={user ? '#trips' : '#login'}><span><Ic n="user" /></span><b>{user ? user.name || user.email : w('Log in or sign up')}</b><Ic n="right" /></a>
    <nav className="mrows" aria-label="All pages">{row.map(([k, ic, tone]) => <a key={k} href={'#' + k} aria-current={here === k ? 'page' : undefined} style={{ '--tone': tone }}><span><Ic n={ic} /></span><b>{w(t(k))}</b><Ic n="right" /></a>)}</nav>
    <nav className="mmore" aria-label="More pages"><a href="#nearme"><Ic n="places" />{w('Near me')}</a><a href="#trips"><Ic n="plan" />{t('trips')}{trips.length ? <small>{trips.length}</small> : null}</a><a href="#saved"><Ic n="heart" />{t('saved')}{saved.length ? <small>{saved.length}</small> : null}</a><a href="#places-hidden"><Ic n="eye" />{t('hidden')}</a><a href="#places-near"><Ic n="road" />{w('Nearby districts')}</a></nav></div></dialog>
}

// One faulty page must never take the whole app down.
class Safe extends Component { state = { bad: false }; static getDerivedStateFromError() { return { bad: true } } render() { return this.state.bad ? <div className="wrap sec"><h1>This page could not open</h1><p style={{ margin: '12px 0 20px' }}>The rest of the app still works. Close and open it again if this stays.</p><a className="btn" href="#home">Go home</a></div> : this.props.children } }
const VIEWS = { nearme: NearMe, applogin: AppLogin, login: Login, signup: Login, trips: Trips, meal: Meal, home: Home, places: Places, place: Place, stories: Stories, story: Story, events: Events, event: Event, kambala: Kambala, plan: Planner, travel: Travel, food: Food, help: Help, saved: Saved, privacy: Privacy, credits: Credits }
const parseHash = () => { const h = location.hash.slice(1) || 'home', i = h.indexOf('-'); if (h.startsWith('people')) return ['stories']; return i < 0 ? [h] : [h.slice(0, i), h.slice(i + 1)] }
const TYPEIC = { beach: 'beach', temple: 'temple', heritage: 'pillar', nature: 'falls', view: 'eye', museum: 'homestay', family: 'people' }
export default function App() {
  const [route, setRoute] = useState(parseHash), [lang, setLang] = useState(() => store.get('lang', 'en')), { saved, toggle, trip, trips, setTrip, dropTrip, openTrip, user, accounts, state, syncNow, leave, forget } = useMine(m => toast(m)), [asking, ask] = useState(null), [note, setNote] = useState(''), [menu, setMenu] = useState(false), [atTop, setAtTop] = useState(true), main = useRef()
  useEffect(() => { const f = () => setAtTop(scrollY < 40); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [route])
  const [data, setData] = useState({ places: ALL, events: null, board: [], businesses: [], media: [] }), [now, setNow] = useState(first), [, tick] = useState(0)
  const [rev, setRev] = useState(0), content = l => { if (applyContent(rowsOf(l), PHOTOS, REGION)) { INDEX = makeIndex(); setRev(n => n + 1) } }
  const events = useMemo(() => withContent(data.events || now.events), [data.events, now, rev])
  useEffect(() => { const f = () => { setRoute(parseHash()); scrollTo(0, 0); main.current?.focus({ preventScroll: true }) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  useEffect(() => { document.documentElement.lang = lang; store.set('lang', lang) }, [lang])
  useEffect(() => { if (!live) return; let stop = () => {}
    const pull = () => loadLive().then(d => { if (!d) return; const next = { places: d.places.length ? d.places : ALL, events: d.events.length ? d.events.map(e => ({ ...e, from: e.date_from, to: e.date_to })) : null, board: d.status, businesses: d.businesses, media: d.media }; setData(next); store.set('cache', next) }).catch(() => { const c = store.get('cache', null); if (c) setData(c) })
    pull(); watchLive(pull).then(f => { stop = f }); return () => stop() }, [])
  // New events arrive on opening, on coming back to the app, and every ten minutes while it stays open. The clock moves on too, so "Tomorrow" becomes "On now" at midnight.
  useEffect(() => { let last = 0; const pull = () => { tick(n => n + 1); if (document.hidden || Date.now() - last < 6e4) return; last = Date.now(); refresh(window.Capacitor?.isNativePlatform?.()).then(j => { if (j) { setNow(j); content(j) } }).catch(() => {}); freshRows().then(ok => ok && content(first())).catch(() => {}) }; pull(); const i = setInterval(pull, 6e5); document.addEventListener('visibilitychange', pull); addEventListener('online', pull); return () => { clearInterval(i); document.removeEventListener('visibilitychange', pull); removeEventListener('online', pull) } }, [])
  const toast = m => { setNote(m); clearTimeout(toast.t); toast.t = setTimeout(() => setNote(''), 3200) }
  const newTrip = () => { openTrip(null); location.hash = 'plan'; scrollTo(0, 0) }
  const t = tr(lang), V = VIEWS[route[0]] || Missing, tab = { place: 'places', story: 'stories', }[route[0]] || route[0]
  useEffect(() => { const n = route[0] === 'place' ? data.places.find(p => p.id === route[1])?.name : route[0] === 'story' ? TRADITIONS.find(x => x.id === route[1])?.name : route[0] === 'event' ? events.find(e => e.id === route[1])?.name || 'Event' : route[0] === 'home' ? '' : (route[0] === 'food' && TABLES.find(x => x.id === route[1])?.name) || tr('en')(route[0]); document.title = n ? `${n} | Udupi Darshana` : 'Udupi Darshana, from the sea to the Ghats' }, [route, data])
  const cur = k => (tab === k || route[0] === k ? 'page' : undefined)
  return <Ctx.Provider value={{ ...data, events, now, lang, t, saved, toggle, trip, trips, setTrip, dropTrip, openTrip, newTrip, user, accounts, state, syncNow, leave, forget, toast, ask }}><a className="skip" href="#main" onClick={e => { e.preventDefault(); main.current.focus() }}>Skip to content</a><header className={'top2' + (route[0] === 'home' && atTop && !topOk() ? ' over' : '')}><div className="wrap"><a className="logo" href="#home" aria-label="Udupi Darshana, home"><Logo /><Word lang={lang} /></a><nav aria-label="Main">{['places', 'events', 'stories', 'food', 'travel', 'plan'].map(k => <a key={k} href={'#' + k} aria-current={route[0] === k || (route[0] === 'place' && k === 'places') || (route[0] === 'story' && k === 'stories') || (['kambala', 'event'].includes(route[0]) && k === 'events') ? 'page' : undefined}>{t(k)}</a>)}</nav>{user ? <AccountMenu /> : <a className="hb logh" href="#login" aria-current={cur('login') || cur('signup')}><Ic n="user" /><small>{say('Log in', lang)}</small></a>}<button type="button" className="hb menuh" aria-haspopup="dialog" aria-label={say('Menu', lang)} onClick={() => setMenu(true)}><Ic n="menu" /></button></div></header>{menu ? <Menu close={() => setMenu(false)} lang={lang} setLang={setLang} here={route[0]} /> : null}
    <main ref={main} tabIndex={-1} className={'pg-' + route[0]} style={{ outline: 'none' }}><Safe key={(['plan', 'login', 'signup', 'trips'].includes(route[0]) ? '' : rev + ':') + route.join('-') + (route[0] === 'plan' ? trip?.id || '' : '')}><V id={route[1]} sub={route[1]} /></Safe></main>
    <footer><div className="wrap"><div><div className="fmark"><Logo /><h2>{BRAND[lang].join(' ')}</h2></div><p><b>Darshana</b> is Sanskrit for seeing, or a holy sight. Our logo is made from real photos of Udupi.</p><p className="soft" style={{ marginTop: 8 }}>{REAL ? '' : 'Artwork is original. '}Times, prices and dates can change, so confirm before you travel.{PREVIEW ? ' This version is a preview.' : ''} An independent guide, not a government app. Weather by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>. Petrol pumps and toilets © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>.</p></div><div>{['places', 'stories', 'events', 'food'].map(k => <a key={k} href={'#' + k}>{t(k)}</a>)}</div><div>{['plan', 'trips', 'login', 'travel', 'help', 'saved'].map(k => <a key={k} href={'#' + k}>{k === 'login' ? say('Log in', lang) : t(k)}</a>)}<a href="./privacy.html">Privacy</a><a href="./terms.html">Terms</a>{REAL ? <a href="#credits">Photo credits</a> : null}</div></div></footer>
    <nav className="tabs" aria-label="Main">{[['home', 'home'], ['places', 'places'], ['plan', 'plan'], ['events', 'cal'], ['food', 'food']].map(([k, ic]) => <a key={k} className={k === 'plan' ? 'mid' : ''} href={'#' + k} aria-current={cur(k)}><i><Ic n={ic} /></i>{say({ events: 'Events', plan: 'Plan trip' }[k] || '', lang) || t(k)}</a>)}</nav>{asking ? <Ask kind={asking} close={() => ask(null)} /> : null}{note ? <div className="toast" role="status">{note}</div> : null}</Ctx.Provider>
}
