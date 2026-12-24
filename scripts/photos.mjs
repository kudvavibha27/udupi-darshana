// Turns the photos folder into fast web images with credits. Refuses photos nobody has claimed or licensed.
import sharp from 'sharp'
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { ALL } from '../src/data/places.js'
import { TRADITIONS, FOOD } from '../src/data/culture.js'
const IN = process.env.PHOTOS_IN || 'photos', OUT = process.env.PHOTOS_OUT || 'public/photos', MAP = process.env.PHOTOS_MAP || 'src/data/photos.json'
const ids = new Set([...ALL, ...TRADITIONS].map(x => x.id)), names = Object.fromEntries([...ALL, ...TRADITIONS].map(x => [x.id, x.name]))
for (const x of FOOD) { ids.add(x[5]); names[x[5]] = x[0] }
for (const [k, n] of Object.entries({ 'ride-taxi': 'Toyota Innova, a common taxi here', 'ride-auto': 'Auto rickshaw in Mangaluru', 'ride-bike': 'A rental scooter', 'play-para': 'Parasailing at Malpe', 'play-kayak': 'Kayaking on a river' })) { ids.add(k); names[k] = n }
const cells = l => [...l.matchAll(/("([^"]|"")*"|[^,]*)(,|$)/g)].map(m => m[1].replace(/^"|"$/g, '').replace(/""/g, '"').trim())
const credit = Object.fromEntries(readFileSync(IN + '/credits.csv', 'utf8').split(/\r?\n/).slice(1).filter(Boolean).map(l => { const [f, by, licence, source] = cells(l); return [f, { by, licence, source }] }))
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true })
const HERO = ['Kaup lighthouse at dusk', 'Brahma ratha at Udupi', 'Kambala buffalo race', 'Varanga lake temple', 'Panjurli daiva']
const map = {}, bad = []
for (const f of readdirSync(IN).filter(f => /\.(jpe?g|png|webp)$/i.test(f)).sort((a, b) => a.replace(/\.\w+$/, '').localeCompare(b.replace(/\.\w+$/, ''), 'en', { numeric: true }))) {
  const base = f.replace(/\.\w+$/, '').toLowerCase(), id = base.startsWith('hero') ? 'hero' : ids.has(base) ? base : base.replace(/-\d+$/, ''), c = credit[f]
  if (id !== 'hero' && !ids.has(id)) { bad.push(`${f}: no place or tradition has this name`); continue }
  if (!c?.by || !c?.licence) { bad.push(`${f}: add photographer and licence to credits.csv`); continue }
  const img = sharp(`${IN}/${f}`).rotate().toColorspace('srgb'), { width, height } = await sharp(`${IN}/${f}`).metadata()
  if (Math.max(width, height) < 1000) { bad.push(`${f}: too small (${width}x${height}); use at least 1000 px`); continue }
  const k = map[id]?.length || 0
  await img.clone().resize({ width: id === 'hero' ? 1800 : 1200, height: 1400, fit: 'inside', withoutEnlargement: true }).webp({ quality: 66 }).toFile(`${OUT}/${base}.webp`)
  await img.clone().resize({ width: 640, height: 640, fit: 'inside' }).webp({ quality: 62 }).toFile(`${OUT}/${base}-s.webp`)
  ;(map[id] ||= []).push({ src: `./photos/${base}.webp`, small: `./photos/${base}-s.webp`, alt: names[id] || HERO[k] || 'Udupi', by: c.by, licence: c.licence, source: c.source || '' })
}
// Covers chosen by eye: this photo leads the page.
for (const f of ['krishna-matha-2', 'panjurli-2', 'varanga-2', 'mahamastaka-2', 'suralu-2', 'metkalgudde-3']) { const l = map[f.slice(0, -2)], i = l?.findIndex(x => x.src.endsWith(f + '.webp')); if (i > 0) l.unshift(...l.splice(i, 1)) }
writeFileSync(MAP, JSON.stringify(map, null, 1))
console.log(`${Object.values(map).flat().length} photos ready for ${Object.keys(map).length} subjects.`); bad.forEach(b => console.log('Skipped ' + b))
