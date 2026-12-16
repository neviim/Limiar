# Referência da API local

O servidor local atende em `http://localhost:4174`, ou na porta definida em `PORT`. A API existe para o laboratório e usa apenas dados fictícios. Leia os [limites do protocolo](../PROTOCOLO.md#protocolo-e-limites) antes de reaproveitá-la.

| Rota | Função |
|---|---|
| `GET /` | Entrega a interface |
| `POST /ghost` | Emite, verifica ou cancela um pedido, conforme o campo `action` |

## Requisitos de `POST /ghost`

- `Origin` igual à origem do servidor, por exemplo `http://localhost:4174`.
- `Content-Type` exatamente igual a `application/json`, sem `charset`.
- Corpo em JSON com até 10.000 bytes.
- Acesso por `localhost`. O servidor recusa `127.0.0.1` no cabeçalho `Host`.

Valores binários usam base64url sem preenchimento (`=`).

## Emitir: `issue`

| Campo | Tipo | Valores |
|---|---|---|
| `action` | texto | `issue` |
| `service` | texto | `NAS doméstico` ou `Projetos` |
| `channel` | texto | `Telegram`, `Nostr` ou `Discord` |
| `mode` | texto | `key` ou `dial` |
| `keys` | lista | Duas chaves públicas P-256 em formato SPKI, uma por rota |
| `auth` | booleano, opcional | `true` para passkey; o padrão é `false` |

Resposta `200`:

```json
{
  "id": "43 caracteres",
  "challenges": ["desafio da rota 0", "desafio da rota 1"],
  "expires": 1767225600000
}
```

`expires` é a data de validade em milissegundos desde 01/01/1970 UTC, 60 segundos após a emissão. A rota `0` é a principal (carro), e a `1`, a alternativa (ninja).

## Verificar: `verify`

| Campo | Tipo | Conteúdo |
|---|---|---|
| `action` | texto | `verify` |
| `id` | texto | Identificador recebido na emissão |
| `route` | número | `0` ou `1` |
| `proof` | objeto | Assinatura do desafio da rota |

O conteúdo de `proof` depende do valor de `auth` na emissão:

| Campo | Chave temporária | Passkey (`auth: true`) |
|---|---|---|
| `sig` | ECDSA P-256 com SHA-256, em 64 bytes (`r` e `s`) | Assinatura WebAuthn em DER |
| `client` | Não se aplica | `clientDataJSON` |
| `auth` | Não se aplica | `authenticatorData` |

Com a chave temporária, assine os 32 bytes do desafio já decodificado, não o texto em base64url.

Resposta `200`:

```json
{ "route": 0, "service": "Projetos" }
```

O sucesso consome o pedido para as duas rotas. Uma assinatura inválida permite nova tentativa dentro do prazo.

## Cancelar: `cancel`

| Campo | Tipo | Conteúdo |
|---|---|---|
| `action` | texto | `cancel` |
| `id` | texto | Identificador recebido na emissão |
| `challenge` | texto | Primeiro desafio, `challenges[0]` |

Resposta `200`:

```json
{ "cancelled": true }
```

## Erros

| Status | Corpo | Causa |
|---|---|---|
| `400` | `{"error":"request"}` | JSON, campo, chave ou ação inválidos |
| `403` | `{"error":"invalid"}` | Rota ou assinatura inválida |
| `403` | `{}` | Origem, tipo de conteúdo, método da rota ou desafio de cancelamento incorretos |
| `403` | vazio | `Host` ou caminho não permitido |
| `405` | vazio | Método diferente de GET e POST |
| `409` | `{"error":"expired"}` | Pedido inexistente, vencido, cancelado ou já utilizado |
| `413` | vazio | Corpo acima de 10.000 bytes |
| `429` | `{"error":"limit"}` | Já existem 64 pedidos pendentes |

## Exemplo completo

Com o servidor ativo, salve o código como `exemplo.mjs` fora da pasta do projeto e execute `node exemplo.mjs`.

```js
const origin = 'http://localhost:4174'
const alg = { name: 'ECDSA', hash: 'SHA-256' }
const b64 = (data) => Buffer.from(data).toString('base64url')

async function api(body) {
  const response = await fetch(origin + '/ghost', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  return [response.status, await response.json()]
}

// Uma chave temporária para cada rota.
const pairs = await Promise.all(
  [0, 1].map(() =>
    crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify'])
  )
)
const keys = await Promise.all(
  pairs.map(async (pair) => b64(await crypto.subtle.exportKey('spki', pair.publicKey)))
)

const [, request] = await api({
  action: 'issue',
  service: 'Projetos',
  channel: 'Telegram',
  mode: 'key',
  keys
})

const route = 0
const challenge = Buffer.from(request.challenges[route], 'base64url')
const sig = b64(await crypto.subtle.sign(alg, pairs[route].privateKey, challenge))
const proof = { action: 'verify', id: request.id, route, proof: { sig } }

console.log(await api(proof)) // [ 200, { route: 0, service: 'Projetos' } ]
console.log(await api(proof)) // [ 409, { error: 'expired' } ]
```
