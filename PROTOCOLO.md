# Limiar Ghost 0.7 · laboratório local
Consulte README.md para iniciar. Mantenha o relógio correto e use apenas dados fictícios.

O rodapé identifica a versão da aplicação. A etiqueta ao lado do Ghost indica a versão do método selecionado. A versão 0.7 continua usando os protocolos 0.4, 0.3 e 0.2.

## Roteiro de comparação
1. Na tela inicial, toque em Comparar. Escolha serviço e canal, depois solicite o código.
2. GhostKey usa uma chave temporária por rota. Confirme o pedido, escolha Principal (carro) ou Alternativa (ninja) e assine. Testar prova inválida mostra o Ghost. Reutilização reenvia a prova já consumida na v0.4.
3. Ghost Dial apresenta três dígitos distintos. Toque nos números em volta do fantasma e depois assine. Se aparecer 2 · 6 · 3, use 263 para o carro, 362 para o ninja ou 111 para a recusa. Limpar zera a entrada. Cada pedido muda o desafio. A sequência é pública e só escolhe a rota.
4. Na v0.3 remova ! para o carro ou troque por ? para o ninja. Em ambos os casos troque # por J, * por A, % por D e $ por S. Na v0.2 use garagem ou ninja. Ambas duram 120 segundos e rodam na aba.
5. Para testar a outra rota após sucesso, solicite novo código. Histórico guarda só os últimos 40 eventos da aba.

## Protocolo e limites
O adaptador local executa o Worker com SQLite em memória. O servidor valida as duas chaves públicas P-256 antes da emissão. Um pedido recebe 32 bytes aleatórios e duas entradas de assinatura SHA-256 sobre o contexto serializado e o índice da rota. O contexto inclui origem, chaves, operação, serviço, canal, tipo e validade. O laboratório limita o banco a 64 pedidos pendentes. Pedidos vencidos são recusados e limpos na próxima emissão.

Após a verificação, a autorização e o cancelamento disputam a mesma linha. Só vence quem remover uma linha ainda válida. O cancelamento exige o identificador e o primeiro desafio. Se não houver confirmação do servidor, a interface informa que descartou o pedido localmente. Fechar a aba tenta cancelar o pedido sem garantia de entrega. O prazo no servidor continua valendo. Uma falha de rede durante uma assinatura pode ocorrer depois que o servidor consumiu o pedido. A interface só apresenta sucesso após receber a resposta esperada.

O estado offline é apenas da aba. As chaves temporárias P-256 são geradas por Web Crypto com chave privada não exportável pela API. Isso não garante proteção de hardware. Os arquivos gerados usam [política de conteúdo com hashes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP) para scripts e estilos. A cópia offline bloqueia conexões. O servidor permite conexões à própria origem e bloqueia o carregamento em frames.

Em localhost, Chave temporária → Alterar permite criar uma passkey de laboratório ES256. O navegador pode pedir PIN, biometria ou chave física. A credencial pode ser sincronizada e permanecer no dispositivo. A associação do simulador some ao recarregar. Remova a credencial Teste LIMIAR no gerenciador ao fim. Uma mesma passkey assina desafios distintos por rota. A asserção é verificada no servidor com origem, hash do RP, desafio, presença, verificação do usuário e assinatura. O cadastro de teste aceita a chave pública apresentada pelo cliente por pedido. Não há validação de atestação, vínculo permanente com proprietário, verificação de contador ou política de recuperação. Quem abre a demo pode criar pedidos próprios. Esta não é uma implementação WebAuthn de produção. A opção depende do navegador e da política do domínio. Não se autentique com segredos reais.

Não há integração de cofre, bots, link de login externo ou isolamento contra coação. As imagens não são recursos protegidos. A interface de laboratório deixa as duas rotas explícitas. Para produção seria necessário cadastro autenticado por proprietário, verificador [WebAuthn](https://www.w3.org/TR/webauthn-3/) auditado, controle de sessão e de abuso, recuperação e revogação, autorização no serviço e avaliação do risco pessoal.
