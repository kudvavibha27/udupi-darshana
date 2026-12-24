import { Component, createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Scene, Panorama, SPOTS, Buffalo } from './art.jsx'
import { PLACES, NEARBY, ALL, byId, CATS, TALUKS } from './data/places.js'
import { TRADITIONS, GROUPS, MIXED, FOOD, TABLES } from './data/culture.js'
import { REACH, RIDES, SERVICES, HELP, NEAR_ME, PACK, maps, directions } from './data/travel.js'
import { makePlan, timeline, budget, asText, asIcs, iso, parse, addDays, seaClosed, sunset, eventsOn, label, BASES } from './lib/planner.js'
import { live, PREVIEW, store, loadLive, watchLive, sendRequest, nominate } from './lib/backend.js'
import { first, refresh, ago } from './lib/live.js'
import { tr, LANGS } from './i18n.js'
import { DIRECTORY, GROUPS_GO, TALUK_GO, SRC, fromLive, mobile, pretty } from './data/directory.js'
import { MARK } from './mark.js'
import { STORIES, learn } from './data/stories.js'
import OWN from './data/photos.json'
import { BORROW, NOTE } from './data/captions.js'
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
  heart: 'M12 20s-8-5-8-11a4.500 4.500 0 018-2.800A4.500 4.500 0 0120 9c0 6-8 11-8 11z', left: 'M15 4l-8 8 8 8', right: 'M9 4l8 8-8 8', up: 'M12 19V5M5 12l7-7 7 7', down: 'M12 5v14M5 12l7 7 7-7', x: 'M5 5l14 14M19 5L5 19',
}
Object.assign(ICON, {
  alert: 'M12 3L2 20h20zM12 10v5M12 17.500v.01',
  call: 'M5 4h4l2 5-2.500 1.500a11 11 0 005 5L15 13l5 2v4a1 1 0 01-1 1A16 16 0 014 5a1 1 0 011-1z', chat: 'M4 20l1.300-4.200A8 8 0 118.500 19zM9 10c0 3 2 5 5 5l1-1.500-2-1-1 .8c-.8-.4-1.500-1.100-1.800-1.800l.8-1-1-2z', train: 'M6 4h12v12H6zM6 11h12M9 20l1.500-4M15 20l-1.500-4M9 14h.01M15 14h.01', air: 'M3 14l18-9-6 15-3.500-6.500zM11.500 13.500L21 5', bus: 'M5 4h14v13H5zM5 11h14M8 17v2.500M16 17v2.500M8.500 14h.01M15.500 14h.01', road: 'M8 21L10.500 3M16 21L13.500 3M12 6v2M12 11v2M12 16v2', map: 'M9 4L3 6.500v13L9 17l6 3 6-2.500v-13L15 7zM9 4v13M15 7v13', go: 'M14 4h6v6M20 4l-9 9M18 14v5H5V6h5', find: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l4.500 4.500',
  hotel: 'M5 21V4h14v17M3 21h18M9 8h1M14 8h1M9 12h1M14 12h1M10 21v-5h4v5', resort: 'M3 20c2 0 2-1.500 4.500-1.500S10 20 12 20s2-1.500 4.500-1.500S19 20 21 20M12 17V8M4 11a8 8 0 0116 0zM12 3v0', homestay: 'M3 11l9-7 9 7M6 9.500V20h12V9.500M12 17s-3-1.800-3-3.700a1.600 1.600 0 013-.8 1.600 1.600 0 013 .8c0 1.900-3 3.700-3 3.700z', apartment: 'M4 21V8h8v13M12 21V3h8v18M2 21h20M7 12h2M7 16h2M15 7h2M15 11h2M15 15h2', food: 'M7 3v7a2 2 0 004 0V3M9 12v9M17 3c-2 1-3 3.500-3 6.500S15 14 17 14zM17 14v7',
  taxi: 'M4 17v-4l2.500-6h11L20 13v4zM4 13h16M9 7V4h6v3M7 17v2.500M17 17v2.500M7.500 15h.01M16.500 15h.01', auto: 'M3 17V9l4-4h8l3 5 3 2v5h-2.500M8.500 17h7M3 10h15M11 5v5M6 19.500a2 2 0 100-4 2 2 0 000 4zM17.500 19.500a2 2 0 100-4 2 2 0 000 4z', selfdrive: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 14a2 2 0 100-4 2 2 0 000 4zM3.500 10.500L10 11.500M20.500 10.500L14 11.500M12 14v7', bike: 'M6 20a3 3 0 100-6 3 3 0 000 6zM18 20a3 3 0 100-6 3 3 0 000 6zM9 17h6l1.500-9H14M4 11h6l3 5M16 11l2 3',
  kayak: 'M2 15c5 4 15 4 20 0-5-2-15-2-20 0zM5 5l14 15M4 4l3 1-2 2zM12 13a2 2 0 100-4 2 2 0 000 4z', boat: 'M3 15h18l-3 5H6zM12 15V4l6 8H12M9 12l3-5', houseboat: 'M2 16h20l-2.500 4h-15zM5 16v-5a7 5 0 0114 0v5M9 16v-3h6v3', surf: 'M5 20C5 11 11 4 19 4c0 8-6 15-14 16zM8 17L17 7', water: 'M4 13a8 8 0 0116 0c-2-1.500-4-1.500-5.300 0-1.700-1.500-3.700-1.500-5.400 0C8 11.500 6 11.500 4 13zM9.300 13l2.700 7 2.700-7', camp: 'M3 20L12 4l9 16zM12 12l-4 8M12 12l4 8', walk: 'M13 5.500a1.500 1.500 0 100-3 1.500 1.500 0 000 3zM11 21l1.500-6-3-3 1-5 3.500 1 2 3h3M9.500 12L7 21M10.500 7L7 9v3.500', driverguide: 'M12 11a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0M9 5h6', office: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v6M12 7.500v.01',
})
const Ic = ({ n }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICON[n]} /></svg>
const Logo = () => <svg viewBox="12 6 176 186" aria-hidden="true" dangerouslySetInnerHTML={{ __html: MARK }} />
const BRAND = { en: ['Udupi', 'Darshana'], kn: ['ಉಡುಪಿ', 'ದರ್ಶನ'], hi: ['उडुपी', 'दर्शन'] }
const Word = ({ lang }) => <span className="word">{BRAND[lang].map(w => <b key={w}>{w}</b>)}</span>

// Pauses artwork that is off screen, which keeps phones cool.
function Art({ id, subject, title, still }) {
  const { media } = use(), box = useRef(), [off, setOff] = useState(true)
  const m = media.find(x => x.subject === subject), ph = PHOTOS[subject]?.[0] || (!subject && BYSCENE(id)), nm = nameOf(subject)
  useEffect(() => { const o = new IntersectionObserver(e => setOff(!e.at(-1).isIntersecting)); o.observe(box.current); return () => o.disconnect() }, [])
  return <div ref={box} className={off ? 'off' : ''} style={{ height: '100%' }}>
    {m?.kind === 'photo' ? <img className="shot" src={m.url} alt={m.alt} loading="lazy" /> : m?.kind === 'video' ? <video className="shot" src={m.url} muted loop playsInline autoPlay={!off} aria-label={m.alt} /> : ph ? <img className="shot" src={title || PREVIEW ? ph.src : ph.small} alt={title || ph.alt} loading="lazy" /> : REAL ? <div className={'plate p' + ((subject || id).length % 4)} role={title ? 'img' : undefined} aria-label={title}><span lang="kn" aria-hidden="true">{nm?.kn || ''}</span></div> : <Scene id={id} title={title} still={still} />}
  </div>
}
const Head = ({ title, sub, children }) => <div className="sechead"><div><h2>{title}</h2>{sub ? <p>{sub}</p> : null}</div>{children}</div>

function PlaceCard({ p }) {
  const { saved, toggle, t } = use(), on = saved.includes(p.id)
  return <article className="card"><Art id={p.scene} subject={p.id} still /><span className="veil" />
    <button className="round heart" aria-pressed={on} aria-label={`${on ? t('savedOne') : t('save')}: ${p.name}`} onClick={() => toggle(p.id)}><Ic n="heart" /></button>
    <div className="tcap"><h3><a href={'#place-' + p.id}>{p.name}</a></h3>{PHOTOS[p.id] ? <span className="kn" lang="kn">{p.kn}</span> : null}<p>{p.short}</p>
      <div className="tags"><span className="tag">{p.taluk}</span>{p.hidden ? <span className="tag tur">Little known</span> : null}{p.km ? <span className="tag">{p.km} km</span> : null}</div></div></article>
}
const soft = n => n.replace('Mahamastakabhisheka', 'Mahamasta\u00ADkabhisheka')
const Film = ({ x, place }) => <a className="tile" href={(place ? '#place-' : '#story-') + x.id}><Art id={x.scene} subject={x.id} /><span className="veil" /><span className="tcap"><b>{soft(x.name)}</b><span>{x.short}</span></span></a>
function Rail({ items, children, label = 'Traditions' }) {
  const r = useRef(), go = d => r.current.scrollBy({ left: d * r.current.clientWidth * .7, behavior: 'smooth' })
  return <><div className="rail" ref={r} tabIndex={0} aria-label={label} onKeyDown={e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }}>{children || items.map(x => <Film key={x.id} x={x} />)}</div>
    <div className="wrap" style={{ display: 'flex', gap: 8, marginTop: 14 }}><button className="round nav" aria-label="Previous" onClick={() => go(-1)}><Ic n="left" /></button><button className="round nav" aria-label="Next" onClick={() => go(1)}><Ic n="right" /></button></div></>
}

