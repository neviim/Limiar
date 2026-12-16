# Arquitetura do Limiar Ghost

Este documento explica como o código está organizado e por onde começar uma mudança. Para usar o laboratório, veja o [README](../README.md). As garantias e os limites de segurança estão no [PROTOCOLO](../PROTOCOLO.md), e as rotas HTTP, na [referência da API](API.md).

## Visão geral

A mesma interface é distribuída de duas formas. O gerador `compose.mjs` lê os arquivos de `ui/` e produz ambas.

```mermaid
flowchart LR
  ui["ui/<br>HTML, CSS, scripts, fontes e imagens"] --> compose["compose.mjs"]
  server["server.mjs<br>regras do servidor"] --> compose
  compose --> offline["Offline.html<br>tudo em um arquivo"]
  compose --> worker["worker/index.js<br>servidor com a página embutida"]
  worker --> local["local.mjs<br>HTTP em 127.0.0.1"]
  sql["drizzle/0000_requests.sql"] --> local
  local --> sqlite[("SQLite em memória")]
```

| | Offline | Servidor local |
|---|---|---|
| Como abrir | `Offline.html` no navegador | `bash iniciar.sh` |
| GhostKey e Ghost Dial | Validados na aba | Validados no servidor |
| Substituição e senha fixa | Validados na aba | Validados na aba |
| Passkey de teste | Indisponível | Disponível em localhost |
| Rede | Bloqueada pela política de conteúdo | Somente a própria origem |

A interface usa o servidor quando a página é aberta por HTTPS ou em `localhost` e não contém `<meta name="offline">`, que o gerador inclui apenas em `Offline.html`.

## Mapa do código

| Arquivo | Responsabilidade |
|---|---|
| `ui/index.html` | Estrutura da página |
| `ui/style.css` | Estilos e adaptação a telas pequenas |
| `ui/app.js` | Telas, quatro métodos, assinatura, prazo e histórico |
| `ui/mist.js` | Fundo e animação de névoa do Ghost |
| `server.mjs` | Emissão, verificação e cancelamento de pedidos |
| `local.mjs` | Servidor HTTP do Node e adaptador do SQLite |
| `compose.mjs` | Incorporação de recursos e política de conteúdo |
| `drizzle/0000_requests.sql` | Tabela `ghost_requests` |
| `test.mjs` | Testes do servidor, da página gerada e da lógica da interface |
| `test-mist.mjs` | Testes da animação, executados por `test.mjs` |
| `test-browser.mjs` | Testes no Chrome, com Playwright |
| `iniciar.sh`, `instalar.sh` | Início e instalação no Linux |
| `arte/nevoa.cpp` | Gerador da textura atual do Ghost |
| `arte/cristal.cpp` | Outro gerador de imagem do Ghost, fora da distribuição |
| `previa/` | Imagens e vídeos de demonstração |

**Arquivos gerados:** não edite `worker/index.js` nem `Offline.html`. A próxima execução de `compose.mjs` descarta as mudanças.

`server.mjs` também não funciona sozinho: ele usa `PAGE` e `POLICY`, que o gerador acrescenta ao final de `worker/index.js`.

## Caminho de um pedido

Este é o fluxo do GhostKey e do Ghost Dial com o servidor local e a chave temporária.

```mermaid
sequenceDiagram
  actor P as Pessoa
  participant A as ui/app.js
  participant S as server.mjs
  participant B as SQLite
  P->>A: Solicitar código
  A->>A: Gera um par de chaves por rota
  A->>S: issue, com as duas chaves públicas
  S->>B: Remove vencidos e grava o pedido
  S-->>A: id, dois desafios e validade
  P->>A: Escolhe a rota e confirma
  A->>A: Assina o desafio da rota
  A->>S: verify, com rota e assinatura
  S->>B: Lê o pedido ainda válido
  S->>S: Verifica a assinatura
  S->>B: Remove a linha
  S-->>A: Rota e serviço autorizados
```

A remoção da linha garante o uso único. Se duas respostas válidas chegarem juntas, somente a que remover a linha recebe a autorização. Uma assinatura inválida não consome o pedido.

Na versão offline, `redeem()` faz a verificação na própria aba e nenhuma chamada de rede ocorre.

## Interface

`ui/app.js` não usa framework. Três ideias bastam para se localizar:

- **Telas:** `view()` monta cada etapa e controla foco, progresso, imagem e contagem do prazo. As telas principais são `start()`, `authorize()`, `editor()`, `success()` e `fail()`.
- **Ações:** cada botão tem um atributo `data-act`, que corresponde a uma função no objeto `handlers`.
- **Respostas atrasadas:** `release()` incrementa `epoch` e descarta o pedido atual. As funções assíncronas comparam esse número antes de atualizar a tela, para ignorar respostas de um pedido antigo.

| Método | Identificador | Versão | Prazo | Funções principais |
|---|---|---|---|---|
| GhostKey | `key` | 0.4 | 60 s | `issue()`, `authorize()`, `sign()` |
| Ghost Dial | `dial` | 0.4 | 60 s | `issue()`, `hit()`, `sign()` |
| Substituição | `sub` | 0.3 | 120 s | `issueLegacy()`, `editor()`, `verify()` |
| Senha fixa | `fixed` | 0.2 | 120 s | `issueLegacy()`, `auth()`, `verify()` |

## Animação

`ui/mist.js` desenha o Ghost em um Canvas sobre a imagem original. A cada quadro:

1. `blow()` abre o véu no trajeto do ponteiro.
2. `simulate()` move e dissipa a névoa e fecha a abertura.
3. `surface()` calcula a posição e a transparência da malha.
4. `facet()` desenha os triângulos com a textura.

São até 30 quadros por segundo em repouso e 60 durante o gesto. O desenho para quando o Ghost não está visível, a aba fica oculta ou a animação é pausada. Se o Canvas não puder ler a textura, a imagem original continua na tela.

## Geração e política de conteúdo

`compose.mjs` converte fontes e imagens em `data:`, incorpora estilos e scripts e calcula um hash SHA-256 de cada bloco para a política de conteúdo. O navegador recusa um bloco que não corresponda ao hash. Por isso, toda mudança em `ui/` ou `server.mjs` exige uma nova geração. O gerador interrompe o processo se encontrar erro de sintaxe ou recurso externo.

## Como fazer uma mudança

1. Edite os arquivos em `ui/` ou o `server.mjs`.
2. Gere os artefatos com `node compose.mjs Offline.html`.
3. Execute `node test.mjs`.
4. Reinicie o servidor e confira no navegador. Os testes com Chrome estão descritos no [README](../README.md#desenvolvimento-e-testes).
5. Atualize `SHA256SUMS`. O instalador confere essa lista e copia somente os arquivos que estão nela.

Para recalcular os arquivos já listados:

```bash
awk '{print $2}' SHA256SUMS | xargs sha256sum > SHA256SUMS.novo
mv SHA256SUMS.novo SHA256SUMS
```

Para distribuir um arquivo novo, acrescente também a linha dele:

```bash
sha256sum ./caminho/do/arquivo >> SHA256SUMS
```
