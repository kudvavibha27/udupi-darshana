// Checks the ticket that Google hands to a person who chose "Continue with Google". Nothing in it is believed before Google's signature is checked.
import { createRemoteJWKSet, jwtVerify } from 'jose'
export function googleLogin(clientId, keys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))) {
  return { id: clientId, async check(ticket) {
    const { payload: p } = await jwtVerify(String(ticket), keys, { audience: clientId, issuer: ['https://accounts.google.com', 'accounts.google.com'], algorithms: ['RS256'], requiredClaims: ['exp', 'sub'] })
    const email = String(p.email || '').trim().toLowerCase()
    // Google runs the mailbox itself for Gmail and Workspace, so it is the same person as the email login. Any other address gets its own account.
    const same = email && p.email_verified === true && (email.endsWith('@gmail.com') || !!p.hd)
    return { key: same ? email : 'google:' + p.sub, show: email || p.name || 'Google account', name: String(p.name || '').replace(/[<>\p{Cc}]/gu, '').trim().slice(0, 60) }
  } }
}
