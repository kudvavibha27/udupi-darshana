import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import '@fontsource-variable/red-hat-display/wght.css'
import '@fontsource-variable/red-hat-text/wght.css'
import '../src/styles.css'
import { db, live } from '../src/lib/backend.js'
import { TALUKS } from '../src/data/places.js'
import { SCENE_IDS } from '../src/art.jsx'

const yes = ['true', 'false'], cats = ['beach', 'temple', 'heritage', 'nature', 'view', 'museum', 'family', 'near']
// [column, label, type or options, required]
const TABLES = {
  events: { name: 'Kambala and events', title: 'name', order: 'date_from', key: 'id', roles: ['admin', 'editor', 'live'], live: ['status', 'live_note', 'crowd', 'parking', 'stream_url', 'results'],
    f: [['id', 'Short id', 'id', 1], ['name', 'Name', 'text', 1], ['kind', 'Kind', ['kambala', 'festival', 'show'], 1], ['place', 'Place', 'text', 1], ['date_from', 'First day', 'date', 1], ['date_to', 'Last day', 'date'], ['status', 'Status', ['planned', 'confirmed', 'live', 'finished', 'postponed'], 1], ['live_note', 'What is happening now', 'text'], ['crowd', 'Crowd', ['', 'easy', 'busy', 'full']], ['parking', 'Parking', 'text'], ['stream_url', 'Video link (https)', 'url'], ['results', 'Results', 'long'], ['near', 'Outside the district', 'bool'], ['big', 'Feature on home page', 'bool'], ['confirm', 'Date still to be confirmed', 'bool'], ['tradition', 'Linked tradition id', 'text'], ['published', 'Published', 'bool']] },
  status_board: { name: 'Today board', title: 'label', order: 'sort', key: 'id', roles: ['admin', 'editor'], f: [['id', 'Short id', 'id', 1], ['label', 'Name', 'text', 1], ['state', 'State', ['open', 'limited', 'closed', 'unknown'], 1], ['note', 'Note', 'text'], ['sort', 'Order', 'number']] },
  enquiries: { name: 'Booking requests', title: 'code', order: 'created_at', desc: 1, key: 'id', roles: ['admin', 'editor'], noNew: 1, show: ['service', 'date_from', 'date_to', 'people', 'pickup', 'notes', 'name', 'phone', 'created_at'], f: [['status', 'Status', ['new', 'quoted', 'confirmed', 'cancelled', 'done'], 1], ['quote', 'Quoted price, rupees', 'number'], ['staff_note', 'Staff note', 'long']] },
  places: { name: 'Places', title: 'name', order: 'name', key: 'id', roles: ['admin', 'editor'], f: [['id', 'Short id', 'id', 1], ['name', 'Name', 'text', 1], ['kn', 'Name in Kannada', 'text'], ['taluk', 'Taluk or district', 'text', 1, TALUKS], ['cat', 'Type', cats, 1], ['scene', 'Artwork when there is no photo', SCENE_IDS, 1], ['short', 'One line', 'text', 1], ['story', 'Story', 'long'], ['tip', 'Good to know', 'long'], ['hours', 'Hours', 'text'], ['lat', 'Latitude', 'number'], ['lng', 'Longitude', 'number'], ['mins', 'Visit time in minutes', 'number', 1], ['sea', 'Closed when the sea is closed', 'bool'], ['trek', 'Needs a trek', 'bool'], ['hidden', 'Little known', 'bool'], ['must', 'Must see', 'bool'], ['noplan', 'Protect: hide location', 'bool'], ['source', 'Source of the facts', 'text'], ['checked_on', 'Checked on site', 'date'], ['published', 'Published', 'bool']] },
  businesses: { name: 'Stays, rides and food', title: 'name', order: 'name', key: 'id', roles: ['admin', 'editor'], f: [['name', 'Name', 'text', 1], ['kind', 'Kind', ['stay', 'food', 'taxi', 'selfdrive', 'bike', 'boat', 'guide', 'shop'], 1], ['area', 'Area', 'text', 1], ['about', 'About', 'long'], ['phone', 'Phone', 'text'], ['whatsapp', 'WhatsApp', 'text'], ['website', 'Website', 'url'], ['price_from', 'Price from, rupees', 'number'], ['registration_no', 'Registration number', 'text'], ['sponsored', 'Sponsored (shown as a label)', 'bool'], ['checked_on', 'Checked on', 'date'], ['published', 'Published', 'bool']] },
  media: { name: 'Photos and videos', title: 'subject', order: 'created_at', desc: 1, key: 'id', roles: ['admin', 'editor'], f: [['subject', 'Id of the place or tradition', 'text', 1], ['kind', 'Kind', ['photo', 'video'], 1], ['url', 'File', 'file', 1], ['alt', 'Describe it for blind visitors', 'text', 1], ['credit', 'Photographer', 'text', 1], ['licence', 'Permission or licence', 'text', 1], ['sort', 'Order (lowest is the cover)', 'number'], ['approved', 'Approved', 'bool']] },
  nominations: { name: 'Suggested places', title: 'place', order: 'created_at', desc: 1, key: 'id', roles: ['admin', 'editor'], noNew: 1, show: ['village', 'story', 'contact', 'created_at'], f: [['status', 'Status', ['new', 'visit', 'checking', 'approved', 'declined'], 1]] },
}
const clean = (f, v) => f[2] === 'bool' ? !!v : v === '' || v === undefined ? null : f[2] === 'number' ? Number(v) : v
const show = v => typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) ? new Date(v).toLocaleString('en-IN') : String(v ?? '')