const nowSky = () => { const h = new Date().getHours(); return h < 5 || h >= 19 ? 'night' : h < 8 ? 'dawn' : h < 16 ? 'day' : 'sunset' }
function PhotoHero() {
  const { t } = use(), list = PHOTOS.hero || Object.values(PHOTOS).flat().slice(0, 4), n = list.length, el = useRef(), rest = useRef(0), over = useRef(false), [i, set] = useState(0)
  const jump = k => el.current.scrollTo({ left: k * el.current.clientWidth, behavior: 'instant' }), glide = k => el.current.scrollTo({ left: k * el.current.clientWidth, behavior: 'smooth' })
  const at = () => Math.round(el.current.scrollLeft / el.current.clientWidth)
  // The first photo is repeated at the end, so the row can keep moving the same way for ever.
  const go = d => { let k = at(); if (d > 0 && k >= n) { jump(0); k = 0 } if (d < 0 && k <= 0) { jump(n); k = n } glide(k + d) }
  const hand = f => { rest.current = Date.now(); f() }
  useEffect(() => {
    if (n < 2 || matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const k = setInterval(() => { if (!document.hidden && !over.current && Date.now() - rest.current > 9000) go(1) }, 4500)
    const fit = () => jump(at()); addEventListener('resize', fit)
    return () => { clearInterval(k); removeEventListener('resize', fit) }
  }, [n])
  const moved = () => { const k = at(); set(k % n); if (Math.abs(el.current.scrollLeft - n * el.current.clientWidth) < 2) jump(0) }
  return <section className="phero" aria-roledescription="carousel" aria-label="Photographs of Udupi" onFocus={e => { if (e.target.matches(':focus-visible')) over.current = true }} onBlur={() => { over.current = false }} onPointerEnter={e => { if (e.pointerType === 'mouse' && e.target.closest?.('.foot')) over.current = true }} onPointerLeave={() => { over.current = false }}>
    <div className="slides" ref={el} tabIndex={0} aria-label="Slide sideways for more photographs" onScroll={moved} onPointerDown={() => { rest.current = Date.now() }} onKeyDown={e => { if (e.key === 'ArrowRight') { e.preventDefault(); hand(() => go(1)) } if (e.key === 'ArrowLeft') { e.preventDefault(); hand(() => go(-1)) } }}>{[...list, list[0]].map((p, k) => <img key={k} src={p.src} alt={k < n ? p.alt : ''} loading={k ? 'lazy' : 'eager'} />)}</div><div className="shade" />
    <button className="round side l" aria-label="Previous photo" onClick={() => hand(() => go(-1))}><Ic n="left" /></button><button className="round side r" aria-label="Next photo" onClick={() => hand(() => go(1))}><Ic n="right" /></button>
    <div className="wrap words"><h1>{t('hero')}</h1><div className="acts"><a className="btn tur" href="#plan">{t('planTrip')}</a><a className="btn glass" href="#places">{t('places')}</a></div></div>
    <div className="wrap foot"><span>{list[i].alt}. Photo: {list[i].by}, <a href="#credits">{list[i].licence}</a></span><span className="dots">{list.map((p, k) => <button key={k} aria-label={`Photo ${k + 1}: ${p.alt}`} aria-current={k === i ? 'true' : undefined} onClick={() => hand(() => glide(k))} />)}</span></div></section>
}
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

const INDEX = [...ALL.map(p => ({ h: 'place-' + p.id, n: p.name, s: p.taluk, k: [p.name, p.kn, p.short, p.taluk, p.cat, p.story, STORIES[p.id]?.known, STORIES[p.id]?.tale].join(' ') })), ...TRADITIONS.map(x => ({ h: 'story-' + x.id, n: x.name, s: x.when, k: [x.name, x.kn, x.short, x.story, STORIES[x.id]?.tale].join(' ') })),
  ...FOOD.map(f => ({ h: 'food', n: f[0], s: 'Food', k: f.join(' ') + ' food eat' })), { h: 'events', n: 'Live events', s: 'Kambala, festivals and feasts', k: 'live events kambala festival calendar dates' }, ...GROUPS_GO.map(g => ({ h: 'travel-' + g.id, n: g.name, s: 'Travel', k: g.name + ' ' + g.lead + ' book rent hire hotel stay ' + g.types.join(' ') })), ...DIRECTORY.map(b => ({ h: 'travel-' + b.group, n: b.name, s: b.area, k: b.name + ' ' + b.area + ' ' + b.type })), ...NEAR_ME.map(n => ({ h: 'help', n, s: 'Find near me', k: n }))]
function Find() {
  const { t } = use(), [q, setQ] = useState('')
  const hits = useMemo(() => { const w = q.trim().toLowerCase().split(/\s+/).filter(Boolean); if (!w.length) return []
    return INDEX.map(i => [i, w.every(x => i.k.toLowerCase().includes(x)) ? (i.n.toLowerCase().includes(w[0]) ? 2 : 1) : 0]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 9).map(x => x[0]) }, [q])
  return <section className="find"><div className="wrap"><input id="find" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t('search')} aria-label={t('search')} /><a className="btn tur" href="#plan">{t('planTrip')}</a>
    {q ? <div className="hits" aria-live="polite">{hits.length ? hits.map((i, n) => <a key={n} href={'#' + i.h}>{i.n}<small>{i.s}</small></a>) : <span>Nothing matches “{q}”. Try a village, a deity or a dish.</span>}</div> : null}</div></section>
}

// Races run through the night, so one marked live stays listed the next morning.
const upcoming = (list, k) => { const d = iso(new Date()); return list.filter(e => (!k || e.kind === k) && (e.to || e.from) >= (e.status === 'live' ? addDays(d, -1) : d)).sort((a, b) => a.from < b.from ? -1 : 1) }
const daysTo = s => Math.round((parse(s) - parse(iso(new Date()))) / 864e5)
const inDays = s => { const n = daysTo(s); return n <= 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days` }

function Today() {
  const { t, board, now: feed } = use(), w = feed.weather && Date.now() - Date.parse(feed.weather.at) < 6 * 36e5 ? feed.weather : null, d = iso(new Date()), shut = seaClosed(d), isl = board.find(b => b.id === 'island')
  const known = isl && isl.state !== 'unknown'
  return <section className="today" aria-label={t('today')}><div className="wrap"><div className="row">
    <a href="#place-st-marys-island"><span>Island boats</span><b>{known ? isl.state[0].toUpperCase() + isl.state.slice(1) : shut ? 'Closed season' : 'In season'}</b><span>{known ? isl.note : shut ? 'Usually shut 15 May to 15 September' : 'Confirm at Malpe before you travel'}</span></a>
    <a href="#place-kaup-lighthouse"><span>Sunset over the sea</span><b>{sunset()}</b><span>Best from Kaup or Malpe Sea Walk</span></a>
    {w ? <div><span>Weather in Udupi</span><b>{w.t}°C</b><span>{w.rain}% chance of rain{w.wave ? `. Waves to ${w.wave} m` : ''}</span></div> : <a href="#travel"><span>Getting around</span><b>Taxi from {rs(RIDES[0].perDay)}</b><span>Day hire guide, cars and bikes too</span></a>}
  </div></div></section>
}

const EVPIC = e => { const l = PHOTOS[e.tradition || e.subject || 'kambala'] || []; return l.length ? l[(e.tradition || (e.subject && e.subject !== 'kambala') ? 0 : (parse(e.from).getDate() + parse(e.from).getMonth()) % l.length)] : null }
const isNow = e => (e.status === 'live' && e.from >= addDays(iso(new Date()), -1)) || (e.from <= iso(new Date()) && (e.to || e.from) >= iso(new Date()) && !['finished', 'postponed', 'cancelled'].includes(e.status))
const evHref = e => e.tradition ? '#story-' + e.tradition : '#event-' + e.id, off = e => ({ postponed: 'Postponed', cancelled: 'Cancelled' })[e.status]
const evKind = e => e.kind === 'kambala' ? 'Kambala' : /championship|marathon|triathlon|\brun\b/i.test(e.name) ? 'Sport' : e.auto && !/jatr|uts|pooje|jayanti|temple|habba|ugadi|dasara|christmas|deepa|festival/i.test(e.name) ? 'Event' : 'Festival'
function EventTile({ e }) {
  const p = EVPIC(e), on = isNow(e), n = daysTo(e.from)
  return <a className="tile ev" href={evHref(e)}>{p ? <img className="shot" src={PREVIEW ? p.src : p.small} alt="" loading="lazy" /> : <Art id="lamps" subject={e.tradition} />}<span className="veil" />
    <span className={on ? 'evtag on' : 'evtag'}>{off(e) || (on ? 'On now' : n < 1 ? 'Ended' : n === 1 ? 'Tomorrow' : `In ${n} days`)}</span><span className="evday"><b>{parse(e.from).getDate()}</b>{nice(e.from, { month: 'short' })}</span>
    <span className="tcap"><i>{evKind(e)}</i><b>{soft(e.name)}</b><span>{e.place}{e.to ? `, until ${nice(e.to, { day: 'numeric', month: 'short' })}` : ''}{e.confirm ? '. Date to be confirmed' : ''}</span></span></a>
}
const Events4Home = () => { const { events } = use(), l = upcoming(events).slice(0, 9); return l.length ? <section className="sec" style={{ paddingInline: 0 }}><div className="wrap"><Head title="Live events" sub="What is on now and what comes next: festivals, feasts and buffalo races."><a className="link" href="#events">See all dates</a></Head></div><Rail label="Live events">{l.map(e => <EventTile key={e.id} e={e} />)}</Rail></section> : null }
const Out = ({ n }) => <li><a href={n.url} target="_blank" rel="noreferrer" lang={n.kn ? 'kn' : undefined}>{n.title}</a><span className="soft">{n.source}, {ago(n.at)}</span></li>
const Notices = () => { const { now: feed } = use(), d = iso(new Date()), l = feed.notices.filter(n => n.until >= d); return l.length ? <section className="heads" aria-label="Good to know before you go"><div className="wrap"><h2><Ic n="alert" />Before you go</h2><ul>{l.map(n => <Out key={n.url} n={n} />)}</ul></div></section> : null }
const Checked = () => { const { now: feed } = use(), old = Date.now() - Date.parse(feed.at) > 6 * 36e5; return <p className="small soft checked">{PREVIEW ? `This preview shows the list as read on ${nice(feed.at.slice(0, 10))}. The live website and apps refresh it every hour.` : old ? `This list was last refreshed ${ago(feed.at)}. Connect to the internet for newer details.` : `Checked ${ago(feed.at)}. New events are added by themselves from Udupi Tourism and local newspapers.`}</p> }
function Event({ id }) {
  const { events, t } = use(), e = events.find(x => x.id === id); if (!e) return <div className="wrap sec"><h1>This event has finished</h1><p style={{ margin: '12px 0 20px' }}>It is no longer on the list, or its date has changed.</p><a className="btn" href="#events">See what is on</a></div>
  const p = EVPIC(e), on = isNow(e), k = e.kind === 'kambala', word = off(e)
  return <article className="detail"><Poster back="#events" name={soft(e.name)} lead={word ? `${word}. Check with the organiser before you travel.` : on ? 'On now' : inDays(e.from)} art={<img className="shot" src={PREVIEW ? p.src : p.small} alt="" />} /><div className="stripe" /><div className="wrap"><div className="body"><div className="main">
    <p className="tell">{word ? `${e.name} was planned for ${nice(e.from)}. It is now reported as ${word.toLowerCase()}.` : <>{e.name} {on ? 'is on' : 'takes place'} {e.to ? `from ${nice(e.from)} to ${nice(e.to)}` : `on ${nice(e.from)}`}. The place: {e.place}.</>}</p>
    <div className="note" style={{ marginTop: 18 }}><b>{e.src ? `Found on ${e.src.name}` : 'From the published season calendar'}</b>{e.src && e.auto ? 'This page was added by itself from that source. ' : ''}Times and dates can change. {e.src ? 'Open the source for the programme' : 'Confirm with the organisers'} before you travel.</div>
    {k ? <div className="note" style={{ marginTop: 14 }}><b>First time at a Kambala?</b>Go from late afternoon, stand behind the barriers, and wear shoes you can wash. <a href="#kambala">Read the Kambala guide</a></div> : null}</div>
    <aside className="side"><dl className="facts"><div><dt>When</dt><dd>{nice(e.from)}{e.to ? ` to ${nice(e.to)}` : ''}</dd></div><div><dt>Where</dt><dd>{e.place}</dd></div></dl><div className="acts">{e.src ? <a className="btn" href={e.src.url} target="_blank" rel="noreferrer">Open the source</a> : null}<a className={e.src ? 'btn line' : 'btn'} href={maps(e.place + (/udupi/i.test(e.place) ? '' : ', Udupi'))} target="_blank" rel="noreferrer">{t('directions')}</a>{word ? null : <a className="btn line" href="#plan" onClick={() => store.set('start', e.from)}>Plan these dates</a>}</div></aside></div></div>
    <div className="wrap"><Head title="Also coming up"><a className="link" href="#events">See all dates</a></Head></div><Rail label="Also coming up">{upcoming(events).filter(x => x.id !== id).slice(0, 8).map(x => <EventTile key={x.id} e={x} />)}</Rail><div style={{ height: 60 }} /></article>
}
function Events({ sub }) {
  const { events, now: feed } = use(), kind = sub === 'kambala' || sub === 'festival' ? sub : 'all', l = upcoming(events).filter(e => kind === 'all' || e.kind === kind), now = l.filter(isNow), next = l.filter(e => !isNow(e)), months = [...new Set(next.map(e => e.from.slice(0, 7)))]
  return <><header className="gohead evhead"><div className="wrap"><h1>Live events</h1><p>Festivals, feasts and Kambala races, with the next one first.</p><div className="chips">{[['all', 'Everything'], ['festival', 'Festivals'], ['kambala', 'Kambala']].map(([k, n]) => <a key={k} className="chip lnk" aria-current={k === kind ? 'page' : undefined} href={k === 'all' ? '#events' : '#events-' + k}>{n}</a>)}</div></div></header><div className="stripe" />{kind === 'all' ? <Notices /> : null}
    <div className="wrap" style={{ paddingBlock: '26px 70px' }}><Checked />{now.length ? <section style={{ marginBottom: 44 }}><Head title="On now" /><div className="tilegrid ev2">{now.map(e => <EventTile key={e.id} e={e} />)}</div></section> : null}
      {months.map(m => <section key={m} style={{ marginBottom: 44 }}><Head title={nice(m + '-01', { month: 'long', year: 'numeric' })} /><div className="tilegrid ev2">{next.filter(e => e.from.startsWith(m)).map(e => <EventTile key={e.id} e={e} />)}</div></section>)}
      {l.length ? null : <div className="note"><b>Nothing listed yet.</b>New dates appear here as committees announce them.</div>}
      {kind === 'all' && feed.news.length ? <section className="town"><Head title="Around town" sub="Headlines from local papers that may interest visitors. Each opens the newspaper’s own site." /><ul>{feed.news.slice(0, 8).map(n => <Out key={n.url} n={n} />)}</ul></section> : null}
      <div className="askband"><div><h2>Kambala race day</h2><p>All race dates, where to watch live, and how to stay safe at the track.</p></div><a className="btn tur" href="#kambala">Open the Kambala page</a></div>
      <p className="small soft">Dates come from Udupi Tourism, published calendars and newspapers, and can move. Confirm with the organisers before you travel.</p></div></>
}
function BigEvent() {
  const { events } = use(), e = upcoming(events).find(x => x.big); if (!e) return null
  const n = daysTo(e.from)
  return <section className="big"><div className="pic"><Art id="statue" subject="mahamastaka" title="Bahubali of Karkala being anointed" /></div><div className="txt"><span className="count">{n > 0 ? `${n} days` : 'On now'}</span><h2>Bahubali of Karkala, once in twelve years</h2><p>From {nice(e.from, { day: 'numeric', month: 'long' })} to {nice(e.to)}, priests will pour water, milk, sandal and saffron over the 42-foot statue.</p>
    <div className="acts"><a className="btn" href="#story-mahamastaka">See what happens</a><a className="btn line" href={`#plan`} onClick={() => store.set('start', e.from)}>Plan these dates</a></div></div></section>
}

