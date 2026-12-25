// Turns the photos folder into fast web images with credits. Refuses photos nobody has claimed or licensed.
import sharp from 'sharp'
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { ALL } from '../src/data/places.js'
import { TRADITIONS, FOOD } from '../src/data/culture.js'
const IN = process.env.PHOTOS_IN || 'photos', OUT = process.env.PHOTOS_OUT || 'public/photos', MAP = process.env.PHOTOS_MAP || 'src/data/photos.json'
const ids = new Set([...ALL, ...TRADITIONS].map(x => x.id)), names = Object.fromEntries([...ALL, ...TRADITIONS].map(x => [x.id, x.name]))
for (const x of FOOD) { ids.add(x[5]); names[x[5]] = x[0] }
for (const [k, n] of Object.entries({ 'ride-taxi': 'Toyota Innova, a common taxi here', 'ride-auto': 'Auto rickshaw in Mangaluru', 'ride-bike': 'A rental scooter', 'play-para': 'Parasailing at Malpe', 'play-kayak': 'Kayaking on a river', 'ev-athletics': 'A runner at the start of a race', 'ev-run': 'Runners at a marathon', 'ev-triathlon': 'The swim at a triathlon in Visakhapatnam', 'ev-shankara': 'Adi Shankaracharya with his disciples', 'ev-ugadi': 'Ugadi sweet and sour mix with a lamp', 'ev-ganesha': 'A clay Ganesha at home for the festival' })) { ids.add(k); names[k] = n }
const cells = l => [...l.matchAll(/("([^"]|"")*"|[^,]*)(,|$)/g)].map(m => m[1].replace(/^"|"$/g, '').replace(/""/g, '"').trim())
const credit = Object.fromEntries(readFileSync(IN + '/credits.csv', 'utf8').split(/\r?\n/).slice(1).filter(Boolean).map(l => { const [f, by, licence, source] = cells(l); return [f, { by, licence, source }] }))
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true })
const HERO = ['Kaup lighthouse at dusk', 'Temple chariots at Udupi', 'A Kambala buffalo race', 'The lake temple at Varanga', 'Yakshagana artists', 'Sunset at Maravanthe beach', 'St Mary’s Islands', 'The sea road at Maravanthe', 'Palms beside Malpe beach', 'The holy pond of Krishna Matha', 'A Yakshagana scene', 'Kambala buffaloes in the spray']
// Covers chosen by eye: this photo leads the page.
const COVERS = ['krishna-matha-2', 'panjurli-2', 'varanga-2', 'mahamastaka-2', 'suralu-2', 'yakshagana-9', 'jog-9', 'kodachadri-9', 'kudremukh-9', 'st-marys-island-9', 'attur-feast-3', 'christmas-7', 'bisu-4', 'lakshadeepotsava-2', 'hulivesha-5', 'puddar-2', 'udupi-saree-3', 'maravanthe-4', 'mattu-3', 'padubidri-4']
const map = {}, bad = []
for (const f of readdirSync(IN).filter(f => /\.(jpe?g|png|webp)$/i.test(f)).sort((a, b) => a.replace(/\.\w+$/, '').localeCompare(b.replace(/\.\w+$/, ''), 'en', { numeric: true }))) {
  const base = f.replace(/\.\w+$/, '').toLowerCase(), id = base.startsWith('hero') ? 'hero' : ids.has(base) ? base : base.replace(/-\d+$/, ''), c = credit[f]
  if (id !== 'hero' && !ids.has(id)) { bad.push(`${f}: no place or tradition has this name`); continue }
  if (!c?.by || !c?.licence) { bad.push(`${f}: add photographer and licence to credits.csv`); continue }
  const img = sharp(`${IN}/${f}`).rotate().toColorspace('srgb'), { width, height } = await sharp(`${IN}/${f}`).metadata()
  if (Math.max(width, height) < 990) { bad.push(`${f}: too small (${width}x${height}); use at least 1000 px`); continue }
  const k = map[id]?.length || 0
  // The lead photo of each page is large and sharp; the rest are lighter.
  const lead = COVERS.includes(base) || (!k && !COVERS.some(c => c.replace(/-\d+$/, '') === id)), big = await img.clone().resize({ width: id === 'hero' ? 2400 : lead ? 1600 : 1200, height: id === 'hero' ? 1800 : 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: id === 'hero' ? 76 : lead ? 72 : 66 }).toFile(`${OUT}/${base}.webp`)
  await img.clone().resize({ width: 680, height: 680, fit: 'inside' }).webp({ quality: 66 }).toFile(`${OUT}/${base}-s.webp`)
  ;(map[id] ||= []).push({ src: `./photos/${base}.webp`, small: `./photos/${base}-s.webp`, w: big.width, h: big.height, alt: names[id] || HERO[k] || 'Udupi', by: c.by, licence: c.licence, source: c.source || '' })
}
for (const f of COVERS) { const l = map[f.replace(/-\d+$/, '')], i = l?.findIndex(x => x.src.endsWith(f + '.webp')); if (i > 0) l.unshift(...l.splice(i, 1)) }
writeFileSync(MAP, JSON.stringify(map, null, 1))
console.log(`${Object.values(map).flat().length} photos ready for ${Object.keys(map).length} subjects.`); bad.forEach(b => console.log('Skipped ' + b))
