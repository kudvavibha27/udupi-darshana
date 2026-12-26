// Checks the ticket the iPhone hands over after "Continue with Apple", and tells Apple when a person deletes the account.
import { createHash } from 'node:crypto'
import { createRemoteJWKSet, importPKCS8, jwtVerify, SignJWT } from 'jose'
const HOME = 'https://appleid.apple.com', OWN = /@(gmail|icloud|me|mac)\.com$/
export function appleLogin({ app = 'in.udupidarshana.app', team, keyId, key } = {}, keys = createRemoteJWKSet(new URL(HOME + '/auth/keys')), post = (path, form) => fetch(HOME + path, { method: 'POST', body: new URLSearchParams(form), signal: AbortSignal.timeout(15000) })) {
  return {
    async check(ticket, nonce) {
      const { payload: p } = await jwtVerify(String(ticket), keys, { audience: app, issuer: HOME, algorithms: ['RS256'], requiredClaims: ['exp', 'sub', 'nonce'] })
      if (p.nonce !== createHash('sha256').update(String(nonce || '')).digest('hex')) throw new Error('nonce')
      const email = String(p.email || '').trim().toLowerCase(), yes = v => v === true || v === 'true'
      // The same Gmail or iCloud address is the same person on the website. A hidden address stays its own account.
      return { key: OWN.test(email) && yes(p.email_verified) && !yes(p.is_private_email) ? email : 'apple:' + p.sub, show: email || 'Apple account', name: '' }
    },
    // Apple asks for this when an account is deleted. Without the key from the Apple account it is skipped.
    async forget(code) {
      if (!team || !keyId || !key || !code) return false
      const secret = await new SignJWT({}).setProtectedHeader({ alg: 'ES256', kid: keyId }).setIssuer(team).setSubject(app).setAudience(HOME).setIssuedAt().setExpirationTime('5m').sign(await importPKCS8(key.replace(/\\n/g, '\n'), 'ES256'))
      const j = await (await post('/auth/token', { client_id: app, client_secret: secret, code: String(code), grant_type: 'authorization_code' })).json(), token = j.refresh_token || j.access_token; if (!token) return false
      return (await post('/auth/revoke', { client_id: app, client_secret: secret, token, token_type_hint: j.refresh_token ? 'refresh_token' : 'access_token' })).ok
    } }
}
