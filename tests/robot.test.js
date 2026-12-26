import { test, expect } from 'vitest'
import { dates, nameFrom, rss, sort, text, link } from '../robot/read.mjs'
import { run, checkLinks } from '../robot/run.mjs'
import { ALL } from '../src/data/places.js'
import { tourism, feed, NK, KN } from './samples/make.mjs'
const now = Date.parse('2026-12-24T09:52:00Z'), WX = JSON.stringify({ current: { temperature_2m: 29.6 }, daily: { precipitation_probability_max: [4], wave_height_max: [1.24] } })
const net = (o = {}) => async u => { if (u.includes('/content?')) return JSON.stringify({ at: '2026-12-24T00:00:00Z', rows: [] }); const f = u.includes('udupitourism') ? tourism : u.includes('newskarnataka') ? feed(NK) : u.includes('udupitimes') ? feed(KN, 'udupitimes.com') : u.includes('mangalorean') ? feed([['Delhi fog', 'Thu, 24 Dec 2026 06:49:00 +0000', 'x']], 'mangalorean.com') : u.includes('ndma') ? feed([['Dense fog in Punjab', 'Thu, 24 Dec 2026 06:49:00 +0000', 'x', 'https://sachet.ndma.gov.in/x']], 'sachet.ndma.gov.in') : u.includes('latitude=13.3412,') ? WXALL : WX; for (const k in o) if (u.includes(k)) { if (o[k] === null) throw new Error('down'); return o[k] } return f }
const item = (title, body = 'In Udupi.', pub = now) => ({ title, body, url: 'https://newskarnataka.com/x/', at: pub })

