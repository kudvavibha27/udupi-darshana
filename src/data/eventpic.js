// Which photos belong to an event. The first rule that matches the name wins, then the venue.
// If nothing matches there is no photo: a plain panel is better than a picture of something else.
const BYNAME = [
  [/mahamasta/i, 'mahamastaka'], [/christmas/i, 'christmas'], [/monti/i, 'monti-fest'], [/saptotsava|makara sank/i, 'saptotsava'], [/paryaya/i, 'paryaya'],
  [/athletic|track and field/i, 'ev-athletics'], [/triathlon/i, 'ev-triathlon'], [/marathon|\b(beach|fun|road|night) run\b|\brun\b/i, 'ev-run'],
  [/food|cuisine/i, 'food-fishfry'], [/shankara (vijay|jayanti)|shankaracharya/i, 'ev-shankara'], [/yakshagana/i, 'yakshagana'], [/talamaddale/i, 'talamaddale'],
  [/mari pooj|mari puj/i, 'kaup-marigudi'], [/shivaratri|kodi habba/i, 'koteshwara'], [/madhva navami/i, 'anantheshwara'], [/madhva jayanti/i, 'pajaka'], [/narasimha jayanti/i, 'kota'],
  [/kudubi|holi\b/i, 'kudubi'], [/ugadi/i, 'ev-ugadi'], [/bisu/i, 'bisu'], [/nagamandala/i, 'nagamandala'], [/dakke ?bali/i, 'dakkebali'], [/nagara panchami|shashti|ashlesha/i, 'nagaradhane'],
  [/vitla ?pindi|janmashtami/i, 'vitlapindi'], [/ganesha|ganesh\b|gowri/i, 'ev-ganesha'], [/uchila/i, 'uchila'], [/vidyarambha|vijayadashami/i, 'kollur'], [/navaratri|dasara|sharada/i, 'navaratri'],
  [/deepotsava/i, 'lakshadeepotsava'], [/deepavali|balindra/i, 'balindra'], [/gita jayanti/i, 'krishna-matha'], [/new year/i, 'malpe-beach'], [/attur|lawrence/i, 'attur-feast'],
  [/mahav[ie]+r/i, 'mahavir-jayanti'], [/urus|\burs\b/i, 'urus'], [/ramzan|\beid\b|milad/i, 'ramzan'], [/huli ?vesha|pili ?vesha|tiger/i, 'hulivesha'], [/kola\b|nema\b/i, 'bhuta-kola'], [/kesaru/i, 'kesaru'],
]
const BYVENUE = [[/mookambika|kollur/i, 'kollur'], [/kotilinga/i, 'koteshwara'], [/marigudi/i, 'kaup-marigudi'], [/uchila/i, 'uchila'], [/mandarthi/i, 'mandarthi'], [/anegudde|kumbh?ashi/i, 'anegudde'], [/karkala.*venkat/i, 'karkala-venkataramana'], [/milagres/i, 'milagres'], [/attur/i, 'attur']]
const CHARIOT = /car festival|ratho?tsava|\bjatr[ae]|brahmakalash|temple festival/i
const LATER = [[/anantheshwara/i, 'anantheshwara'], [/krishna (matha|mutt|temple)/i, 'krishna-matha'], [/malpe/i, 'malpe-beach'], [/padukere/i, 'padukere'], [/k(a)?up beach|kapu beach/i, 'kaup-lighthouse'], [/padubidri/i, 'padubidri'], [/kodi beach/i, 'kodi-beach'], [/end ?point/i, 'end-point']]
const hit = (l, s) => l.find(([r]) => r.test(s))?.[1]
export const eventSubject = e => e.pic ? e.pic : e.kind === 'kambala' || /kambala/i.test(e.name) ? 'kambala' : e.tradition || hit(BYNAME, e.name) || hit(BYVENUE, e.name + ' ' + e.place) || (CHARIOT.test(e.name) ? 'rathotsava' : null) || hit(LATER, e.place) || null
