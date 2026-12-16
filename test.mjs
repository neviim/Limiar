import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { generateKeyPairSync, sign, createHash } from 'node:crypto'
import worker from './worker/index.js'
import './test-mist.mjs'
const db = new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_requests.sql', 'utf8'))
const DB = {
  prepare(s) {
    const q = db.prepare(s)
    return {
      bind(...a) {
        return { first: () => q.get(...a), run: () => ({ meta: q.run(...a) }) }
      }
    }
  },
  batch: async (a) => a.map((b) => b.run())
}
const origin = 'https://example.org'
const send = async (_, o) =>
  worker.fetch(
    new Request(origin + '/ghost', { ...o, headers: { Origin: origin, 'Content-Type': 'application/json' } }),
    { DB }
  )
const api = async (x) => (await send('', { method: 'POST', body: JSON.stringify(x) })).json()
const b = (a) => Buffer.from(a).toString('base64url')
const pair = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
const pub = b(pair.publicKey.export({ type: 'spki', format: 'der' }))
const request = { service: 'Projetos', action: 'issue', keys: [pub, pub], channel: 'Discord', mode: 'dial' }
const raw = async () => {
  const x = await api(request)
  return x.challenges.map((c, route) => ({
    id: x.id,
    route,
    action: 'verify',
    proof: {
      sig: b(sign('sha256', Buffer.from(c, 'base64url'), { key: pair.privateKey, dsaEncoding: 'ieee-p1363' }))
    }
  }))
}
const pair1 = await raw()
assert.equal((await api({ ...pair1[0], route: 1 })).error, 'invalid')
const race = await Promise.all(pair1.map(api))
assert.equal(race.filter((x) => x.error === 'expired').length, 1)
assert.equal(race.filter((x) => x.service === 'Projetos').length, 1)
const late = await raw()
db.exec('UPDATE ghost_requests SET expires=0')
assert.equal((await api(late[0])).error, 'expired')
const web = await api({ ...request, auth: true })
function proof(flags, site = origin) {
  const client = Buffer.from(
    JSON.stringify({ type: 'webauthn.get', origin: site, challenge: web.challenges[0] })
  )
  const hash = (v) => createHash('sha256').update(v).digest()
  const auth = Buffer.concat([hash('example.org'), Buffer.from([flags, 0, 0, 0, 0])])
  return {
    action: 'verify',
    route: 0,
    id: web.id,
    proof: {
      sig: b(sign('sha256', Buffer.concat([auth, hash(client)]), pair.privateKey)),
      client: b(client),
      auth: b(auth)
    }
  }
}
assert.equal((await api(proof(1))).error, 'invalid')
assert.equal((await api(proof(5, 'https://other.example'))).error, 'invalid')
assert.equal((await api(proof(5))).route, 0)
console.log(
  'OK • corrida entre rotas, expiração, troca de assinatura, asserção sintética WebAuthn, origem e UV'
)
const untrusted = new Request(origin + '/ghost', {
  method: 'POST',
  headers: { Origin: 'https://other.example', 'Content-Type': 'application/json' },
  body: JSON.stringify(request)
})
assert.equal((await worker.fetch(untrusted, { DB })).status, 403)
assert.equal((await api({ ...request, keys: ['', pub] })).error, 'request')
assert.equal((await api({ ...request, auth: 'true' })).error, 'request')
const cancelled = await api(request)
const cancel = { action: 'cancel', id: cancelled.id, challenge: cancelled.challenges[0] }
assert.equal(
  (
    await send('', {
      method: 'POST',
      body: JSON.stringify({ ...cancel, challenge: cancelled.challenges[1] })
    })
  ).status,
  403
)
const raceCancel = await Promise.all([api(cancel), api(cancel)])
assert.equal(raceCancel.filter((r) => r.cancelled === true).length, 1)
assert.equal((await api({ ...pair1[0], id: cancelled.id })).error, 'expired')
const invalid = await raw()
assert.equal((await api({ ...invalid[0], proof: { sig: '%' } })).error, 'invalid')
assert.equal((await api(invalid[1])).route, 1)
const home = await worker.fetch(new Request(origin), { DB })
const policy = home.headers.get('Content-Security-Policy')
assert.match(policy, /frame-ancestors 'none'/)
assert(!policy.includes('unsafe-inline'))
const page = await home.text()
assert(
  page.includes('data:image/webp;base64,' + readFileSync('ui/ghost.webp').toString('base64')),
  'A textura do Ghost mudou. Execute node compose.mjs Offline.html'
)
assert(
  page.includes('<script>' + readFileSync('ui/mist.js', 'utf8') + '</script>'),
  'A animação do Ghost mudou. Execute node compose.mjs Offline.html'
)
for (const [, src] of page.matchAll(/<(?:script|style)>([\s\S]*?)<\/(?:script|style)>/g)) {
  assert(policy.includes(createHash('sha256').update(src).digest('base64')))
}
assert.equal(
  readFileSync('Offline.html', 'utf8').replace(
    /<meta name="offline">\s*<meta http-equiv="Content-Security-Policy"[^>]+>\s*/,
    ''
  ),
  page
)
console.log('OK • origem HTTP, chaves inválidas, cancelamento único, políticas de conteúdo e versão offline')

