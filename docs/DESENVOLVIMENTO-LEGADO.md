# Desenvolvimento
A aplicação já está compilada. Esta pasta não precisa ser enviada à hospedagem.
Para recompilar localmente: Node 22.13+ (ou 24), pnpm 11.25.0.
Na pasta source/, execute pnpm install --frozen-lockfile e pnpm build.
A compilação grava assets/ e app.html na pasta superior; não modifica o PHP nem config.php.
O código de backend executável está na pasta superior, em PHP.
tests/domain.php pode ser executado com: php tests/domain.php .. fixture.json
tests/integration.py é o harness utilizado durante a entrega: seus caminhos /tmp/vertice-runtime são específicos do ambiente de teste e precisam ser adaptados antes de reutilizar. Ele cria dados fictícios; não o execute em banco de produção.


## Testes nacionais da versão 1.1.0
O build de produção foi conferido com Vite 8.0.13, plugin React 6.0.2, React/React DOM 19.2.6, TypeScript 5.9.3 e as bibliotecas do aplicativo. PHP/MySQL continuam sendo o runtime de produção; Node é somente para desenvolvimento.

Testes de interface em DOM simulado: instale para teste `npm install --no-save --package-lock=false vitest@3.2.4 jsdom@26.1.0 @testing-library/react@16.3.0` e execute `npx vitest run --config vitest.config.ts`. O mapa WebGL é substituído por um componente de teste; esses testes não validam sua renderização.

Testes PHP sem banco: `php tests/domain.php .. fixture.json`, `php tests/national-backend.php .. fixture.json` e `php tests/territory.php ..`. O último deve rodar em cópia isolada, sem cache prévio de São Paulo, pois cria e remove seu próprio arquivo temporário em private/cache-territory. Nunca use banco ou arquivos de produção nos testes.

Os testes cobrem catálogo, filtros, escolha da cidade, falha do IBGE, cadastro com município/UF, ausência de coordenadas inventadas, parâmetros SQL vinculados e esquemas de persistência. O teste completo em MySQL/Apache e a validação visual em navegador permanecem pendentes; consulte VALIDACAO.md.


## 1.2.0 — estudo integrado
O esquema de estudo inclui campos opcionais cashflow, regulation, market, visual e decision. Não há alteração nas tabelas. JSON antigo continua válido. Depois de alterar Zod, execute `node generate-schema.mjs` para atualizar a validação PHP, que preserva os demais esquemas da API. Refinamentos de pagamentos, financiamento, datas e revisão também são verificados em private/core.php.

Os testes agora são todos os arquivos tests/*.test.ts e tests/*.test.tsx (19 casos). Cubram catálogo, fluxo nominal, NPV/TIR de referências independentes, financiamento, parâmetros inválidos, projeção geográfica, revisão documental, navegação integrada e bloqueio de mapa antes da autorização. A camada WebGL é uma implementação real, mas não foi renderizada em navegador neste ambiente.

`tests/analysis-backend.php ROOT FIXTURE_JSON` verifica preservação dos novos campos e rejeição de dados inválidos. `tests/make-analysis-fixture.ts` e `tests/make-report-sample.ts` são geradores locais de fixtures/PDF; podem ser executados com um transpiler TS de desenvolvimento, recebendo o caminho de saída como primeiro argumento. Não têm efeito sobre bancos reais. Os testes de fluxo e de modelo estão no frontend; o backend mantém validação e persistência. Não há promessa de equivalência a um serviço de avaliação financeira independente.