function Field({ f, v, set, c, locked }) {
  const [c0, label, type, req, list] = f, [up, setUp] = useState(''), id = 'f-' + c0
  if (type === 'bool') return <label className="check"><input id={id} type="checkbox" checked={!!v} disabled={locked} onChange={e => set(e.target.checked)} />{label}</label>
  const file = async e => { const x = e.target.files[0]; if (!x) return; if (x.size > 50e6) return setUp('Choose a file under 50 MB.'); setUp('Uploading'); const path = `${crypto.randomUUID()}.${x.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '')}`; const { error } = await c.storage.from('media').upload(path, x, { contentType: x.type }); if (error) return setUp(error.message); set(c.storage.from('media').getPublicUrl(path).data.publicUrl); setUp('Uploaded') }
  return <label className="field">{label}{Array.isArray(type) ? <select id={id} value={v ?? ''} required={!!req} disabled={locked} onChange={e => set(e.target.value)}>{!v && !type.includes('') ? <option value="">Choose</option> : null}{type.map(o => <option key={o} value={o}>{o || 'Not set'}</option>)}</select>
    : type === 'long' ? <textarea id={id} rows={4} value={v ?? ''} disabled={locked} onChange={e => set(e.target.value)} />
    : type === 'file' ? <><input id={id} type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={file} /><span className="soft small">{up || (v ? 'File saved' : 'JPG, PNG, WebP or MP4')}</span></>
    : <input id={id} type={type === 'id' ? 'text' : type} step="any" pattern={type === 'id' ? '[a-z0-9-]+' : undefined} list={list ? id + 'l' : undefined} value={v ?? ''} required={!!req} disabled={locked} onChange={e => set(e.target.value)} />}{list ? <datalist id={id + 'l'}>{list.map(o => <option key={o} value={o} />)}</datalist> : null}</label>
}
function Editor({ c, t, row, role, done }) {
  const T = TABLES[t], isNew = !row[T.key], [v, set] = useState(row), [err, setErr] = useState(''), can = k => role !== 'live' || T.live?.includes(k)
  const save = async e => { e.preventDefault(); const out = {}; for (const f of T.f) if (can(f[0]) && (isNew || f[2] !== 'id')) out[f[0]] = clean(f, v[f[0]]); if (isNew) for (const k of Object.keys(out)) if (out[k] === null) delete out[k]
    if (t === 'media' && !v.url) return setErr('Upload a file first.')
    const { data, error } = isNew ? await c.from(t).insert(out).select() : await c.from(t).update(out).eq(T.key, row[T.key]).select(); if (error) return setErr(error.message); if (!data?.length) return setErr('Nothing was saved. Your account may not have permission.'); done(true) }
  const del = async () => { const { error } = await c.from(t).delete().eq(T.key, row[T.key]); if (error) return setErr(error.message); done(true) }, [sure, setSure] = useState(false)
  return <form className="panel" onSubmit={save} style={{ maxWidth: 680 }}><div className="x"><h2>{isNew ? 'Add new' : v[T.title]}</h2><button type="button" className="link" onClick={() => done(false)}>Close</button></div>{T.show ? <dl className="facts">{T.show.map(k => <div key={k}><dt>{k.replace(/_/g, ' ')}</dt><dd>{show(row[k])}</dd></div>)}</dl> : null}
    {T.f.map(f => <Field key={f[0]} f={f} c={c} v={v[f[0]]} set={x => set(o => ({ ...o, [f[0]]: x }))} locked={!can(f[0]) || (!isNew && f[2] === 'id')} />)}{err ? <p className="err" role="alert">{err}</p> : null}<div className="acts"><button className="btn">Save</button>{!isNew && role === 'admin' ? sure ? <button type="button" className="btn line" onClick={del}>Yes, delete for good</button> : <button type="button" className="link" onClick={() => setSure(true)}>Delete</button> : null}</div></form>
}
function Room({ c, me, out }) {
  const tabs = Object.entries(TABLES).filter(([, T]) => T.roles.includes(me.role)), [t, setT] = useState(tabs[0][0]), [rows, setRows] = useState(null), [row, setRow] = useState(null), [q, setQ] = useState(''), [err, setErr] = useState(''), T = TABLES[t]
  const load = async () => { setRows(null); setErr(''); const { data, error } = await c.from(t).select('*').order(T.order, { ascending: !T.desc }).limit(1000); if (error) setErr(error.message); setRows(data || []) }
  useEffect(() => { setRow(null); setQ(''); load() }, [t])
  const l = (rows || []).filter(r => JSON.stringify(r).toLowerCase().includes(q.toLowerCase()))
  return <div className="wrap" style={{ paddingBottom: 60 }}><div className="pagehead"><h1>Control room</h1><p>Signed in as {me.name}. <button className="link" onClick={out}>Sign out</button></p></div><div className="chips" style={{ marginBottom: 20 }}>{tabs.map(([k, x]) => <button key={k} className="chip" aria-pressed={k === t} onClick={() => setT(k)}>{x.name}</button>)}</div>
    {row ? <Editor key={row[T.key] || 'new'} c={c} t={t} row={row} role={me.role} done={r => { setRow(null); if (r) load() }} /> : <><div className="chips"><input className="plain" style={{ flex: '1 1 240px', width: 'auto' }} type="search" placeholder="Search" aria-label="Search" value={q} onChange={e => setQ(e.target.value)} />{T.noNew || me.role === 'live' ? null : <button className="btn" onClick={() => setRow({})}>Add new</button>}</div>{err ? <p className="err">{err}</p> : null}
      {!rows ? <p>Loading</p> : !l.length ? <p style={{ padding: 20 }}>Nothing here yet.</p> : <ul className="list">{l.map(r => <li key={r[T.key]} style={{ gridTemplateColumns: 'minmax(0,1fr) auto auto' }}><div><h3>{r[T.title]}</h3><span className="soft">{[r.name !== r[T.title] && r.name, r.service, r.place !== r[T.title] && r.place, r.village, r.taluk, r.area, r.date_from].filter(Boolean).join(', ')}</span></div><span className="tag">{r.status || r.state || (r.published ?? r.approved ? 'published' : 'hidden')}</span><button className="btn line" onClick={() => setRow(r)}>Edit</button></li>)}</ul>}</>}</div>
}
function Admin() {
  const [c, setC] = useState(null), [me, setMe] = useState(undefined), [err, setErr] = useState('')
  const who = async x => { const { data: { user } } = await x.auth.getUser(); if (!user) return setMe(null); const { data } = await x.from('staff').select('name,role').eq('user_id', user.id).maybeSingle(); if (!data) { setErr('This account has no staff role. Ask an administrator to add you.'); await x.auth.signOut(); return setMe(null) } setMe(data) }
  useEffect(() => { db().then(x => { setC(x); if (x) who(x); else setMe(null) }) }, [])
  if (!live) return <div className="wrap sec"><h1>Connect the database first</h1><p style={{ marginTop: 14 }}>Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the .env file, then build again. The README has the steps.</p></div>
  if (me === undefined) return <p className="wrap sec">Loading</p>
  if (me) return <Room c={c} me={me} out={async () => { await c.auth.signOut(); setMe(null) }} />
  const go = async e => { e.preventDefault(); setErr(''); const f = new FormData(e.target), { error } = await c.auth.signInWithPassword({ email: f.get('email'), password: f.get('password') }); if (error) return setErr('That email and password do not match.'); who(c) }
  return <div className="wrap sec"><form className="panel" onSubmit={go} style={{ maxWidth: 420, margin: '0 auto' }}><h1 style={{ fontSize: 34 }}>Udupi Darshana control room</h1><label className="field">Email<input name="email" type="email" required autoComplete="username" /></label><label className="field">Password<input name="password" type="password" required autoComplete="current-password" /></label>{err ? <p className="err" role="alert">{err}</p> : null}<button className="btn">Sign in</button></form></div>
}
createRoot(document.getElementById('root')).render(<><div className="stripe" /><Admin /></>)
