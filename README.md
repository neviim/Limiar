# Limiar Ghost · v0.7

![Tela do Limiar Ghost](previa/desktop.png)

*Tela da v0.5. O visual do Ghost foi atualizado na v0.7 e pode ser visto na [prévia atual](previa/ghost-nevoa.png).*

Laboratório de autorização com dados fictícios. Abra **Offline.html** no navegador para testar sem instalação. As fontes, imagens e scripts ficam no próprio arquivo. A versão offline valida os quatro métodos na aba. Para verificar assinaturas no servidor ou experimentar uma passkey de laboratório, inicie a versão local.

## Documentação

| Documento | Conteúdo |
|---|---|
| [Arquitetura](docs/ARQUITETURA.md) | Organização do código, fluxo de um pedido e como fazer uma mudança |
| [API local](docs/API.md) | Campos, respostas, erros e exemplo em Node.js |
| [Protocolo](PROTOCOLO.md) | Roteiro de comparação, garantias e limites de segurança |
| [Validação](VALIDACAO.md) | Testes executados e verificações pendentes |

## Iniciar no Linux

Na pasta do projeto, com Bash e Node.js 24 ou superior com `node:sqlite`, execute

```bash
node test.mjs
bash iniciar.sh
```

Abra [localhost na porta 4174](http://localhost:4174). Mantenha o terminal aberto. O processo escuta apenas em 127.0.0.1 e aceita o nome localhost. Se a porta estiver ocupada, use `PORT=4180 bash iniciar.sh` e abra [localhost na porta 4180](http://localhost:4180). O aviso de SQLite experimental pode aparecer no Node 24. A aplicação dispensa pacotes npm, Docker e contas externas.

Use um navegador atualizado com Web Crypto. No rodapé, **Servidor local** identifica a versão servida pelo Node e **Offline** identifica a cópia independente. Na etapa de confirmação, confira onde o método será validado.

## Experimentar

1. Escolha **GhostKey**, o serviço e um canal simulado. Solicite o código e confira o destino, a operação e a validade.
2. Abra o GhostKey, escolha **Principal** e assine com a chave temporária. A imagem do carro confirma a rota. Use **Testar reutilização** para ver a recusa.
3. Em uma nova solicitação, escolha **Ghost Dial**. Toque nos números em ordem inversa ou use as teclas de 1 a 8 e confirme para ver o ninja. Backspace apaga o último dígito. Uma sequência incorreta permite nova tentativa dentro do prazo.
4. Abra **Comparar** para conhecer as quatro opções. **Como testar** mostra as regras do método selecionado. O **Histórico** guarda até 40 eventos na aba. Os detalhes estão em [PROTOCOLO.md](PROTOCOLO.md).

## Ghost de névoa

Passe o ponteiro sobre o personagem ou deslize o dedo pelo centro do mostrador. O véu se abre em fios de névoa que acompanham o gesto e sobem devagar. Retire o ponteiro ou solte o dedo para ver o Ghost se recompor. No celular, arraste pelo aro para rolar a página. A interação é visual e não altera a autorização nem o prazo do código.

O botão no rodapé pausa e retoma o movimento. A animação respeita a preferência do sistema por movimento reduzido e para quando o Ghost sai de cena ou a aba fica oculta. Se o navegador não conseguir ler a textura no Canvas, a imagem estática permanece disponível.

Veja o [Ghost no mostrador](previa/ghost-nevoa.png), a [prévia da animação](previa/ghost-nevoa.mp4) e a [arte em 8192 × 8192](previa/ghost-8k.webp). O vídeo usa quadros do renderizador com gestos simulados e fundo composto separadamente. A aplicação incorpora apenas a textura de 1280 × 1280.

## Instalar, atualizar e reverter

Se recebeu o pacote Linux, use uma conta comum e GNU coreutils. Para instalar uma cópia privada, execute uma linha por vez.

```bash
unzip Limiar_Ghost_v0.7_Linux.zip
cd Limiar-Ghost
bash instalar.sh
bash "$HOME/Projetos/Limiar/v0.7/iniciar.sh"
```

O instalador confere `SHA256SUMS`, executa os testes e recusa um destino já existente. Para outro destino, passe uma pasta nova como argumento de `instalar.sh`. As versões anteriores ficam preservadas. Ctrl+C encerra o servidor e descarta o banco em memória. Feche as abas para encerrar a sessão. Para voltar à instalação anterior, inicie o script da pasta antiga. Não há serviço de inicialização automática.

## Desenvolvimento e testes

Edite `ui/index.html`, `ui/style.css`, `ui/app.js`, `ui/mist.js` ou `server.mjs`. O gerador incorpora recursos e calcula os hashes da política de conteúdo. A cada mudança, regenere os dois artefatos, teste e reinicie o processo local.

```bash
node compose.mjs Offline.html
node test.mjs
bash iniciar.sh
```

A suíte do Node usa SQLite em memória, assinaturas de teste e a lógica da interface. Inclui `test-mist.mjs`, que mede a transparência do rastro e a recomposição do véu com eventos simulados e verifica pausa, movimento reduzido e visibilidade. O gerador confere a sintaxe dos scripts antes de gravar os arquivos. Os testes detectam divergências entre a textura, os scripts e a página gerada.

A verificação adicional usa Chrome instalado e Playwright em uma pasta temporária. Com o servidor ativo, execute em outro terminal

```bash
limiar_qa="$(mktemp -d)"
npm install --prefix "$limiar_qa" --no-save --ignore-scripts playwright@1.61.1 axe-core@4.14.1
NODE_PATH="$limiar_qa/node_modules" node test-browser.mjs
NODE_PATH="$limiar_qa/node_modules" AXE=1 node test-browser.mjs
```

O primeiro ensaio verifica a política de conteúdo normal. O segundo permite injetar o axe apenas no navegador de teste. A passkey usa um autenticador virtual descartável. Ajuste `PORT` também nos testes se mudar a porta do servidor. As fontes Geist e Geist Mono usam a licença SIL OFL incluída em `ui/`.

Antes de redistribuir, revise as mudanças e atualize `SHA256SUMS`. A lista cobre os arquivos da distribuição e serve para detectar alterações na cópia.

### Reproduzir a arte

Esta etapa é opcional. O código em `arte/nevoa.cpp` gera uma vista com transparência, em WebP de qualidade 94. Para comparar as duas imagens sem sobrescrever as originais, use G++ com C++17, OpenMP e os arquivos de desenvolvimento da libwebp.

```bash
arte_tmp="$(mktemp -d)"
g++ -std=c++17 -O3 -ffast-math -fopenmp arte/nevoa.cpp -o "$arte_tmp/nevoa" -lwebp
"$arte_tmp/nevoa" 1280 "$arte_tmp/ghost.webp"
"$arte_tmp/nevoa" 8192 "$arte_tmp/ghost-8k.webp"
sha256sum ui/ghost.webp "$arte_tmp/ghost.webp" previa/ghost-8k.webp "$arte_tmp/ghost-8k.webp"
```

O primeiro argumento define o lado da imagem em pixels, entre 128 e 8192. A geração em 8K usa mais de 256 MiB de memória. Os hashes podem variar com o compilador, a arquitetura e a versão da libwebp.

## Escopo

Os canais Telegram, Discord e Nostr simulam mensagens. O NAS e Projetos simulam listagens. O laboratório não usa credenciais pessoais nem conecta contas. A passkey opcional pode persistir no dispositivo. Leia [as limitações do protocolo](PROTOCOLO.md) antes de cadastrá-la.