function Home() {
  const { t } = use(), pick = ['panjurli', 'christmas', 'kambala', 'ramzan', 'rathotsava', 'mahamastaka', 'yakshagana', 'monti-fest', 'hulivesha', 'duff', 'nagamandala', 'mogaveera', 'vitlapindi', 'manasthambha']
  return <>{REAL ? <PhotoHero /> : <Hero />}<Find /><Today /><Notices /><Events4Home /><section className="sec" style={{ paddingInline: 0 }}><div className="wrap"><Head title={t('traditions')} sub="Festivals, dances, crafts and customs of everyone who calls this coast home, and how to be a good guest."><a className="link" href="#stories">{t('seeAll')}</a></Head></div><Rail items={pick.map(i => TRADITIONS.find(x => x.id === i))} /></section>
    <BigEvent />
    <section className="sec foodband"><div className="wrap"><Head title="Eat like Udupi" sub="The town that gave its name to a kitchen."><a className="link" href="#food">All dishes</a></Head><div className="gogrid">{TABLES.map(x => <TableTile key={x.id} x={x} />)}</div></div></section>
    <section className="sec"><div className="wrap"><Head title="What do you feel like?"><a className="link" href="#places">{t('seeAll')}</a></Head><div className="cats">{CATS.map(([id, n, s]) => <a key={id} className="cat" href={'#places-' + id}><Art id={s} still /><span className="veil" /><b>{n}</b></a>)}</div></div></section>
    <section className="bleed sec"><div className="wrap"><Head title={t('hidden')} sub="Places most visitors drive past. Go gently, and ask before you enter."><a className="link" href="#places-hidden">{t('seeAll')}</a></Head><div className="grid">{['varanga', 'mekkekattu', 'barkur', 'kodi-bengre'].map(i => <PlaceCard key={i} p={byId[i]} />)}</div></div></section>
    <section className="sec"><div className="wrap split"><div style={{ display: 'grid', gap: 18, justifyItems: 'start' }}><h2>Tell us your days. Get a trip that works.</h2><p className="soft">Pick dates, who is coming and what you love. The planner checks the sea season, driving time and daylight, adds up the cost, and lets you change anything.</p><a className="btn" href="#plan">{t('planTrip')}</a></div><div className="mapcol"><MapBox list={PLACES.filter(p => p.must)} /></div></div></section>
    <section className="sec" style={{ background: 'var(--wash)' }}><div className="wrap"><Head title="From your door and back again" sub="Rooms, rides, things to do and people to show you around. Call, WhatsApp or book on their own site."><a className="link" href="#travel">{t('travel')}</a></Head><Services /></div></section>
    <section className="sec"><div className="wrap"><Head title={t('nearby')} sub="Day trips and stops on the way home."><a className="link" href="#places-near">{t('seeAll')}</a></Head><div className="grid">{['murudeshwar', 'agumbe', 'sringeri', 'mulki-surf'].map(i => <PlaceCard key={i} p={byId[i]} />)}</div></div></section><Stories4Home /></>
}

// Drawn district map. With a Google Maps key the app shows a real Google map instead.
const X = lng => (lng - 74.55) * 640, Y = lat => (13.98 - lat) * 640
const COAST = [[13.98, 74.575], [13.87, 74.608], [13.77, 74.628], [13.70, 74.640], [13.62, 74.668], [13.52, 74.688], [13.42, 74.692], [13.35, 74.702], [13.28, 74.722], [13.22, 74.735], [13.12, 74.762], [13.03, 74.782]]
function MapBox({ list }) {
  const g = import.meta.env.VITE_GOOGLE_MAPS_KEY
  return g ? <GMap list={list} k={g} /> : <DrawnMap list={list} />
}
function DrawnMap({ list }) {
  const [sel, set] = useState(null), pts = list.filter(p => !p.noplan && p.lat > 13.03 && p.lat < 13.98 && p.lng < 75.2)
  return <div className="map"><svg viewBox="0 0 420 620" role="group" aria-label="Map of Udupi district"><path d={`M${X(COAST[0][1])} -5` + COAST.map(([a, b]) => `L${X(b)} ${Y(a)}`).join('') + 'V640H430V-5Z'} fill="#f6e3b4" /><path d={`M${X(COAST[0][1]) + 26} -5` + COAST.map(([a, b]) => `L${X(b) + 24} ${Y(a)}`).join('') + 'V640H430V-5Z'} fill="#9ccf7c" /><path d="M300 -5C270 120 330 220 290 330S330 520 310 640H430V-5Z" fill="#4f9c62" /><path d="M360 -5C340 160 380 300 350 420S380 560 366 640H430V-5Z" fill="#2f7f47" />
    <path d={'M' + COAST.map(([a, b]) => `${X(b) + 14} ${Y(a)}`).join('L')} stroke="#c8102e" strokeWidth="3" fill="none" strokeDasharray="8 5" />{[['Udupi', 13.34, 74.80], ['Kundapura', 13.627, 74.75], ['Karkala', 13.17, 75.0], ['Byndoor', 13.90, 74.69], ['Hebri', 13.52, 74.97]].map(([n, a, b]) => <text key={n} x={X(b)} y={Y(a)} fontSize="15" fontWeight="700" fill="#1b1718" textAnchor="middle" stroke="#fffdf6" strokeWidth="4" paintOrder="stroke">{n}</text>)}<text x="22" y="330" fontSize="16" fill="#07525f" fontWeight="600" transform="rotate(-80 22 330)">Arabian Sea</text>
    {pts.map(p => <g key={p.id} className="pin" role="button" tabIndex={0} aria-label={p.name} transform={`translate(${X(p.lng)} ${Y(p.lat)})`} onClick={() => set(p)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(p) } }}><circle r="17" fill="transparent" /><path d="M0 2C-9 -8 -10 -13 -10 -16A10 10 0 0110 -16C10 -13 9 -8 0 2Z" fill={sel?.id === p.id ? '#1b1718' : p.hidden ? '#1f7a4d' : '#c8102e'} stroke="#fffdf6" strokeWidth="1.6" /><circle cy="-16" r="3.6" fill="#fffdf6" /></g>)}</svg>
    {sel ? <div className="pincard"><div className="th"><Art key={sel.id} id={sel.scene} subject={sel.id} still /></div><div><h3>{sel.name}</h3><span style={{ display: 'flex', gap: 16 }}><a className="link" href={'#place-' + sel.id}>Read more</a><a className="link" href={directions(sel)} target="_blank" rel="noreferrer">Directions</a></span></div></div> : null}</div>
}
let gload
function GMap({ list, k }) {
  const el = useRef(), [bad, setBad] = useState(false)
  useEffect(() => {
    gload ||= new Promise((ok, no) => { window.__gm = ok; const s = document.createElement('script'); s.src = `https://maps.googleapis.com/maps/api/js?key=${k}&callback=__gm&loading=async&region=IN`; s.onerror = no; document.head.append(s) })
    window.gm_authFailure = () => setBad(true)
    gload.then(() => { if (!el.current) return; const G = window.google.maps, m = new G.Map(el.current, { center: { lat: 13.45, lng: 74.8 }, zoom: 9, streetViewControl: false }), box = new G.InfoWindow()
      for (const p of list.filter(p => !p.noplan)) { const mk = new G.Marker({ map: m, position: { lat: p.lat, lng: p.lng }, title: p.name }); mk.addListener('click', () => { const d = document.createElement('div'), h = document.createElement('b'), a = document.createElement('a'); h.textContent = p.name; a.href = '#place-' + p.id; a.textContent = 'Read more'; d.append(h, document.createElement('br'), a); box.setContent(d); box.open({ map: m, anchor: mk }) }) } }).catch(() => setBad(true))
  }, [list, k])
  return bad ? <DrawnMap list={list} /> : <div className="gmap" ref={el} aria-label="Google map" />
}

