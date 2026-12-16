// Laboratório local. As chaves são apresentadas pelo próprio cliente por pedido.
const bytes = (s) => new TextEncoder().encode(s)
const b64 = (a) =>
  btoa(String.fromCharCode(...new Uint8Array(a)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
function decode(s, limit) {
  if (typeof s !== 'string' || s.length > limit || !/^[a-zA-Z0-9_-]+$/.test(s)) throw Error()
  const data = Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
  if (b64(data) !== s) throw Error()
  return data
}
const digest = (data) => crypto.subtle.digest('SHA-256', data)
const publicKey = (k) =>
  crypto.subtle.importKey('spki', decode(k, 180), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])

// WebAuthn usa DER para os inteiros r e s. Web Crypto espera dois blocos de 32 bytes.
function signature(a) {
  if (a[0] !== 48 || a[1] !== a.length - 2) throw Error()
  let offset = 2
  const result = new Uint8Array(64)
  for (const pos of [0, 32]) {
    if (a[offset++] !== 2) throw Error()
    const n = a[offset++]
    let v = a.slice(offset, offset + n)
    offset += n
    if (!n || n > 33 || v[0] >= 128 || v.length !== n) throw Error()
    if (v[0] === 0) {
      if (n === 1 || v[1] < 128) throw Error()
      v = v.slice(1)
    }
    if (v.length > 32) throw Error()
    result.set(v, pos + 32 - v.length)
  }
  if (offset !== a.length) throw Error()
  return result
}
async function verifyKey(p, route, proof) {
  try {
    const challenge = p.challenges[route]
    let data = decode(challenge, 43),
      sig = decode(proof.sig, 96)
    if (p.auth) {
      const client = decode(proof.client, 4096),
        ad = decode(proof.auth, 4096)
      const c = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(client))
      if (
        c.type !== 'webauthn.get' ||
        c.challenge !== challenge ||
        c.origin !== p.origin ||
        (c.crossOrigin !== undefined && c.crossOrigin !== false) ||
        c.topOrigin !== undefined
      )
        return false
      const rpHash = await digest(bytes(new URL(p.origin).hostname))
      const flags = ad[32]
      if (
        ad.length < 37 ||
        b64(rpHash) !== b64(ad.slice(0, 32)) ||
        (flags & 5) !== 5 ||
        flags & 64 ||
        (flags & 16 && !(flags & 8))
      )
        return false
      data = new Uint8Array([...ad, ...new Uint8Array(await digest(client))])
      sig = signature(sig)
    } else if (sig.length !== 64) return false
    return await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      await publicKey(p.keys[route]),
      sig,
      data
    )
  } catch {
    return false
  }
}
const headers = {
  'Cache-Control': 'no-store',
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Permissions-Policy':
    'camera=(), microphone=(), geolocation=(), publickey-credentials-get=(self), publickey-credentials-create=(self)'
}
const reply = (body, status = 200) => Response.json(body, { status, headers })
const bad = () => reply({ error: 'request' }, 400)
const expired = () => reply({ error: 'expired' }, 409)
async function issue(db, origin, x) {
  if (
    !['NAS doméstico', 'Projetos'].includes(x.service) ||
    !['key', 'dial'].includes(x.mode) ||
    !['Telegram', 'Nostr', 'Discord'].includes(x.channel) ||
    (x.auth !== undefined && typeof x.auth !== 'boolean') ||
    !Array.isArray(x.keys) ||
    x.keys.length !== 2
  )
    return bad()
  try {
    await Promise.all(x.keys.map(publicKey))
  } catch {
    return bad()
  }
  const now = Date.now(),
    expires = now + 60000,
    id = b64(crypto.getRandomValues(new Uint8Array(32)))
  const payload = {
    id,
    expires,
    origin,
    service: x.service,
    channel: x.channel,
    mode: x.mode,
    op: 'listar',
    keys: x.keys,
    auth: x.auth === true
  }
  const challenges = await Promise.all(
    [0, 1].map(async (route) => b64(await digest(bytes(JSON.stringify([payload, route])))))
  )
  const [, added] = await db.batch([
    db.prepare('DELETE FROM ghost_requests WHERE expires<=?').bind(now),
    db
      .prepare(
        'INSERT INTO ghost_requests (id,payload,expires) SELECT ?,?,? WHERE (SELECT COUNT(*) FROM ghost_requests)<64'
      )
      .bind(id, JSON.stringify({ ...payload, challenges }), expires)
  ])
  if (added.meta.changes !== 1) return reply({ error: 'limit' }, 429)
  return reply({ id, challenges, expires })
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url)
    if (req.method === 'GET' && url.pathname === '/') {
      return new Response(PAGE, {
        headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': POLICY }
      })
    }
    if (
      req.method !== 'POST' ||
      url.pathname !== '/ghost' ||
      req.headers.get('Origin') !== url.origin ||
      req.headers.get('Content-Type') !== 'application/json'
    )
      return reply({}, 403)
    try {
      if (Number(req.headers.get('Content-Length')) > 10000) return reply({}, 413)
      const body = await req.arrayBuffer()
      if (body.byteLength > 10000) return reply({}, 413)
      const x = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body)),
        db = env.DB
      if (x.action === 'issue') return await issue(db, url.origin, x)
      if (
        !['cancel', 'verify'].includes(x.action) ||
        typeof x.id !== 'string' ||
        !/^[a-zA-Z0-9_-]{43}$/.test(x.id)
      )
        return bad()
      const row = await db
        .prepare('SELECT payload FROM ghost_requests WHERE id=? AND expires>?')
        .bind(x.id, Date.now())
        .first()
      if (!row) return expired()
      const p = JSON.parse(row.payload)
      if (p.origin !== url.origin) return reply({}, 403)
      if (x.action === 'cancel') {
        if (x.challenge !== p.challenges[0]) return reply({}, 403)
      } else if (![0, 1].includes(x.route) || !(await verifyKey(p, x.route, x.proof))) {
        return reply({ error: 'invalid' }, 403)
      }
      // O cancelamento e as duas rotas disputam a mesma linha ainda válida.
      const changed = await db
        .prepare('DELETE FROM ghost_requests WHERE id=? AND expires>?')
        .bind(x.id, Date.now())
        .run()
      if (changed.meta.changes !== 1) return expired()
      return reply(x.action === 'cancel' ? { cancelled: true } : { route: x.route, service: p.service })
    } catch {
      return bad()
    }
  }
}
