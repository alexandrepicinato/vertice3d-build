# Validação — Vértice 1.4.0

## Resultado observado

- Aprovado: verificação de tipos TypeScript e compilação de produção Vite.
- Aprovado: 35 testes automatizados em 9 arquivos. Incluem os 26 casos anteriores e 9 casos novos.
- Os novos testes verificam inicialização sem vendas fictícias, preservação das fichas comerciais anteriores, identidade torre/pavimento/unidade, serialização e isolamento entre alternativas, rejeição de IDs duplicados e vínculos inválidos, limite de dados, projeção compatível e recusa de geometrias incompatíveis antes de alterar o estudo.
- Também verificam a identidade e posição de uma torre nova ao reaplicar a volumetria, o fluxo do questionário copiado (ambientes, móvel e torre em L), a abertura da planta individual, o acesso à portaria e o bloqueio de edição para leitores.
- Testes de interface executados em DOM simulado. O renderizador de cena foi substituído nesses testes; eles não validam a imagem 3D.

## Bloqueios e verificações não executadas

- Navegador local: bloqueado ao iniciar Chromium, por `socket() failed: Operation not permitted`.
- Navegador conectado: não alcançou a aplicação local (`ERR_CONNECTION_REFUSED`).
- Não foram obtidas capturas válidas em desktop, tablet ou celular. Não foram calculados SSIM, diferenças RGB ou percentual de fidelidade visual.
- PHP CLI e MySQL não estavam disponíveis. Não foram executados os validadores PHP nem os testes de instalação, autenticação, concorrência e gravação em banco real.
- A confirmação final de salvamento, integridade PHP/MySQL e renderização precisa ocorrer na hospedagem de destino.

## Origem e decisões de integração

Observado: a base recebida foi Vértice 1.3.0 e a referência de código foi Prisma Estúdio 2.0. O configurador, a topologia, as plantas, os objetos e os módulos comerciais/condominiais foram copiados do código fornecido.

Projetado: navegação do módulo em abas para manter a única barra lateral do Vértice; troca de mensagens restrita à origem, janela incorporada e canal da instância; dados persistidos no JSON da alternativa com validação PHP e mesmas permissões do estudo. O portal do morador é prévia administrativa.

A integração da volumetria é deliberadamente limitada aos parâmetros representáveis pela implantação atual. Plantas e preços individuais não alteram silenciosamente a análise financeira do Vértice.

## Arquivos principais alterados

- `source/src/components/ProjectStudio.tsx`, `Studio.tsx`, `WorkflowNavigation.tsx` e `source/src/style.css`.
- `source/src/lib/project-studio.ts` e `types.ts`.
- `estudio/`: cópia local do aplicativo de referência, adaptação visual e ponte com o estudo.
- `private/core.php`, `schemas.php`, `studio-validation.php` e `studio-topology.php`.
- `.user.ini`, `app.html` e arquivos compilados em `assets/`.
- Guias de atualização, validação e testes em `source/tests/project-studio*.test.ts`.

## Conferência na instalação

Abra um estudo existente, entre no estúdio, personalize uma torre e uma unidade, aguarde o indicador de salvamento e recarregue. Confira outra alternativa e uma conta de leitura. Exporte e reimporte o JSON. Antes de aplicar volumetria a um estudo real, confira os limites descritos em `ATUALIZAR-1.4.0.md`. Estes passos não foram executados em produção nesta entrega.