function Places({ sub }) {
  const { places, t } = use(), [taluk, setTaluk] = useState(''), [q, setQ] = useState(''), [view, setView] = useState('list'), cat = sub || 'all'
  const list = (cat === 'near' ? places.filter(p => p.cat === 'near') : places.filter(p => p.cat !== 'near')).filter(p => (cat === 'all' || cat === 'near' || (cat === 'hidden' ? p.hidden : p.cat === cat)) && (!taluk || p.taluk === taluk) && (!q || [p.name, p.kn, p.short, p.taluk].join(' ').toLowerCase().includes(q.toLowerCase())))
  return <div className="wrap" style={{ paddingBottom: 70 }}><div className="pagehead"><h1>{t('places')}</h1><p>All seven taluks, and the neighbours worth a detour.</p></div>
    <div className="filters"><div className="chips">{[['all', 'All'], ['hidden', 'Little known'], ...CATS, ['near', 'Outside the district']].map(([id, n]) => <a key={id} className="chip" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }} role="button" aria-pressed={cat === id} href={id === 'all' ? '#places' : '#places-' + id}>{n}</a>)}</div>
      <div className="chips"><input id="placeq" className="plain" style={{ flex: '1 1 220px', width: 'auto' }} type="search" placeholder="Filter by name" aria-label="Filter by name" value={q} onChange={e => setQ(e.target.value)} />{cat !== 'near' ? <select id="taluk" className="plain" style={{ flex: '0 1 190px', width: 'auto' }} value={taluk} onChange={e => setTaluk(e.target.value)} aria-label="Taluk"><option value="">All taluks</option>{TALUKS.map(x => <option key={x}>{x}</option>)}</select> : null}{cat !== 'near' ? ['list', 'map'].map(v => <button key={v} className="chip" aria-pressed={view === v} onClick={() => setView(v)}>{v === 'list' ? 'List' : 'Map'}</button>) : null}</div></div>
    <p className="soft small" style={{ marginBottom: 16 }} aria-live="polite">{list.length} {list.length === 1 ? 'place' : 'places'}</p>
    {!list.length ? <div className="note"><b>No place matches.</b>Clear the name or choose another taluk.</div> : view === 'map' && cat !== 'near' ? <div style={{ maxWidth: 560 }}><MapBox list={list} /></div> : <div className="grid">{list.map(p => <PlaceCard key={p.id} p={p} />)}</div>}
    {live ? <Nominate /> : null}</div>
}
function Nominate() {
  const [open, setOpen] = useState(false), [msg, setMsg] = useState('')
  const go = async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); try { const sent = await nominate(f); setMsg(sent ? 'Thank you. The team will visit before it is published.' : 'Saved on this device. It will reach the team once the live system is connected.'); setOpen(false) } catch (x) { setMsg(x.message) } }
  return <div className="note" style={{ marginTop: 44 }}><h3>Is your village’s story missing?</h3><p>Tell us about a shrine, stone, tree, tank or custom that visitors should know.</p>{msg ? <p role="status"><b>{msg}</b></p> : null}{open ? <form onSubmit={go} style={{ display: 'grid', gap: 12, marginTop: 14, maxWidth: 560 }}><label className="field">Place or custom<input id="n-place" name="place" required minLength={2} maxLength={120} /></label><label className="field">Village<input id="n-village" name="village" required minLength={2} maxLength={120} /></label><label className="field">What should people know?<textarea id="n-story" name="story" rows={3} maxLength={2000} /></label><div><button className="btn">Send the place</button></div></form> : <button className="link" onClick={() => setOpen(true)}>Suggest a place</button>}</div>
}

