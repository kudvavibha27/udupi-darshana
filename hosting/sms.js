// Sends the login code to an Indian mobile number through MSG91. The text itself is the template approved on the DLT portal.
export const msg91 = ({ key, template, get = fetch }) => async (phone, code) => {
  const u = new URL('https://control.msg91.com/api/v5/otp'); u.search = new URLSearchParams({ template_id: template, mobile: phone.replace(/\D/g, ''), otp: code, otp_length: '6', otp_expiry: '10' })
  const r = await get(u, { method: 'POST', headers: { authkey: key, 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(15000) }), j = await r.json().catch(() => ({}))
  if (!r.ok || j.type !== 'success') throw new Error('SMS refused: ' + String(j.message || r.status).slice(0, 120))
}
