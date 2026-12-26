// Everything the login needs from SQL Server. Values are always sent as parameters, never pasted into the SQL text.
import { randomUUID } from 'node:crypto'
import sql from 'mssql'
import aws from 'aws-ssl-profiles'
// Amazon signs its databases with its own certificates, which Node.js does not know by itself. Amazon also hands over a server with no database in it yet.
export const isAws = server => /\.rds\.amazonaws\.com$/i.test(server)
export function sqlServer({ server, database, user, password, port = 1433, local = false, create = isAws(server), tables, driver = sql, nap = 2500 }) {
  let pool = null, made = !create
  const make = db => new driver.ConnectionPool({ server, database: db, user, password, port: +port, connectionTimeout: 20000, requestTimeout: 30000, options: { encrypt: true, trustServerCertificate: local, ...(isAws(server) ? { cryptoCredentialsDetails: { ca: aws.ca } } : {}) }, pool: { min: 0, max: 8, idleTimeoutMillis: 30000 } })
  const first = async () => { const p = make('master'); try { await p.connect(); await p.request().input('d', sql.NVarChar(128), database).query("IF DB_ID(@d) IS NULL BEGIN DECLARE @q nvarchar(400) = N'CREATE DATABASE ' + QUOTENAME(@d); EXEC(@q) END"); made = true } finally { p.close().catch(() => {}) } }
  // A free Azure database falls asleep when idle and needs up to a minute to wake, so keep knocking.
  const connect = async () => { for (let i = 1; ; i++) { const p = make(database); try { if (!made) await first(); await p.connect(); await p.request().batch(tables); p.on('error', () => { pool = null }); return p } catch (e) { p.close().catch(() => {}); if (i >= 5 || /login failed for user/i.test(e.message)) throw e; await new Promise(f => setTimeout(f, 6000 * nap / 2500)) } } }
  const open = () => pool ||= connect().catch(e => { pool = null; throw e })
  // The free database can fall asleep, or drop a connection, while the program keeps running. Then connect again and repeat, instead of failing the person.
  const passing = e => !/login failed for user/i.test(e.message) && (/^(ETIMEOUT|ESOCKET|ECONNCLOSED|ENOTOPEN|ECONNRESET|ELOGIN|EINSTLOOKUP|ENOCONN)$/.test(e.code) || [4060, 40197, 40501, 40613, 49918, 49919, 49920, 10928, 10929].includes(e.number))
  const q = async (text, vals = {}) => { for (let i = 1; ; i++) try { const r = (await open()).request(); for (const [k, [t, v]] of Object.entries(vals)) r.input(k, t, v); return (await r.query(text)).recordset || [] } catch (e) { if (i >= 8 || !passing(e)) throw e; const bad = pool; pool = null; bad?.then(p => p.close()).catch(() => {}); await new Promise(f => setTimeout(f, nap * Math.min(i, 3))) } }
  const E = v => [sql.NVarChar(254), v], H = v => [sql.Char(64), v], N = v => [sql.BigInt, v], U = v => [sql.UniqueIdentifier, v]
  const low = x => x && { ...x, id: x.id.toLowerCase() }
  return {
    ready: open,
    // Everything the owner typed into dbo.content. The server keeps it in memory, so visitors do not wake the database.
    content: () => q('SELECT TOP 5000 id, show, region, kind, type, name, name_kn, about, story, tip, area, taluk, lat, lng, phone, whatsapp, website, photo, photo_by, price, diet, CONVERT(char(10), date_from, 23) AS date_from, CONVERT(char(10), date_to, 23) AS date_to, when_text FROM dbo.content ORDER BY sort, id DESC'), close: async () => { const p = await pool; pool = null; await p?.close() },
    async code(email) { const x = (await q('SELECT code_hash, sent_at, tries, hour_start, hour_count FROM dbo.login_codes WHERE email = @e', { e: E(email) }))[0]; return x && { hash: x.code_hash, sent: +x.sent_at, tries: x.tries, hour: +x.hour_start, count: x.hour_count } },
    saveCode: (email, c) => q(`MERGE dbo.login_codes WITH (HOLDLOCK) AS t USING (SELECT @e AS email) AS s ON t.email = s.email
      WHEN MATCHED THEN UPDATE SET code_hash = @h, sent_at = @s, tries = 0, hour_start = @o, hour_count = @c
      WHEN NOT MATCHED THEN INSERT (email, code_hash, sent_at, tries, hour_start, hour_count) VALUES (@e, @h, @s, 0, @o, @c);`, { e: E(email), h: H(c.hash), s: N(c.sent), o: N(c.hour), c: [sql.Int, c.count] }),
    // Counts the try first and answers how many there have been, so parallel guesses cannot slip past the limit.
    async tryCode(email) { return (await q('UPDATE dbo.login_codes SET tries = tries + 1 OUTPUT inserted.tries WHERE email = @e', { e: E(email) }))[0]?.tries ?? 99 },
    async useCode(email, hash) { return (await q("UPDATE dbo.login_codes SET code_hash = REPLICATE('0', 64) OUTPUT inserted.email WHERE email = @e AND code_hash = @h", { e: E(email), h: H(hash) })).length === 1 },
    // Makes the account the first time; `fresh` says so. A name given later fills an empty one.
    async user(email, name = '') { const x = (await q(`SET NOCOUNT ON; DECLARE @n int; INSERT INTO dbo.users (id, email, name) SELECT @i, @e, NULLIF(@m, N'') WHERE NOT EXISTS (SELECT 1 FROM dbo.users WITH (UPDLOCK, HOLDLOCK) WHERE email = @e); SET @n = @@ROWCOUNT;
      IF @n = 0 AND @m <> N'' UPDATE dbo.users SET name = @m WHERE email = @e AND name IS NULL; SELECT id, email, name, @n AS fresh FROM dbo.users WHERE email = @e`, { i: U(randomUUID()), e: E(email), m: [sql.NVarChar(60), name] }))[0]; return low({ ...x, fresh: !!x.fresh }) },
    addSession: (hash, user, until) => q("DELETE FROM dbo.sessions WHERE expires_at < @n; DELETE u FROM dbo.users u WHERE u.email LIKE N'guest:%' AND u.created_at < DATEADD(day, -1, sysutcdatetime()) AND NOT EXISTS (SELECT 1 FROM dbo.sessions s WHERE s.user_id = u.id); INSERT INTO dbo.sessions (token_hash, user_id, expires_at) VALUES (@h, @u, @x)", { h: H(hash), u: U(user), x: N(until), n: N(Date.now()) }),
    async session(hash) { return low((await q('SELECT u.id, u.email FROM dbo.sessions s JOIN dbo.users u ON u.id = s.user_id WHERE s.token_hash = @h AND s.expires_at > @n', { h: H(hash), n: N(Date.now()) }))[0]) },
    dropSession: hash => q('DELETE FROM dbo.sessions WHERE token_hash = @h', { h: H(hash) }),
    dropUser: async (id, email) => { await q('DELETE FROM dbo.login_codes WHERE email = @e; DELETE FROM dbo.users WHERE id = @u', { u: U(id), e: E(email) }) },
    // The newest edit of each item wins. One statement, so two devices cannot mix halves of a change.
    async sync(user, changes) {
      if (changes.length) await q(`MERGE dbo.user_items WITH (HOLDLOCK) AS t
        USING (SELECT id, body, edited, gone FROM OPENJSON(@c) WITH (id varchar(90), body nvarchar(max), edited bigint, gone bit)) AS s ON t.user_id = @u AND t.id = s.id
        WHEN MATCHED AND s.edited > t.edited THEN UPDATE SET body = s.body, edited = s.edited, gone = s.gone
        WHEN NOT MATCHED THEN INSERT (user_id, id, body, edited, gone) VALUES (@u, s.id, s.body, s.edited, s.gone);`, { u: U(user), c: [sql.NVarChar(sql.MAX), JSON.stringify(changes)] })
      return (await q('SELECT id, body, edited, gone FROM dbo.user_items WHERE user_id = @u', { u: U(user) })).map(x => ({ id: x.id, body: x.body, edited: +x.edited, gone: !!x.gone }))
    },
    async count(user) { return (await q('SELECT COUNT(*) AS n FROM dbo.user_items WHERE user_id = @u', { u: U(user) }))[0].n },
  }
}