const cut = (x, n) => x.length <= n ? x : x.slice(0, x.lastIndexOf(' ', n)).replace(/[,.;:]$/, '') + '…'
function Reader({ id, close }) {
  const d = useRef(), x = nameOf(id), s = STORIES[id], here = location.hash.endsWith('-' + id), isT = TRADITIONS.some(t => t.id === id)
  useEffect(() => { d.current.showModal(); const f = () => d.current?.close(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return <dialog className="reader" ref={d} onClose={close} onClick={e => e.target === d.current && d.current.close()} aria-label={x.name}><div className="rpic"><Art id={x.scene} subject={id} title={x.name} /><button className="round" aria-label="Close" onClick={() => d.current.close()}><Ic n="x" /></button><h2>{x.name.split(',')[0]}</h2></div>
    <div className="rtext"><p className="lead2">{s.known}</p>{s.tale ? <><h3>The story people tell</h3><p>{s.tale}</p></> : null}<h3>Did you know?</h3><ul>{s.facts.map(f => <li key={f}>{f}</li>)}</ul><h3>Learn more</h3><div className="chips">{learn(id, x.name.split(',')[0]).map(([n, u]) => <a key={u + n} className="chip lk" href={u} target="_blank" rel="noreferrer">{n}</a>)}</div>{here ? null : <a className="btn" href={(isT ? '#story-' : '#place-') + id}>{isT ? 'About this tradition' : 'Visit this place'}</a>}</div></dialog>
}
const StoryCard = ({ id, open, head, text }) => { const x = nameOf(id); return <button className="tile" onClick={() => open(id)}><Art id={x.scene} subject={id} /><span className="veil" /><span className="tcap"><b>{head || x.name.split(',')[0]}</b><span>{text}</span><em>Read more</em></span></button> }
function More({ id }) {
  const s = STORIES[id], [on, set] = useState(null); if (!s) return null
  return <section className="morebox"><div className="wrap"><Head title="Stories and facts" /></div><Rail label="Stories and facts"><StoryCard id={id} open={set} head={s.tale ? 'The story people tell' : 'Known for'} text={cut(s.tale || s.known, 110)} />{s.facts.map((f, i) => <button key={f} className={'tile fact f' + i} onClick={() => set(id)}><span className="tcap"><b>Did you know?</b><span>{f}</span><em>Read more</em></span></button>)}
    <div className="tile fact f3"><div className="tcap"><b>Learn more</b><ul>{learn(id, nameOf(id).name.split(',')[0]).map(([n, u]) => <li key={u + n}><a href={u} target="_blank" rel="noreferrer">{n}</a></li>)}</ul></div></div></Rail>{on ? <Reader id={on} close={() => set(null)} /> : null}</section>
}
function Stories4Home() {
  const [on, set] = useState(null), pick = ['krishna-matha', 'panjurli', 'kollur', 'nagamandala', 'st-marys-island', 'bobbarya', 'balindra', 'mahamastaka', 'chaturmukha', 'attur', 'barkur']
  const n = Math.floor(Date.now() / 864e5) % pick.length, l = [...pick.slice(n), ...pick.slice(0, n)]
  return <section className="morebox home"><div className="wrap"><Head title="Stories of Udupi" sub="Legends and little-known facts, one tap away." /></div><Rail label="Stories of Udupi">{l.map(id => <StoryCard key={id} id={id} open={set} text={cut(STORIES[id].tale || STORIES[id].known, 96)} />)}</Rail>{on ? <Reader id={on} close={() => set(null)} /> : null}</section>
}
const Poster = ({ back, backText, name, kn, lead, art, note }) => { const { t } = use(); return <header className="poster"><div className="pic">{art}</div><span className="veil" /><div className="wrap words"><a className="crumb" href={back}><Ic n="left" />{backText || t('back')}</a><div className="ptxt"><div className="kn" lang="kn">{kn}</div><h1>{soft(name)}</h1><p className="lead">{lead}</p>{note ? <p className="pnote">Photo: {note}</p> : null}</div></div></header> }
function Place({ id }) {
  const { places, saved, toggle, t, trip, setTrip, toast, media } = use(), p = places.find(x => x.id === id)
  if (!p) return <Missing />
  const on = saved.includes(id), shut = p.sea && seaClosed(iso(new Date())), pics = [...(PHOTOS[id] || []).slice(1).map(p => ({ id: p.src, kind: 'photo', url: p.src, alt: p.alt, note: p.note })), ...media.filter(m => m.subject === id).slice(1)]
  const near = places.filter(x => x.id !== id && !x.noplan).map(x => [x, Math.hypot(x.lat - p.lat, x.lng - p.lng)]).sort((a, b) => a[1] - b[1]).slice(0, 4).map(x => x[0])
  const add = () => { if (!trip) { toast('Make a trip first, then add places to it.'); location.hash = 'plan'; return } if (trip.plan.some(d => d.stops.includes(id))) return toast('Already in your trip'); const i = trip.plan.reduce((b, d, n) => d.stops.length < trip.plan[b].stops.length ? n : b, 0); setTrip({ ...trip, plan: trip.plan.map((d, n) => n === i ? { ...d, stops: [...d.stops, id] } : d) }); toast(`Added to day ${i + 1}`) }
  return <article className="detail"><Poster back={p.cat === 'near' ? '#places-near' : '#places'} name={p.name} kn={p.kn} lead={p.short} note={PHOTOS[id]?.[0].note} art={<Art id={p.scene} subject={id} title={p.name} />} /><div className="stripe" /><div className="wrap"><div className="body"><div className="main"><p className="tell">{p.story}</p>{shut ? <div className="note" style={{ marginTop: 18 }}><b>Usually closed now</b>Boats and water sports normally stop from 15 May to 15 September.</div> : null}<div className="note" style={{ marginTop: 18 }}><b>Good to know</b>{p.tip}</div>
    {pics.length ? <div className="galleryrow" style={{ marginTop: 20 }}>{pics.map(m => m.kind === 'photo' ? <figure key={m.id}><img src={m.url} alt={m.alt} loading="lazy" />{m.note ? <figcaption>{m.note}</figcaption> : null}</figure> : <video key={m.id} src={m.url} controls preload="none" />)}</div> : null}</div>
    <aside className="side"><div className="acts">{p.noplan ? <a className="btn" href="#help">Contact the tourism office</a> : <a className="btn" href={directions(p)} target="_blank" rel="noreferrer">{t('directions')}</a>}<button className="btn line" aria-pressed={on} onClick={() => toggle(id)}>{on ? t('savedOne') : t('save')}</button>{p.noplan ? null : <button className="btn line" onClick={add}>{t('addTrip')}</button>}</div>
      <dl className="facts"><div><dt>Where</dt><dd>{p.taluk}{p.cat === 'near' ? ' district' : ' taluk'}</dd></div>{p.hours ? <div><dt>Hours</dt><dd>{p.hours}</dd></div> : null}<div><dt>Allow</dt><dd>{p.mins >= 90 ? `${Math.round(p.mins / 30) / 2} hours` : `${p.mins} minutes`}</dd></div>{p.km ? <div><dt>From Udupi</dt><dd>About {p.km} km</dd></div> : null}{p.trek ? <div><dt>Effort</dt><dd>A real walk, with a guide</dd></div> : null}<div><dt>Checked</dt><dd>{p.checked_on ? nice(p.checked_on) : 'Field check pending'}</dd></div></dl>
      <a className="link" href={maps(`restaurants near ${p.name}, ${p.taluk}`)} target="_blank" rel="noreferrer">Food nearby on Google Maps</a></aside></div></div><div className="wrap">
    <Head title="Close by" /><div className="grid" style={{ paddingBottom: 70 }}>{near.map(x => <PlaceCard key={x.id} p={x} />)}</div></div><More id={id} /></article>
}

function Stories() {
  const { t } = use(), [g, set] = useState('all')
  return <div className="wrap" style={{ paddingBottom: 70 }}><div className="pagehead"><h1>{t('stories')}</h1><p>What happens, when it happens, and how to be welcome.</p></div><div className="chips" style={{ marginBottom: 26 }}>{[['all', 'All'], ...GROUPS].map(([id, n]) => <button key={id} className="chip" aria-pressed={g === id} onClick={() => set(id)}>{n}</button>)}</div>
    <div className="grid gridwide" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,250px),1fr))' }}>{MIXED.filter(x => g === 'all' || x.group === g).map(x => <Film key={x.id} x={x} />)}</div></div>
}
function Story({ id }) {
  const { t, events, media } = use(), x = TRADITIONS.find(a => a.id === id); if (!x) return <Missing />
  const ev = events.filter(e => e.tradition === id && (e.to || e.from) >= iso(new Date())), pics = [...(PHOTOS[id] || []).slice(1).map(p => ({ id: p.src, kind: 'photo', url: p.src, alt: p.alt, note: p.note })), ...media.filter(m => m.subject === id).slice(1)]
  return <article className="detail"><Poster back="#stories" name={x.name} kn={x.kn} lead={x.short} note={PHOTOS[id]?.[0].note} art={<Art id={x.scene} subject={id} title={x.name} />} /><div className="stripe" /><div className="wrap"><div className="body"><div className="main"><p className="tell">{x.story}</p><div className="note" style={{ marginTop: 18 }}><b>Being a good guest</b>{x.visit}</div>{pics.length ? <div className="galleryrow" style={{ marginTop: 20 }}>{pics.map(m => m.kind === 'photo' ? <figure key={m.id}><img src={m.url} alt={m.alt} loading="lazy" />{m.note ? <figcaption>{m.note}</figcaption> : null}</figure> : <video key={m.id} src={m.url} controls preload="none" />)}</div> : null}</div>
    <aside className="side"><dl className="facts"><div><dt>When</dt><dd>{x.when}</dd></div><div><dt>Where</dt><dd>{x.where}</dd></div>{ev.map(e => <div key={e.id}><dt>Next</dt><dd>{nice(e.from)}{e.to ? ` to ${nice(e.to)}` : ''}{e.confirm ? <span className="soft" style={{ fontWeight: 400 }}><br />Confirm with the organiser</span> : null}</dd></div>)}</dl><div className="acts">{id === 'kambala' ? <a className="btn" href="#kambala">See race dates</a> : <a className="btn" href="#plan">{t('planTrip')}</a>}<a className="btn line" href={maps(x.name.split(',')[0] + ' ' + x.where.split(/[;,]/)[0] + ' Udupi')} target="_blank" rel="noreferrer">Find on Google Maps</a></div></aside></div></div>
    <div className="wrap"><Head title="More traditions" /></div><Rail items={MIXED.filter(a => a.id !== id && a.group === x.group).concat(MIXED.filter(a => a.group !== x.group)).slice(0, 8)} /><div style={{ height: 60 }} /><More id={id} /></article>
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
  return <><Poster back="#stories" name={t('kambala')} kn="ಕಂಬಳ" lead="Race dates, live video on the day, and how to watch safely." art={<Art id="kambala" subject="kambala" title="Buffalo pairs racing through water" />} /><div className="stripe" /><div className="wrap" style={{ paddingBlock: '34px 70px' }}>
    <div className="split"><div><div className="chips" style={{ marginBottom: 6 }}><button className="chip" aria-pressed={!all} onClick={() => setAll(false)}>In Udupi district</button><button className="chip" aria-pressed={all} onClick={() => setAll(true)}>All coastal races</button></div>
      {show.length ? <ul className="list">{show.map(e => <li key={e.id}><div className="date">{parse(e.from).getDate()}<small>{nice(e.from, { month: 'short', year: 'numeric' })}</small></div><div><h3><a href={'#event-' + e.id}>{e.name}</a></h3><span className="soft">{e.place}. {off(e) || inDays(e.from)}{e.confirm ? '. Date varies by source' : ''}</span></div><a className="btn line" href={maps(e.name + ' ' + e.place)} target="_blank" rel="noreferrer">{t('directions')}</a></li>)}</ul> : <div className="note" style={{ marginTop: 14 }}><b>The season has finished.</b>Races return in November.</div>}
      <p className="small soft" style={{ marginTop: 14 }}>Dates come from published 2026–27 calendars and can move. Confirm with the organising committee before you travel.</p></div>
      <div style={{ display: 'grid', gap: 20 }}><h2>On race day</h2>{now.map(e => live ? <Live key={e.id} e={e} /> : <RaceDay key={e.id} e={e} />)}{!now.length ? <p>No race is on today. On race days this space links to the live video, directions and the latest reports.</p> : null}
        <div className="note"><b>First time at a Kambala?</b>Go from late afternoon, when lights come on and finals build. Stand behind the barriers, wear shoes you can wash, and never cross the return path. Races are run under rules on animal care; report any cruelty to the organisers.</div><a className="link" style={{ justifySelf: 'start' }} href="#story-kambala">Read the story of Kambala</a></div></div></div></>
}