const WXALL = JSON.stringify(ALL.map((p, i) => ({ current: { temperature_2m: 20 + i / 10, weather_code: 3 }, daily: { time: ['2026-12-24', '2026-12-25'], weather_code: [0, 61], temperature_2m_max: [31.4, 30], temperature_2m_min: [22, 21.6], precipitation_probability_max: [0, 40] } })))
test('every place gets its own weather', async () => {
  const o = await run({ fetchText: net(), now }); expect(Object.keys(o.wx.p).length).toBe(ALL.length); expect(o.wx.p['malpe-beach']).toEqual({ t: Math.round(20 + ALL.findIndex(p => p.id === 'malpe-beach') / 10), c: 3, d: [['2026-12-24', 31, 22, 0, 0], ['2026-12-25', 30, 22, 40, 61]] })
  const bad = await run({ fetchText: net({ 'latitude=13.3412,': '{}' }), prev: o, now }); expect(bad.wx).toEqual(o.wx)
})
test('reads the ways local papers write dates', () => {
  const d = s => { const r = dates(s, '2026-12-24'); return r && [r.from, r.to].filter(Boolean).join(' ') }
  expect(d('on December 26 and 27')).toBe('2026-12-26 2026-12-27'); expect(d('December 28, 29 and 30: x')).toBe('2026-12-28 2026-12-30'); expect(d('from Dec 18 to January 31')).toBe('2026-12-18 2027-01-31')
  expect(d('30 Sept 2027 – 9 Oct 2027')).toBe('2027-09-30 2027-10-09'); expect(d('on 5th January')).toBe('2027-01-05'); expect(d('February 30')).toBe(null); expect(d('December 26, 2026')).toBe('2026-12-26'); expect(d('no date')).toBe(null)
})
test('headlines become clean names', () => {
  expect(nameFrom('Malpe Food Fest-2026 to be held on December 26 and 27')).toBe('Malpe Food Fest'); expect(nameFrom('Udupi to host three-day Sri Shankara Vijayotsava from December 28 to 30')).toBe('Sri Shankara Vijayotsava'); expect(nameFrom('December 28, 29 and 30: Sri Shankara Vijayotsava to be held in Udupi')).toBe('Sri Shankara Vijayotsava')
})
test('a full run finds, corrects and keeps order', async () => {
  const o = await run({ fetchText: net(), now }), e = n => o.events.find(x => x.name === n)
  expect(o.sources.every(s => s.ok)).toBe(true)
  expect(e('Malpe Food Fest')).toMatchObject({ place: 'Malpe Beach', from: '2026-12-26', to: '2026-12-27', src: { name: 'News Karnataka' } })
  expect(e('Mahamastakabhisheka')).toMatchObject({ id: 'ev-mahamastaka', from: '2027-02-18', to: '2027-02-28', big: 1 })
  expect(e('Saptotsava')).toMatchObject({ from: '2027-01-10', to: '2027-01-15' })
  expect(o.events.filter(x => /miyar|adve|yermal|badagabettu|kadandale/i.test(x.name)).length).toBe(5)
  expect(o.events.filter(x => /christmas/i.test(x.name)).map(x => x.from)).toEqual(['2026-12-24', '2027-12-25'])
  expect(o.events.some(x => /Janmashtami|Kodi Habba|Baradibeedu/.test(x.name))).toBe(false)
  expect(o.events.map(x => x.from)).toEqual(o.events.map(x => x.from).sort()); expect(new Set(o.events.map(x => x.id)).size).toBe(o.events.length)
  expect(o.notices.map(n => n.title)).toEqual(['Malpe fishing harbour shutdown on December 26'])
  expect(o.news.map(n => n.title).join(' ')).not.toMatch(/Dies|Congress|Lokayukta|protest|Hospital|ಪ್ರತಿಭಟನೆ|ಭವಿಷ್ಯ/)
  expect(o.news.some(n => n.kn)).toBe(true); expect(o.weather).toMatchObject({ t: 30, rain: 4, wave: 1.2 })
})
test('sources that fail never empty the app, and removed events disappear', async () => {
  const a = await run({ fetchText: net(), now }), dead = async () => { throw new Error('offline') }, b = await run({ fetchText: dead, prev: a, now: now + 36e5 })
  expect(b.events).toEqual(a.events); expect(b.news).toEqual(a.news); expect(b.sources.every(s => !s.ok && s.at === a.at)).toBe(true)
  const c = await run({ fetchText: net({ udupitourism: '<html>new design</html>' }), prev: a, now }); expect(c.events.length).toBe(a.events.length)
  const d = await run({ fetchText: net({ udupitourism: tourism.replace(/<article[^>]*aria-label="Udupi Triathlon"[\s\S]*?<\/article>/, '') }), prev: a, now }); expect(d.events.some(x => x.name === 'Udupi Triathlon')).toBe(false)
  const z = await run({ fetchText: dead, prev: a, now: Date.parse('2026-12-29T09:00:00Z') }); expect(z.events.some(x => x.name === 'Malpe Food Fest')).toBe(false); expect(z.notices).toEqual([])
  const first = await run({ fetchText: dead, now }); expect(first.events.length).toBeGreaterThan(15)
})
test('postponed and cancelled events are marked', async () => {
  const o = await run({ fetchText: net({ newskarnataka: feed([['Miyar Kambala postponed', 'Thu, 24 Dec 2026 06:49:00 +0000', 'In Karkala.'], ['Malpe Food Fest cancelled', 'Thu, 24 Dec 2026 07:49:00 +0000', 'In Malpe.'], NK.at(-1)]) }), now })
  expect(o.events.find(x => x.id === 'kb-miyar').status).toBe('postponed'); expect(o.events.find(x => x.name === 'Malpe Food Fest').status).toBe('cancelled'); expect(o.events.filter(x => x.status).length).toBe(2)
})
test('what is an event, a notice, a headline or nothing', () => {
  const k = (t, b, p) => { const r = sort(item(t, b, p), 'x', now); return r ? Object.keys(r)[0] : null }
  expect(k('Udupi Utsav begins at Malpe Beach on December 25')).toBe('event'); expect(k('Udupi Utsav from January 20 to 25')).toBe('event'); expect(k('Yakshagana festival at Rajangana', 'The festival will be held in Udupi on January 3. More.')).toBe('event')
  expect(k('Traffic diversion in Udupi town for car festival')).toBe('notice'); expect(k('St Mary’s Island boats suspended due to rough sea')).toBe('notice'); expect(k('Red alert for heavy rain in coastal Karnataka')).toBe('notice')
  expect(k('Food festival held in Udupi on December 20')).toBe('news'); expect(k('Two killed in Malpe beach accident')).toBe(null); expect(k('BJP slams minister over beach festival')).toBe(null); expect(k('Mysuru food festival on January 5', 'In Mysuru.')).toBe(null); expect(k('Malpe beach festival on December 28', 'x', now - 20 * 864e5)).toBe(null)
})
test('text from other sites cannot add code or odd links', () => {
  expect(text('<![CDATA[Hi &lt;script&gt;alert(1)&lt;/script&gt;<b>there</b>]]>')).not.toMatch(/[<>]/)
  for (const u of ['javascript:alert(1)', 'https://evil.com/a', 'http://newskarnataka.com/a', 'https://newskarnataka.com.evil.com/a', 'https://a@newskarnataka.com/']) expect(link(u, 'newskarnataka.com')).toBe(null)
  expect(link('https://www.mangalorean.com/a/', 'mangalorean.com')).toBe('https://www.mangalorean.com/a/'); expect(rss('<rss>' + '<item><title>x</title></item>', 'a.com')).toEqual([])
})
test('a business website is dropped only after three days gone, never when everything fails', async () => {
  const list = ['a', 'b', 'c', 'd'].map(x => ({ web: `https://${x}.in/` })), bad = async u => u.includes('//a.')
  let l = {}; for (let i = 0; i < 3; i++) l = await checkLinks(l, bad, list); expect(l).toEqual({ 'https://a.in/': 3 }); expect(await checkLinks(l, async () => false, list)).toEqual({}); expect(await checkLinks(l, async () => true, list)).toEqual(l)
  const o = await run({ fetchText: net(), now, prev: { raw: { links: l } } }); expect(o.dead).toEqual(['https://a.in/'])
})
test('greetings and repeated headlines are left out, also from the saved list', async () => {
  const d = 'Thu, 24 Dec 2026 06:49:00 +0000', two = feed([['Udupi: Leaders Greet on Christmas', d, 'Udupi', 'https://mangalorean.com/1/'], ['New museum opens in Udupi', d, 'Udupi', 'https://mangalorean.com/2/'], ['New museum opens in Udupi', d, 'Udupi', 'https://mangalorean.com/3/']], 'mangalorean.com')
  const o = await run({ fetchText: net({ mangalorean: two }), now, prev: { news: [{ title: 'Udupi: Leaders Greet on Christmas', url: 'https://mangalorean.com/9/', source: 'x', at: '2026-12-24T01:00:00Z' }] } })
  expect(o.news.filter(n => /museum/.test(n.title)).length).toBe(1); expect(o.news.some(n => /Greet/.test(n.title))).toBe(false)
})
