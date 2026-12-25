// Turns the public pages the robot reads into events, visitor notices and town news. Pure functions: nothing here goes online.
const MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
const M = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?'
const D = '(\\d{1,2})(?:st|nd|rd|th)?(?!\\d)'
const day = 864e5, two = n => String(n).padStart(2, '0')
export const isoIST = (t = Date.now()) => new Date(+new Date(t) + 198e5).toISOString().slice(0, 10)
export const add = (s, n) => new Date(Date.parse(s) + n * day).toISOString().slice(0, 10)
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '–', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…' }
const chr = n => { try { return n > 31 ? String.fromCodePoint(n) : ' ' } catch { return '' } }
const dec = s => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (m, h, d, n) => h ? chr(parseInt(h, 16)) : d ? chr(+d) : ENT[n] ?? m)
// Plain text only: tags are removed before and after decoding, so nothing from another site can add code to ours.
export const text = (s = '') => dec(dec(s.replace(/<!\[CDATA\[|\]\]>/g, '')).replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]*>/g, ' ')).replace(/[<>\u0000-\u001f\u200b\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()
export const link = (u, host) => { try { const x = new URL(text(u), 'https://' + host); return x.protocol === 'https:' && !x.username && (x.hostname === host || x.hostname === 'www.' + host || 'www.' + x.hostname === host) ? x.href : null } catch { return null } }

const mk = (d, m, y, ref) => {
  const i = MON.indexOf(m.slice(0, 3).toLowerCase()); if (i < 0 || d < 1 || d > 31) return null
  const f = Y => { const x = new Date(Date.UTC(Y, i, d)); return x.getUTCDate() === +d ? `${Y}-${two(i + 1)}-${two(d)}` : null }
  if (y) return f(+y)
  const Y = +ref.slice(0, 4), a = f(Y); return a && a < add(ref, -45) ? f(Y + 1) : a
}
const SEP = '\\s*(?:-|–|—|to|and|&|till|until|through)\\s*', LIST = `${D}(?:\\s*,\\s*${D})*`, YR = '(?:,?\\s*(20\\d\\d))?'
const FORMS = [
  [new RegExp(`${M}\\s*${D}${YR}${SEP}(?:on\\s+)?${M}\\s*${D}${YR}`, 'i'), m => [m[2], m[1], m[3] || m[6], m[5], m[4], m[6] || m[3]]],
  [new RegExp(`${D}\\s+${M}${YR}${SEP}${D}\\s+${M}${YR}`, 'i'), m => [m[1], m[2], m[3] || m[6], m[4], m[5], m[6] || m[3]]],
  [new RegExp(`${M}\\s*${LIST}${SEP}${D}${YR}`, 'i'), m => [m[2], m[1], m[5], m[4], m[1], m[5]]],
  [new RegExp(`${LIST}${SEP}${D}\\s+(?:of\\s+)?${M}${YR}`, 'i'), m => [m[1], m[4], m[5], m[3], m[4], m[5]]],
  [new RegExp(`${M}\\s*${D}${YR}`, 'i'), m => [m[2], m[1], m[3]]],
  [new RegExp(`${D}\\s+(?:of\\s+)?${M}${YR}`, 'i'), m => [m[1], m[2], m[3]]],
]
// First date or range in a sentence. `ref` is the day it was written, used when the year is missing.
export function dates(s, ref) {
  let best = null
  for (const [re, f] of FORMS) { const m = re.exec(s); if (!m || (best && m.index >= best.i)) continue
    const [d, mo, y, d2, m2, y2] = f(m), from = mk(d, mo, y, ref); if (!from) continue
    let to = d2 ? mk(d2, m2, y2, ref) : null; if (to && to < from && !y2) to = add(to, 365).slice(0, 4) + to.slice(4)
    if (to && (to <= from || Date.parse(to) - Date.parse(from) > 75 * day)) { if (to !== from) continue; to = null }
    best = { i: m.index, end: m.index + m[0].length, from, ...(to ? { to } : {}) } }
  return best
}

export const TOWN = 'Udupi|Malpe|Manipal|Kaup|Kapu|Karkala|Kundapura?|Koteshwara?|Byndoor|Baindur|Brahmavara?|Hebri|Kollur|Padubidri|Hejamadi|Uchila|Yermal|Katapadi|Shirva|Saligrama|Barkur|Kalyanpura?|Kallianpur|Maravanthe|Trasi|Gangolli|Hangarkatta|Kota|Mandarthi|Kamalashile|Shankaranarayana|Siddapura|Perdoor|Hiriyadka|Ajekar|Bailur|Nitte|Belman|Attur|Miyar|Santhekatte|Parkala|Padukere|Kodi|Udyavara?|Pajaka|Someshwara|Agumbe'
const HERE = new RegExp(`\\b(?:${TOWN}|St\\.? Mary.s Island)\\b`, 'i'), HERE_KN = /ಉಡುಪಿ|ಮಲ್ಪೆ|ಮಣಿಪಾಲ|ಕಾಪು|ಕಾರ್ಕಳ|ಕುಂದಾಪುರ|ಬೈಂದೂರು|ಬ್ರಹ್ಮಾವರ|ಹೆಬ್ರಿ|ಕೊಲ್ಲೂರು|ಕೋಟೇಶ್ವರ|ಸಾಲಿಗ್ರಾಮ|ಪಡುಬಿದ್ರಿ/
const FEST = /\b(?:\w*fest|festival|\w*uts[ah]?av[a]?|\w*otsava|habba|parba|jatr[ae]|kambala|yakshagana|exhibition|expo|mela|carnival|concert|marathon|beach run|\d+k run|rath(?:a|otsava)|dasara|car festival|mahamastakabhisheka|brahmakalasha\w*|air ?show|boat race|sand art|kite|flower show|food fair|book fair|trade fair|regatta|triathlon|championships?|\w*parva|nritya\w*|music(?:al)? (?:night|evening)|nemotsava|kola|paryaya|feast|christmas|deepavali|ganeshotsava)\b/i
const FEST_KN = /ಉತ್ಸವ|ಜಾತ್ರೆ|ಕಂಬಳ|ಯಕ್ಷಗಾನ|ಹಬ್ಬ|ಮೇಳ|ರಥೋತ್ಸವ|ಪರ್ಬ|ಬ್ರಹ್ಮಕಲಶ|ನೇಮೋತ್ಸವ|ಪ್ರವಾಸಿ|ಬೀಚ್|ದಸರಾ|ಕ್ರಿಸ್‌?ಮಸ್/
const VISIT = /\b(?:beach|islands?|temple|matha?|mutt|church|basilica|basadi|mosque|dargah|heritage|museum|touris[mt]s?|waterfalls?|falls|lighthouse|sea walk|houseboats?|boat(?:ing| rides?)|trek\w*|food|cuisine|art|dance|theatre|handloom|saree|train|vande bharat|airport|flight|bus service|darshan)\b/i
// Not for a holiday app: crime, deaths, politics, disputes. Checked on headlines.
const NO = /\b(?:di(?:es|ed|e)|dead|death|kill\w*|murder\w*|accident|crash\w*|injur\w*|drown\w*|suicide|arrest\w*|police (?:case|raid|nab|book)\w*|raids?|theft|thie(?:f|ves)|stolen|robber\w*|assault\w*|rape\w*|molest\w*|harass\w*|abus\w*|indecent\w*|fraud|cheat\w*|dup(?:ed|es)|scam|bribe\w*|lokayukta|court|jail\w*|fir|bail|drugs?|ganja|missing|obituary|passes away|no more|congress|bjp|jd\(?s\)?|sdpi|mla|mp|mlc|minister|poll|election\w*|party|tender|demand\w*|urg(?:e|es|ed)|condemn\w*|slam\w*|flay\w*|backs?|oppos\w*|memorandum|dispute|clash\w*|communal|controvers\w*|hospital\w*|cancer|virus|fever|cow|beef|cattle|conversion|scheme|beneficiar\w*|pollution|protests?|strike victims|greet\w*|wish(?:es)?|condol\w*|birthday)\b/i
const NO_KN = /ಮೃತ್ಯು|ಸಾವು|ಮೃತ|ಆತ್ಮಹತ್ಯೆ|ಕೊಲೆ|ಬಂಧನ|ಅಪಘಾತ|ಢಿಕ್ಕಿ|ಡಿಕ್ಕಿ|ಪ್ರತಿಭಟನೆ|ಬಿಜೆಪಿ|ಕಾಂಗ್ರೆಸ್|ಶಾಸಕ|ಸಚಿವ|ಕಳ್ಳ|ವಂಚನೆ|ಅತ್ಯಾಚಾರ|ಪೊಲೀಸ್|ಭವಿಷ್ಯ|ಚುನಾವಣೆ|ನಿಧನ/
const SHUT = /\b(?:shut(?:s|down)?|clos(?:e|es|ed|ure)|suspend\w*|bandh|banned|ban on|diver(?:t\w*|sion)|traffic (?:curbs?|restrictions?|changes?)|(?:red|orange|yellow) alert|high waves|rough sea|swell|storm|cyclone|heavy rains?|landslid\w*|flood\w*|cancelled|canceled|postponed|called off|entry (?:barred|restricted)|no entry|power cut|reopens?|resum\w*)\b/i
const WAY = /\b(?:malpe|beach\w*|islands?|boats?|ferry|harbour|port|road|highway|nh ?\d+|ghat|bridge|temple|matha?|mutt|krishna|kollur|mookambika|falls|waterfall|bus(?:es)?|trains?|railway|airport|fest\w*|\w*utsav\w*|kambala|jatre|udupi district|coastal|tourists?|entry|traffic|town|city)\b/i
const OFF = /\b(postponed|cancelled|canceled|called off|rescheduled)\b/i
const VENUE = /\b(?:at|in|on)\s+(?:the\s+)?((?:(?:[A-Z][\w.’'&-]*|of)\s+){0,6}(?:Beach|Grounds?|Temple|Matha?|Mutt|Church|Cathedral|Basilica|Hall|Stadium|College|Auditorium|Harbour|Maidan|Kshetra|Rajangana|Park|School|Museum|Shrine|Fort|Lake|Square|Circle|Mandir))\b/
const SPOT = new RegExp(`\\b(?:${TOWN}) (?:Beach|Grounds?|Temple|Fort|Harbour|Sea Walk|Lake)\\b`)
const PAST = /\b(?:held|celebrate[sd]|concludes?d?|inaugurated|marked|observed|offered|won|wins|ends|ended|performed)\b/i

export const nameFrom = title => { let s = title.replace(/^\s*(?:udupi|kundapura?|karkala|malpe|kaup|byndoor|brahmavara?|manipal)\s*:\s*/i, '')
  const lead = new RegExp(`^(?:on\\s+)?${M}[\\s\\d,&–-]*(?:and\\s+\\d+)?\\s*:\\s*`, 'i'); s = s.replace(lead, '')
  s = s.replace(/^.*?\b(?:to host|to hold|hosts?|gears? up for|all set for|ready for|set for|prepares? for)\s+(?:an?\s+|the\s+)?/i, '').replace(/^(?:two|three|four|five|six|seven|eight|nine|ten|\d+)-day\s+(?:long\s+)?/i, '')
  s = s.replace(/\s+(?:scheduled\s+)?(?:to be (?:held|organised|organized|celebrated)|will be held|to begin|begins?|to start|starts?|to take place|slated|scheduled|kicks? off)\b.*$/i, '').replace(new RegExp(`\\s*,?\\s+(?:from|on|between)\\s+(?:${D}\\s*(?:to|and|-|–)?\\s*)*${M}.*$`, 'i'), '').replace(new RegExp(`\\s+${M}\\s*\\d.*$`, 'i'), '')
  return s.replace(/[-\s]*20\d\d$/, '').replace(/^[‘'“"]+|[’'”"]+$/g, '').trim() }
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50)
const cut = (s, n) => s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n)) + '…'
const kindOf = s => /kambala/i.test(s) ? 'kambala' : 'festival'
export const subject = s => [[/bahubali|mahamastak/i, 'mahamastaka'], [/christmas/i, 'christmas'], [/monti/i, 'monti-fest'], [/yakshagana/i, 'yakshagana'], [/saptotsava|makara/i, 'saptotsava'], [/food|cuisine/i, 'food-fishfry'], [/kambala/i, 'kambala'], [/huli|tiger|dasara|navaratri/i, 'hulivesha'], [/janmashtami|pindi/i, 'vitlapindi'], [/bisu/i, 'bisu'], [/attur|lawrence/i, 'attur-feast'], [/naga/i, 'nagamandala'], [/beach|malpe|new year|run|marathon|triathlon|boat|kite|sand/i, 'malpe-beach'], [/jatr|rath|utsava|temple|car festival|pooje|jayanti|navami|shivaratri|shashti|kalash/i, 'rathotsava']].find(([r]) => r.test(s))?.[1] || 'krishna-matha'

export function rss(xml, host) {
  return [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].slice(0, 60).map(([, x]) => { const g = t => (x.match(new RegExp(`<${t}\\b[^>]*>([\\s\\S]*?)</${t}>`, 'i')) || [])[1] || '', at = Date.parse(text(g('pubDate')))
    return { title: cut(text(g('title')), 150), url: link(g('link'), host), at: isNaN(at) ? null : at, body: text(g('description') + ' ' + g('content:encoded')).slice(0, 2400) } }).filter(i => i.title && i.url && i.at)
}
// One news item becomes at most one of: an event, a notice, a headline. Returns null when it is not for visitors.
export function sort(i, source, now = Date.now()) {
  const kn = /[\u0c80-\u0cff]/.test(i.title), ref = isoIST(i.at), today = isoIST(now), base = { title: i.title, url: i.url, source, at: new Date(i.at).toISOString() }
  if (i.at > now + 36e5 || i.at < now - 12 * day) return null
  if (kn) return !NO_KN.test(i.title) && HERE_KN.test(i.title) && FEST_KN.test(i.title) ? { news: { ...base, kn: 1 } } : null
  const start = i.body.slice(0, 700), local = HERE.test(i.title + ' ' + start); if (!local) return null
  const inT = dates(i.title, ref)
  if (OFF.test(i.title) && FEST.test(i.title)) return { off: { name: i.title, status: /postponed|rescheduled/i.test(i.title) ? 'postponed' : 'cancelled', url: i.url, source }, notice: { ...base, until: add(ref, 7) } }
  if (SHUT.test(i.title) && WAY.test(i.title) && !NO.test(i.title)) { const until = inT ? inT.to || inT.from : add(ref, 2); return until >= today ? { notice: { ...base, until, ...(inT ? { from: inT.from } : {}) } } : null }
  if (NO.test(i.title)) return null
  if (FEST.test(i.title) && !(PAST.test(i.title) && !/to be held/i.test(i.title)) && !/holiday|message|greet|wish|preparat|meeting/i.test(i.title)) {
    const d = inT || dates(start.split(/(?<=[a-z)]{2}\.)\s+(?=[A-Z])/).find(s => FEST.test(s) && dates(s, ref)) || '', ref), name = nameFrom(i.title)
    if (d && (d.to || d.from) >= today && d.from >= add(ref, -20) && d.from <= add(ref, 330) && name.length > 5 && name.length < 90) {
      const v = VENUE.exec(i.title + '. ' + i.body)?.[1] || SPOT.exec(i.title + '. ' + i.body)?.[0], town = (i.title + ' ' + start).match(HERE)[0], place = v ? (HERE.test(v) ? v : `${v}, ${town}`) : town
      return { event: { id: 'nw-' + slug(name), kind: kindOf(name), name, place, from: d.from, ...(d.to ? { to: d.to } : {}), subject: subject(i.title + ' ' + place), auto: 1, src: { name: source, url: i.url } } } } }
  return FEST.test(i.title) || VISIT.test(i.title) ? { news: base } : null
}

// The district tourism site: every card has "Event details", a date and a place.
export function official(html, host = 'www.udupitourism.com') {
  const out = new Map(), clean = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>|<!--[\s\S]*?-->/gi, '')
  for (const [a] of clean.matchAll(/<article\b[\s\S]*?<\/article>/gi)) {
    const p = a.split(/<[^>]+>/).map(text).filter(Boolean), k = p.indexOf('Event details'); if (k < 1 || !p[k + 2]) continue
    const h = text((a.match(/<h\d[^>]*>([\s\S]*?)<\/h\d>/i) || [])[1] || p[1]), d = /\bor\b|expected/i.test(p[k + 1]) ? null : dates(p[k + 1], '2000-01-01'); if (!d || d.from < '2020' || h.length > 110) continue
    const name = h.replace(/^Kambala\s*[–-]\s*(.+)$/i, '$1 Kambala').replace(/\s[–-]\sSri Krishna (?:Temple|Mutt)$/i, ''), href = (a.match(/href="([^"]+)"/) || [])[1]
    const e = { id: 'of-' + slug(name) + '-' + d.from.slice(0, 4), kind: kindOf(name), name, place: cut(p[k + 2], 90), from: d.from, ...(d.to ? { to: d.to } : {}), subject: subject(name + ' ' + p[k + 2]), auto: 1, src: { name: 'Udupi Tourism', url: (href && link(href, host)) || `https://${host}/experience/festivals-and-events` } }
    if (!out.has(e.name + e.from)) out.set(e.name + e.from, e) }
  return [...out.values()]
}

const PLAIN = new Set('sri shri shree the of and at in udupi district karkala kambala kambla festival fest celebration celebrations temple annual new day mahotsava utsava utsav parba feast across'.split(' '))
const words = s => { const w = s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(x => x.length > 2 && !PLAIN.has(x) && !/^20\d\d$/.test(x)); return new Set(w.length ? w : s.toLowerCase().split(/\W+/).filter(Boolean)) }
export const same = (a, b) => { if (a.kind !== b.kind || Math.abs(Date.parse(a.from) - Date.parse(b.from)) > 45 * day) return false
  const x = words(a.name), y = words(b.name), [s, l] = x.size <= y.size ? [x, y] : [y, x]; return [...s].every(w => l.has(w)) || ([...s].filter(w => l.has(w)).length >= 2 && a.from === b.from) }
// Order of trust: the district's own list, then dates we checked by hand, then newspapers.
export function merge(own, off, news, offs, today) {
  const out = own.map(e => ({ ...e }))
  for (const o of off) { const e = out.find(x => same(x, o)); if (!e) { out.push(o); continue }
    // firm: the organiser's own dates, which the district page has wrong
    if (e.firm) { e.src = o.src; continue }
    if (!(o.from >= e.from && (o.to || o.from) <= (e.to || e.from))) { e.from = o.from; if (o.to) e.to = o.to; else delete e.to; delete e.confirm } else if (o.from === e.from) delete e.confirm
    e.src = o.src }
  for (const n of news) { const e = out.find(x => same(x, n)); if (!e) out.push(n); else if (!e.src) e.src = n.src }
  for (const c of offs) { const w = words(c.name), e = out.find(x => { const k = [...words(x.name)]; return k.length && k.every(q => w.has(q)) && (x.kind !== 'kambala' || /kambala/i.test(c.name)) && x.from < add(today, 60) }); if (e) { e.status = c.status; e.src = { name: c.source, url: c.url } } }
  return out.filter(e => (e.to || e.from) >= add(today, -1)).sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : a.name < b.name ? -1 : 1)
}
export const alerts = (items, source, now = Date.now()) => items.filter(i => /\b(?:udupi|coastal karnataka|dakshina kannada)\b/i.test(i.title + ' ' + i.body) && i.at > now - day).map(i => ({ title: i.title, url: i.url, source, at: new Date(i.at).toISOString(), until: isoIST(now), official: 1 }))