const LIKES = [['beach', 'Beaches'], ['temple', 'Temples'], ['heritage', 'Heritage'], ['nature', 'Falls and forest'], ['hidden', 'Little known'], ['view', 'Viewpoints'], ['museum', 'Museums']]
const Step = ({ label: l, v, set, min, max }) => <div className="field"><span>{l}</span><div className="step"><button type="button" aria-label={`Fewer: ${l}`} disabled={v <= min} onClick={() => set(v - 1)}>−</button><output aria-live="polite">{v}</output><button type="button" aria-label={`More: ${l}`} disabled={v >= max} onClick={() => set(v + 1)}>+</button></div></div>
function Planner() {
  const { trip, setTrip, toast, ask, events } = use(), today = iso(new Date()), first = store.get('start', null)
  const [o, set] = useState(() => trip ? { ...trip, plan: undefined } : { days: 3, start: first && first >= today ? first : addDays(today, 7), base: 'Udupi', likes: ['beach', 'temple'], pace: 'steady', people: 2, ride: 'taxi', level: 'comfort', kids: false, elders: false, nearby: false })
  const up = (k, v) => { const n = { ...o, [k]: v }; set(n); if (trip) setTrip(['people', 'ride', 'level'].includes(k) ? { ...trip, [k]: v } : makePlan(n)) }
  const edit = (i, stops) => setTrip({ ...trip, plan: trip.plan.map((d, n) => n === i ? { ...d, stops } : d) })
  const move = (i, n, by) => { const s = [...trip.plan[i].stops]; [s[n], s[n + by]] = [s[n + by], s[n]]; edit(i, s) }
  const b = trip ? budget(trip) : null
  const copy = async () => { try { await navigator.clipboard.writeText(asText(trip)); toast('Trip copied') } catch { toast('Copy is blocked here. Use WhatsApp instead.') } }
  const ics = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([asIcs(trip)], { type: 'text/calendar' })); a.download = 'udupi-trip.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4e3) }
  return <div className="wrap"><div className="pagehead"><h1>Plan your trip</h1><p>Change anything and the days, times and cost follow.</p></div><div className="planner"><form className="panel" onSubmit={e => { e.preventDefault(); setTrip(makePlan(o)) }}>
    <div className="two"><Step label="Days" v={o.days} set={v => up('days', v)} min={1} max={7} /><Step label="People" v={o.people} set={v => up('people', v)} min={1} max={16} /></div>
    <label className="field">First day<input id="p-start" type="date" min={today} value={o.start} onChange={e => e.target.value && up('start', e.target.value)} /></label>
    <label className="field">Where will you stay?<select id="p-base" value={o.base} onChange={e => up('base', e.target.value)}>{Object.keys(BASES).map(x => <option key={x}>{x}</option>)}</select></label>
    <fieldset><legend>What do you love?</legend><div className="chips">{LIKES.map(([id, n]) => <button type="button" key={id} className="chip" aria-pressed={o.likes.includes(id)} onClick={() => up('likes', o.likes.includes(id) ? o.likes.filter(x => x !== id) : [...o.likes, id])}>{n}</button>)}</div></fieldset>
    <fieldset><legend>Pace</legend><div className="chips">{[['easy', 'Easy'], ['steady', 'Steady'], ['full', 'Full days']].map(([id, n]) => <button type="button" key={id} className="chip" aria-pressed={o.pace === id} onClick={() => up('pace', id)}>{n}</button>)}</div></fieldset>
    <div>{[['elders', 'Travelling with elders (no treks)'], ['kids', 'Travelling with children'], ['nearby', 'Include places outside the district']].map(([k, n]) => <label key={k} className="check"><input type="checkbox" id={'p-' + k} checked={!!o[k]} onChange={e => up(k, e.target.checked)} />{n}</label>)}</div>
    <div className="two"><label className="field">Getting around<select id="p-ride" value={o.ride} onChange={e => up('ride', e.target.value)}>{RIDES.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label><label className="field">Budget<select id="p-level" value={o.level} onChange={e => up('level', e.target.value)}><option value="budget">Simple</option><option value="comfort">Comfortable</option><option value="premium">Premium</option></select></label></div>
    <button className="btn">{trip ? 'Start again with these choices' : 'Make my trip'}</button></form>
    <div>{!trip ? <div style={{ display: 'grid', gap: 18 }}><div style={{ aspectRatio: '16/9', overflow: 'hidden', borderRadius: 4 }}><Art id="road" /></div><h2>Your days will appear here</h2><p className="soft">Choose on the left, or press “Make my trip” to start from a balanced three days.</p></div> : <>
      {trip.plan.map((d, i) => { const tl = timeline(trip, i), ev = eventsOn(d.date, events); return <section className="day" key={d.date}><div className="dayh"><h2>Day {i + 1}</h2><span className="soft">{nice(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}. About {tl.km} km, back by {tl.back}</span></div>
        {ev.map(e => <div key={e.id} className="note" style={{ marginBottom: 8 }}><b>{e.name} is on this day</b>{e.place}. <a href={evHref(e)}>See details</a></div>)}{tl.late ? <div className="note" style={{ marginBottom: 8 }}><b>This is a long day.</b>Remove a stop to be back before 9 PM.</div> : null}
        {!d.stops.length ? <p className="soft" style={{ padding: '14px 0' }}>A free day. Add places from the Places page.</p> : tl.rows.map((r, n) => r.lunch || r.rest ? <div key={n} className="stop lite"><time>{r.time}</time><span>{r.lunch ? <>Lunch. <a href="#food">Local dishes to try</a></> : label(r).replace(r.time + ' ', '')}</span></div> : <div key={n} className="stop"><time>{r.time}</time><div className="th"><Art id={r.p.scene} subject={r.p.id} still /></div><div><h3><a href={'#place-' + r.p.id}>{r.p.name}</a></h3><span className="soft small">{r.p.id === 'st-marys-island' ? 'Boat from Malpe' : `${r.drive} min drive`}, stay until {r.end}{r.closed ? '. Usually closed on this date' : ''}</span></div><div className="ic">{(k => <><button aria-label={`Move ${r.p.name} earlier`} disabled={k === 0} style={k === 0 ? { opacity: .25 } : null} onClick={() => move(i, k, -1)}><Ic n="up" /></button><button aria-label={`Move ${r.p.name} later`} disabled={k === d.stops.length - 1} style={k === d.stops.length - 1 ? { opacity: .25 } : null} onClick={() => move(i, k, 1)}><Ic n="down" /></button><button aria-label={`Remove ${r.p.name}`} onClick={() => edit(i, d.stops.filter(x => x !== r.p.id))}><Ic n="x" /></button></>)(d.stops.indexOf(r.p.id))}</div></div>)}</section> })}
      <section className="split" style={{ background: 'var(--wash)', padding: 24, borderRadius: 8 }}><div><h3>Estimated cost for {trip.people}</h3><div className="total" style={{ margin: '8px 0 16px' }}>{rs(b.total)}</div><div className="bud">{b.items.map(([n, v]) => <div key={n}><span>{n}</span><b>{rs(v)}</b><i style={{ '--v': Math.max(1, v / Math.max(...b.items.map(x => x[1])) * 100) + '%' }} /></div>)}</div><p className="small soft" style={{ marginTop: 12 }}>A planning guide using typical prices, not a quote. Travel to Udupi is extra.</p></div>
        <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}><h3>Make it real</h3>{live ? <><button className="btn" onClick={() => ask(trip.ride === 'auto' ? 'stay' : trip.ride === 'tempo' ? 'taxi' : trip.ride)}>Request the ride</button><button className="btn line" onClick={() => ask('stay')}>Request a room</button></> : <><a className="btn" href="#travel-drive">Book a ride</a><a className="btn line" href="#travel-stay">Book a room</a></>}<a className="btn line" href={'https://wa.me/?text=' + encodeURIComponent(asText(trip))} target="_blank" rel="noreferrer">Share on WhatsApp</a><button className="btn line" onClick={copy}>Copy the trip</button>{PREVIEW || window.Capacitor?.isNativePlatform?.() ? null : <button className="btn line" onClick={ics}>Add to calendar</button>}<p className="small soft">Your trip is saved on this device.</p></div></section></>}</div></div></div>
}

