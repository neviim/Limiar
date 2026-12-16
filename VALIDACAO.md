# Validação do Limiar v0.7

O usuário executou `node test-browser.mjs` no Chrome e compartilhou a saída com todos os testes funcionais aprovados. O ensaio incluiu animação offline, gesto, retorno, pausa, movimento reduzido, passkey com autenticador virtual, falha de rede e recuperação. Nas versões HTTP e offline, passou pelos quatro métodos, duas rotas, recusa, reutilização, cancelamento, histórico e expiração.

O usuário também executou a mesma suíte com `AXE=1`. Todos os testes passaram e a auditoria automatizada não reportou violações nas telas verificadas.

A inspeção visual direta pelo assistente permanece pendente, pois o serviço de acesso ao navegador estava indisponível. A auditoria automatizada não cobre todos os aspectos de acessibilidade.