// Executa a lógica da interface sem instalar dependências. O teste de navegador
// também exercita os controles, o servidor HTTP e as APIs reais do Chromium.
const script = readFileSync('ui/app.js', 'utf8')
assert(
  page.includes('<script>' + script + '</script>'),
  'Regenere a interface com node compose.mjs Offline.html'
)
for (const protocol of ['https:', 'file:']) {
  const elements = {}
  function elem(k) {
    return (elements[k] ??= {
      classList: {
        toggle() {},
        add() {},
        remove() {},
        contains() {
          return false
        }
      },
      dataset: {},
      style: {},
      addEventListener() {},
      append() {},
      insertAdjacentHTML() {},
      replaceChildren() {},
      focus() {},
      matches() {
        return false
      },
      setAttribute() {},
      removeAttribute() {},
      innerHTML: '',
      textContent: '',
      hidden: true
    })
  }
  const ctx = {
    location: { protocol, hostname: 'example.org' },
    document: {
      body: elem('body'),
      querySelector: (s) => (s.startsWith('meta') ? null : elem(s)),
      querySelectorAll: () => [],
      createElement: () => elem(Symbol()),
      addEventListener() {}
    },
    window: { addEventListener() {} },
    innerWidth: 1200,
    crypto,
    btoa,
    atob,
    matchMedia: () => ({ matches: true, addEventListener() {} }),
    setInterval() {},
    clearInterval() {},
    assert,
    TextEncoder,
    AbortController,
    AbortSignal,
    fetch: protocol === 'https:' ? send : () => assert.fail('A versão offline tentou usar a rede')
  }
  const exercise = `
    return (async()=>{
      for(const m of ['key','dial'])for(const alt of [0,1]){
        chooseMode(m);await issue();assert(challenge);authorize()
        await sign(true);assert(!used);assert(panel.innerHTML.includes('recusado'));auth()
        sequence=m==='key'?String(alt):alt?target.split('').reverse().join(''):target
        await sign();assert(used);assert(panel.innerHTML.includes('autorizado'))
        await sign(false,true);assert(panel.innerHTML.includes('recusado'))
        start()
      }
      for(const m of ['sub','fixed'])for(const alt of [0,1]){
        chooseMode(m);await issue();auth()
        if(m==='sub')$('#answer').value=transform(ticket,alt)
        else{$('#token').value=ticket;$('#pwd').value=alt?'ninja':'garagem'}
        verify();assert(used);verify();assert(panel.innerHTML.includes('recusado'))
        start()
      }
    })()
  `
  await vm.runInNewContext(
    script.replace(/\}\)\(\)\s*$/, () => exercise + '})()'),
    ctx
  )
  console.log('OK • ' + protocol + ' 4 modos, duas rotas e bloqueio de reuso')
}
db.exec('DELETE FROM ghost_requests')
for (let i = 0; i < 64; i++) assert((await api(request)).id)
assert.equal((await api(request)).error, 'limit')
db.exec('UPDATE ghost_requests SET expires=0')
assert((await api(request)).id)
db.close()
console.log('OK • limite de pedidos pendentes e limpeza por validade')