const GoTile = ({ g, on, n }) => <a className="tile go" aria-current={on ? 'page' : undefined} href={'#travel-' + g.id}><Art id="beach" subject={g.cover} /><span className="veil" /><span className="tcap"><i lang="kn">{g.kn}</i><b>{g.name}</b><span>{g.lead}</span>{n ? <em>{n} to choose from</em> : null}</span></a>
const Services = () => { const { businesses } = use(), all = [...fromLive(businesses), ...DIRECTORY]; return <div className="gogrid">{GROUPS_GO.map(g => <GoTile key={g.id} g={g} n={all.filter(b => b.group === g.id).length} />)}</div> }
function Biz({ b: item }) {
  const { trip, now: feed } = use(), b = feed.dead?.includes(item.web) ? { ...item, web: '' } : item, stay = b.group === 'stay' && b.type !== 'food', wa = b.wa || (mobile(b.phone) ? '91' + b.phone : '')
  const when = trip ? ` We plan to come on ${nice(trip.start)}, ${trip.people} people.` : '', hello = `Hello ${b.name}, I am planning a trip to Udupi.${when} ` + (stay ? 'Do you have a room, and what is the price?' : b.type === 'food' ? 'Can I book a table?' : 'Are you available, and what is the price?')
  const chat = wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(hello) : '', ext = { target: '_blank', rel: 'noreferrer' }, mapq = maps(b.name.replace(/:.*/, '') + ', ' + b.area + ', Karnataka'), word = b.type === 'food' || b.type === 'office' ? 'Open website' : /udupitourism/.test(b.web) ? 'See details' : /justdial/.test(b.web) ? 'Compare now' : /uber/.test(b.web) ? 'Open Uber' : 'Book now'
  const main = b.web ? <a className="btn" href={b.web} {...ext}><Ic n="go" />{word}</a> : chat && b.type !== 'food' ? <a className="btn wa" href={chat} {...ext}><Ic n="chat" />WhatsApp</a> : b.phone ? <a className="btn" href={'tel:' + b.phone}><Ic n="call" />Call {b.type === 'food' ? 'for a table' : 'to book'}</a> : <a className="btn" href={mapq} {...ext}><Ic n="map" />Open the map</a>
  const small = [b.phone && (b.web || (chat && b.type !== 'food')) ? <a key="c" className="mini" href={'tel:' + b.phone} aria-label={`Call ${b.name}`}><Ic n="call" />Call</a> : null, chat && (b.web || b.type === 'food') ? <a key="w" className="mini w" href={chat} {...ext} aria-label={`WhatsApp ${b.name}`}><Ic n="chat" />WhatsApp</a> : null, b.web || b.phone ? <a key="m" className="mini" href={mapq} {...ext} aria-label={`${b.name} on Google Maps`}><Ic n="map" />Map</a> : null]
  return <li className={'biz b-' + b.group}><div className="bhead"><span className="bic"><Ic n={b.type} /></span><div><h3>{b.name}</h3><span className="soft">{b.area}</span></div></div><p>{b.about}{b.price ? ` From ${rs(b.price)}.` : ''}</p><div className="bfoot">{b.phone ? <a className="num" href={'tel:' + b.phone}>{pretty(b.phone)}</a> : null}<span className="soft">{b.sponsored ? 'Sponsored. ' : ''}{SRC[b.src]}</span></div><div className="bact">{main}{small.some(Boolean) ? <div className="minis">{small}</div> : null}</div></li>
}
const RIDEPIC = { taxi: 'ride-taxi', bike: 'ride-bike', auto: 'ride-auto' }
function Travel({ sub }) {
  const { t, businesses, ask } = use(), g = GROUPS_GO.find(x => x.id === sub) || GROUPS_GO[0], [type, setType] = useState('all'), [taluk, setTaluk] = useState(''), [q, setQ] = useState(''), [max, setMax] = useState(12), top = useRef()
  const all = useMemo(() => [...fromLive(businesses), ...DIRECTORY], [businesses]), mine = all.filter(b => b.group === g.id), words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const hits = mine.filter(b => (type === 'all' || b.type === type) && (!taluk || b.taluk === taluk) && words.every(w => (b.name + ' ' + b.area + ' ' + b.about).toLowerCase().includes(w)))
  // On "All", take turns between kinds so homestays do not push everything else off the page.
  const list = type !== 'all' ? hits : (() => { const by = g.types.map(([k]) => hits.filter(b => b.type === k)), out = []; for (let i = 0; out.length < hits.length; i++) by.forEach(l => l[i] && out.push(l[i])); return out })()
  const pick = v => { setType(v); setMax(12) }
  useEffect(() => { if (sub) requestAnimationFrame(() => top.current?.scrollIntoView({ block: 'start' })) }, [])
  const rides = { taxi: 'taxi', selfdrive: 'selfdrive', bike: 'bike', auto: 'auto' }
  return <><header className="gohead"><div className="wrap"><h1>Stay, ride, play, explore</h1><p>Real places and people in Udupi. Book on their own site, call, or send a WhatsApp.</p><div className="gogrid">{GROUPS_GO.map(x => <GoTile key={x.id} g={x} on={x.id === g.id} />)}</div></div></header><div className="stripe" />
    <div className="wrap" ref={top} style={{ paddingBlock: '30px 70px', scrollMarginTop: 70 }}><Head title={g.name} sub={g.lead + '.'} />
      <div className="chips types">{[['all', 'All'], ...g.types].map(([k, n]) => <button key={k} className="chip ty" aria-pressed={type === k} onClick={() => pick(k)}>{k === 'all' ? null : <Ic n={k} />}{n}<small>{k === 'all' ? mine.length : mine.filter(b => b.type === k).length}</small></button>)}</div>
      <div className="gofind"><label className="gs"><Ic n="find" /><input id="goq" type="search" placeholder="Search a name or village" aria-label="Search a name or village" value={q} onChange={e => { setQ(e.target.value); setMax(12) }} /></label><select id="gotaluk" className="plain" aria-label="Area" value={taluk} onChange={e => { setTaluk(e.target.value); setMax(12) }}><option value="">All areas</option>{TALUK_GO.map(x => <option key={x}>{x}</option>)}</select></div>
      {g.id === 'drive' ? <ul className="fares" aria-label="What rides usually cost">{RIDES.filter(r => type === 'all' || rides[type] === r.id).map(r => <li key={r.id}>{RIDEPIC[r.id] ? <img src={src(shot(RIDEPIC[r.id]))} alt="" loading="lazy" /> : <i className="ficon"><Ic n={r.id === 'selfdrive' ? 'selfdrive' : 'bus'} /></i>}<b>{rs(r.perDay)}</b><span>{r.name}, a day</span></li>)}</ul> : null}
      <p className="soft small" aria-live="polite" style={{ margin: '4px 0 14px' }}>{hits.length} {hits.length === 1 ? 'result' : 'results'}{g.id === 'drive' ? '. Prices are a guide; agree yours before you start.' : ''}</p>
      {list.length ? <ul className="bizgrid">{list.slice(0, max).map(b => <Biz key={b.id} b={b} />)}</ul> : <div className="note"><b>Nothing matches.</b>Try another area or clear the search. <a href={maps((type === 'all' ? g.name : g.types.find(x => x[0] === type)[1]) + ' ' + (q || taluk || 'Udupi'))} target="_blank" rel="noreferrer">Search on Google Maps</a></div>}
      {list.length > max ? <div className="more"><button className="btn line" onClick={() => setMax(max + 24)}>Show more ({list.length - max} left)</button></div> : null}
      {live ? <div className="askband"><div><h2>Can’t decide?</h2><p>Tell us your dates once and let local partners reply with a price.</p></div><button className="btn tur" onClick={() => ask({ stay: 'stay', drive: type === 'bike' || type === 'selfdrive' ? type : 'taxi', play: 'boat', guide: 'guide' }[g.id])}>Send one request</button></div> : null}
      <section><Head title="Getting here and going home" /><ul className="ways">{REACH.map(r => <li key={r.id}><span className="bic"><Ic n={r.id} /></span><h3>{r.name}</h3><p className="soft">{r.text}</p><a className="btn line" href={r.link[1]} target="_blank" rel="noreferrer">{r.link[0]}</a></li>)}</ul></section>
      <p className="small soft" style={{ marginTop: 34 }}>Contacts come from the Udupi Tourism register, each owner’s website or public listings, read in December 2026. We do not take a fee and have not inspected them. A WhatsApp button opens only if the owner uses it on that number. {MAIL ? <>Own one of these? <a href={'mailto:' + MAIL}>Ask us to change or remove it</a>.</> : null}</p></div></>
}
const shot = id => PHOTOS[id]?.[0], src = p => PREVIEW || !p ? p?.src : p.small
const TableTile = ({ x, on }) => <a className="tile go" aria-current={on ? 'page' : undefined} href={'#food-' + x.id}><img className="shot" src={src(shot(x.cover))} alt="" loading="lazy" /><span className="veil" /><span className="tcap"><i lang="kn">{x.kn}</i><b>{x.name}</b><span>{x.when}</span></span></a>
const Diet = ({ k }) => <span className={'diet ' + (k === 'veg' ? 'v' : 'n')}><i />{k === 'veg' ? 'Veg' : k === 'seafood' ? 'Seafood' : 'Meat'}</span>
function DishReader({ x, close }) {
  const d = useRef(), p = shot(x[5])
  useEffect(() => { d.current.showModal(); const f = () => d.current?.close(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return <dialog className="reader" ref={d} onClose={close} onClick={e => e.target === d.current && d.current.close()} aria-label={x[0]}><div className="rpic"><img className="shot" src={p?.src} alt={p?.alt || x[0]} /><button className="round" aria-label="Close" onClick={() => d.current.close()}><Ic n="x" /></button><h2>{x[0]}</h2></div>
    <div className="rtext"><p className="lead2">{x[2]}</p><p>{x[6]}</p><h3>Where to try it</h3><p>{x[7]}</p><div className="chips"><a className="btn" href={maps(x[0] + ' Udupi')} target="_blank" rel="noreferrer"><Ic n="map" />Find it near Udupi</a></div>{p?.note ? <p className="small soft">Photo: {p.note}</p> : null}</div></dialog>
}
function Food({ sub }) {
  const { t } = use(), g = TABLES.find(x => x.id === sub), [f, set] = useState('all'), [open, setOpen] = useState(null), l = FOOD.filter(x => (!g || x[4] === g.id) && (f === 'all' || x[3] === f)), kitchens = DIRECTORY.filter(b => b.type === 'food')
  return <><header className="gohead foodhead"><div className="wrap"><h1>Eat like Udupi</h1><p>The town that gave its name to a kitchen. Pick a table and sit down.</p><div className="gogrid">{TABLES.map(x => <TableTile key={x.id} x={x} on={x.id === sub} />)}</div></div></header><div className="stripe" />
    <div className="wrap" style={{ paddingBlock: '30px 70px' }}><Head title={g ? g.name : 'Every dish worth the trip'} sub={g ? `${g.when}.` : `${FOOD.length} dishes. Tap one for its story and where to try it.`}>{g ? <a className="link" href="#food">Show all dishes</a> : null}</Head>
      <div className="chips">{[['all', 'All'], ['veg', 'Vegetarian'], ['seafood', 'Seafood'], ['non-veg', 'Meat']].filter(([k]) => k === 'all' || FOOD.some(x => (!g || x[4] === g.id) && x[3] === k)).map(([id, n]) => <button key={id} className="chip ty" aria-pressed={f === id} onClick={() => set(id)}>{n}</button>)}</div>
      <div className={'dishes' + (l.length > 7 && f === 'all' ? ' mix' : '')}>{l.map(x => <button key={x[0]} className="tile dishy" onClick={() => setOpen(x)}><img className="shot" src={src(shot(x[5]))} alt="" loading="lazy" /><span className="veil" /><Diet k={x[3]} /><span className="tcap"><i lang="kn">{x[1]}</i><b>{x[0]}</b><span>{x[2]}</span></span></button>)}</div>
      <section style={{ marginTop: 54 }}><Head title="Where to eat" sub="Local favourites to begin with. Check hours before you go."><a className="link" href={maps('restaurants near me')} target="_blank" rel="noreferrer">Near me on the map</a></Head><ul className="bizgrid">{kitchens.map(b => <Biz key={b.id} b={b} />)}</ul></section>
      <div className="askband leafband"><div><h2>How to eat from a leaf</h2><p>Wash your hands, sit where you are shown, and use your right hand. Fold the leaf towards you when you finish.</p></div><a className="btn tur" href="#place-krishna-matha">The temple meal in Udupi</a></div></div>{open ? <DishReader x={open} close={() => setOpen(null)} /> : null}</>
}
function Help() {
  const { t } = use(), [done, set] = useState(() => store.get('pack', [])), tick = k => { const n = done.includes(k) ? done.filter(x => x !== k) : [...done, k]; set(n); store.set('pack', n) }, reqs = store.get('requests', [])
  return <div className="wrap" style={{ paddingBottom: 70 }}><div className="pagehead"><h1>{t('help')}</h1><p>Numbers, nearby help and everything to pack.</p></div><div className="dial">{HELP.map(([n, x]) => <a key={n} href={'tel:' + n}><b>{n}</b>{x}</a>)}</div>
    <section className="sec" style={{ paddingBottom: 0 }}><Head title="Find near me" /><div className="chips">{NEAR_ME.map(n => <a key={n} className="chip" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }} href={maps(n + ' near me')} target="_blank" rel="noreferrer">{n}</a>)}</div></section>
    <section className="sec" style={{ paddingBottom: 0 }}><Head title="Sea and forest safety" /><div className="split"><p>Swim only between lifeguard flags. Red flag means stay out. After rain, stay off rocks near waterfalls because water rises within minutes. Carry drinking water, tell someone your route, and turn back before dark.</p><p>At temples, ask before photographing people or rituals. At a naga grove or daiva shrine, do not step inside or touch anything. Take your plastic home.</p></div></section>
    <section className="sec" style={{ paddingBottom: 0 }}><Head title="Packing list" /><div className="packs">{Object.entries(PACK).map(([h, l]) => <div key={h}><h3>{h}</h3>{l.map(x => <label key={x} className="check"><input type="checkbox" checked={done.includes(x)} onChange={() => tick(x)} /><span className={done.includes(x) ? 'done' : ''}>{x}</span></label>)}</div>)}</div></section>
    {live && reqs.length ? <section className="sec" style={{ paddingBottom: 0 }}><Head title="Your booking requests" /><ul className="list">{reqs.map(r => <li key={r.code} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><div><h3>{SERVICES.find(s => s.id === r.service)?.name}</h3><span className="soft">{r.date_from ? nice(r.date_from) : ''}, {r.people} people. {r.sent ? 'Sent' : 'Not sent: saved on this device only'}</span></div><b>{r.code}</b></li>)}</ul></section> : null}</div>
}
function Saved() {
  const { saved, places, t } = use(), l = places.filter(p => saved.includes(p.id))
  return <div className="wrap" style={{ paddingBottom: 70 }}><div className="pagehead"><h1>{t('saved')}</h1></div>{l.length ? <div className="grid">{l.map(p => <PlaceCard key={p.id} p={p} />)}</div> : <div className="note"><b>Nothing saved yet.</b>Tap the heart on a place to keep it here. <a href="#places">Browse places</a></div>}</div>
}
const Privacy = () => <div className="wrap" style={{ paddingBottom: 70 }}><div className="pagehead"><h1>Privacy</h1></div><div style={{ display: 'grid', gap: 14, maxWidth: 720 }}><p><b>We do not ask for your name, phone number or an account, and we do not track you.</b></p><p>Saved places, trips, packing lists and your language stay on your own device. Clearing the app’s data removes them.</p>{live ? <p>When you send a booking request, we receive your name, phone number, dates and notes. They are used only to answer that request, are seen only by staff and the partner who serves you, and are deleted within 180 days.</p> : <p>Booking buttons connect you straight to the owner: their website, phone or WhatsApp. What you tell them is between you and them.</p>}<p>The app downloads its event list from its own website. The company that hosts that website sees your internet address, as with any site.</p><p>Maps, videos, news and booking links open other companies’ sites or apps, which have their own policies.</p>{MAIL ? <p>Questions: <a href={'mailto:' + MAIL}>{MAIL}</a></p> : null}<p className="soft small">Last changed on 24 December 2026.</p></div></div>
const Credits = () => <div className="wrap" style={{ paddingBottom: 70 }}><div className="pagehead"><h1>Photo credits</h1></div><ul className="list">{Object.entries(OWN).flatMap(([id, l]) => l.map(p => <li key={p.src} style={{ gridTemplateColumns: '110px minmax(0,1fr)' }}><img src={PREVIEW ? p.src : p.small} alt="" style={{ width: 110, height: 76, objectFit: 'cover' }} loading="lazy" /><div><h3>{p.alt}</h3><span className="soft">{p.by}, {p.licence}{/^https:/.test(p.source) ? <>. <a href={p.source} target="_blank" rel="noreferrer">Source</a></> : ''}. Resized.</span></div></li>))}</ul></div>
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

// One faulty page must never take the whole app down.
class Safe extends Component { state = { bad: false }; static getDerivedStateFromError() { return { bad: true } } render() { return this.state.bad ? <div className="wrap sec"><h1>This page could not open</h1><p style={{ margin: '12px 0 20px' }}>The rest of the app still works. Close and open it again if this stays.</p><a className="btn" href="#home">Go home</a></div> : this.props.children } }
const VIEWS = { home: Home, places: Places, place: Place, stories: Stories, story: Story, events: Events, event: Event, kambala: Kambala, plan: Planner, travel: Travel, food: Food, help: Help, saved: Saved, privacy: Privacy, credits: Credits }
const parseHash = () => { const h = location.hash.slice(1) || 'home', i = h.indexOf('-'); if (h.startsWith('people')) return ['stories']; return i < 0 ? [h] : [h.slice(0, i), h.slice(i + 1)] }
function Menu({ close, lang, setLang, here }) {
  const { t, events, saved } = use(), d = useRef(), e = upcoming(events)[0]
  useEffect(() => { d.current.showModal(); const f = () => d.current?.close(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const row = [['places', 'krishna-matha'], ['stories', 'bhuta-kola'], ['events', 'kambala'], ['food', 'food-dosa'], ['travel', 'ride-auto'], ['plan', 'kaup-lighthouse']]
  return <dialog className="menu" ref={d} onClose={close} onClick={x => (x.target === d.current || x.target.closest('a')) && d.current.close()} aria-label="Menu"><div className="msheet"><div className="mtop"><span className="logo"><Logo /><Word lang={lang} /></span><button className="round" aria-label="Close the menu" onClick={() => d.current.close()}><Ic n="x" /></button></div>
    <nav className="mgrid" aria-label="All pages">{row.map(([k, p]) => <a key={k} href={'#' + k} aria-current={here === k ? 'page' : undefined}><img src={src(shot(p))} alt="" /><b>{t(k)}</b></a>)}</nav>
    {e ? <a className="mnext" href={evHref(e)}><span className={isNow(e) ? 'evtag on' : 'evtag'}>{isNow(e) ? 'On now' : inDays(e.from)}</span><b>{e.name}</b><span>{e.place}</span></a> : null}
    <nav className="mlist" aria-label="More pages"><a href="#places-hidden"><Ic n="places" />{t('hidden')}</a><a href="#saved"><Ic n="heart" />{t('saved')}{saved.length ? <small>{saved.length}</small> : null}</a><a href="#help"><Ic n="call" />{t('help')}</a></nav>
    <div className="mlang" role="group" aria-label="Language">{LANGS.map(([k, n]) => <button key={k} lang={k} aria-pressed={lang === k} onClick={() => setLang(k)}>{n}</button>)}</div></div></dialog>
}
export default function App() {
  const [route, setRoute] = useState(parseHash), [lang, setLang] = useState(() => store.get('lang', 'en')), [saved, setSaved] = useState(() => store.get('saved', [])), [trip, setT] = useState(() => store.get('trip', null)), [asking, ask] = useState(null), [note, setNote] = useState(''), [menu, setMenu] = useState(false), main = useRef()
  const [data, setData] = useState({ places: ALL, events: null, board: [], businesses: [], media: [] }), [now, setNow] = useState(first), [, tick] = useState(0)
  const events = data.events || now.events
  useEffect(() => { const f = () => { setRoute(parseHash()); scrollTo(0, 0); main.current?.focus({ preventScroll: true }) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  useEffect(() => { document.documentElement.lang = lang; store.set('lang', lang) }, [lang])
  useEffect(() => { if (!live) return; let stop = () => {}
    const pull = () => loadLive().then(d => { if (!d) return; const next = { places: d.places.length ? d.places : ALL, events: d.events.length ? d.events.map(e => ({ ...e, from: e.date_from, to: e.date_to })) : null, board: d.status, businesses: d.businesses, media: d.media }; setData(next); store.set('cache', next) }).catch(() => { const c = store.get('cache', null); if (c) setData(c) })
    pull(); watchLive(pull).then(f => { stop = f }); return () => stop() }, [])
  // New events arrive on opening, on coming back to the app, and every ten minutes while it stays open. The clock moves on too, so "Tomorrow" becomes "On now" at midnight.
  useEffect(() => { let last = 0; const pull = () => { tick(n => n + 1); if (document.hidden || Date.now() - last < 6e4) return; last = Date.now(); refresh(window.Capacitor?.isNativePlatform?.()).then(j => j && setNow(j)).catch(() => {}) }; pull(); const i = setInterval(pull, 6e5); document.addEventListener('visibilitychange', pull); addEventListener('online', pull); return () => { clearInterval(i); document.removeEventListener('visibilitychange', pull); removeEventListener('online', pull) } }, [])
  const toast = m => { setNote(m); clearTimeout(toast.t); toast.t = setTimeout(() => setNote(''), 3200) }
  const setTrip = x => { setT(x); store.set('trip', x) }, toggle = id => { const n = saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id]; setSaved(n); store.set('saved', n) }
  const t = tr(lang), V = VIEWS[route[0]] || Missing, tab = { place: 'places', story: 'stories', }[route[0]] || route[0]
  useEffect(() => { const n = route[0] === 'place' ? data.places.find(p => p.id === route[1])?.name : route[0] === 'story' ? TRADITIONS.find(x => x.id === route[1])?.name : route[0] === 'event' ? events.find(e => e.id === route[1])?.name || 'Event' : route[0] === 'home' ? '' : (route[0] === 'food' && TABLES.find(x => x.id === route[1])?.name) || tr('en')(route[0]); document.title = n ? `${n} | Udupi Darshana` : 'Udupi Darshana, from the sea to the Ghats' }, [route, data])
  const cur = k => (tab === k || route[0] === k ? 'page' : undefined)
  return <Ctx.Provider value={{ ...data, events, now, lang, t, saved, toggle, trip, setTrip, toast, ask }}><a className="skip" href="#main" onClick={e => { e.preventDefault(); main.current.focus() }}>Skip to content</a><header className="top"><div className="wrap"><a className="logo" href="#home" aria-label="Udupi Darshana, home"><Logo /><Word lang={lang} /></a><nav aria-label="Main">{['places', 'stories', 'events', 'food', 'travel', 'plan'].map(k => <a key={k} href={'#' + k} aria-current={route[0] === k || (route[0] === 'place' && k === 'places') || (route[0] === 'story' && k === 'stories') || (['kambala', 'event'].includes(route[0]) && k === 'events') ? 'page' : undefined}>{t(k)}</a>)}</nav><button className="burger" aria-label="Open the menu" aria-haspopup="dialog" onClick={() => setMenu(true)}><span>Menu</span><i /></button></div></header>{menu ? <Menu close={() => setMenu(false)} lang={lang} setLang={setLang} here={route[0]} /> : null}
    <main ref={main} tabIndex={-1} style={{ outline: 'none' }}><Safe key={route.join('-')}><V id={route[1]} sub={route[1]} /></Safe></main>
    <div className="stripe" /><footer><div className="wrap"><div><div className="fmark"><Logo /><h2>{BRAND[lang].join(' ')}</h2></div><p><b>Darshana</b> is Sanskrit for seeing, or a holy sight. The shankha in our symbol comes from the sea and is blown in the temple.</p><p className="soft" style={{ marginTop: 8 }}>{REAL ? '' : 'Artwork is original. '}Times, prices and dates can change, so confirm before you travel.{PREVIEW ? ' This version is a preview.' : ''} An independent guide, not a government app. Weather by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>.</p></div><div>{['places', 'stories', 'events', 'food'].map(k => <a key={k} href={'#' + k}>{t(k)}</a>)}</div><div>{['plan', 'travel', 'help', 'saved'].map(k => <a key={k} href={'#' + k}>{t(k)}</a>)}<a href="#privacy">Privacy</a>{REAL ? <a href="#credits">Photo credits</a> : null}</div></div></footer>
    <nav className="tabs" aria-label="Main">{['home', 'places', 'stories', 'plan', 'travel'].map(k => <a key={k} href={'#' + k} aria-current={cur(k)}><Ic n={k} />{t(k)}</a>)}</nav>{asking ? <Ask kind={asking} close={() => ask(null)} /> : null}{note ? <div className="toast" role="status">{note}</div> : null}</Ctx.Provider>
}
