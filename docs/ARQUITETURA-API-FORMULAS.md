# Arquitetura, APIs e fórmulas - 1.5.0

## Componentes e persistência

| Caminho | Responsabilidade |
|---|---|
| index.php, app.html, assets/ | Entrada autenticada e SPA compilada |
| login.php, users.php, password.php, logout.php | Contas, sessão e membros |
| install.php / update.php | Bootstrap e migrações aditivas |
| api.php / private/core.php | Roteamento, PDO, sessão, CSRF, validação e autorização |
| private/schema.sql / schemas.json | Estrutura base e contratos de entrada legíveis |
| private/calculations.php | Cálculos determinísticos independentes da UI e de IA |
| private/build-api.php | API do motor, cálculo, documentos e auditoria |
| private/planning.php | EAP, CPM e distribuição mensal |
| private/migrations.php / migrations/ | Versões SQL, lock e checksum |
| motor.php, motor/host.js | Tela independente, comunicação com estúdio, gravação, revisão e histórico de sessão |
| motor/renderer.js | Renderização Three.js, câmera, seleção e adaptação de interiores |
| estudio/ | Editor e registros já existentes; Canvas original preservado como fallback |
| cadcraft/, vendor/, data/ | CAD/WASM, bibliotecas cartográficas e dados locais preservados |
| source/src/ | React/TS e JS fonte do frontend/motor |
| source/tests/ | Testes e dados sintéticos |

O renderizador recebe geometria e propriedades do estúdio. Não calcula retorno financeiro nem consulta IA. O host faz a ponte com REST; o PHP valida e persiste. O estudo principal consome uma projeção compatível após comando explícito. O postMessage verifica origem, janela e canal; a API continua verificando autorização independentemente da UI.

Tabelas base: vx_users, vx_companies, vx_members, vx_studies, vx_versions, vx_profiles, vx_cad, vx_opportunities, vx_limits e vx_tokens. Novas: vx_migrations, vx_calculations, vx_plans, vx_documents e vx_audit. Há chaves/índices e FKs com estudo/empresa. Cenários, torres, unidades, regras, financeiro e estúdio continuam dentro do JSON do estudo; **não foram transformados em todas as entidades normalizadas exigidas no prompt**. Isso conserva o contrato/dados originais. Exclusão/reestruturação de cenários deve considerar registros vinculados adicionais.

## Contrato REST adicional

Base: `api.php?route=NOME` (também `api/NOME` via rewrite). Respostas JSON UTF-8, exceto download binário. Auth retorna token CSRF da sessão. Todos os POSTs exigem `X-CSRF-Token`; parâmetros company/study/scenario não autorizam acesso sozinhos.

| Rota | Método | Entrada principal | Resultado |
|---|---|---|---|
| auth | GET | sessão | user e csrf |
| workspaces | GET | sessão | empresas permitidas |
| studies | GET/POST | company; estudo e revision no POST | contrato original e histórico preservados |
| calculate | GET | company, study, scenario | cálculo do cenário salvo |
| calculate | POST | company, studyId, scenarioId, scenario | valida e calcula proposta sem gravá-la; consulta também permitida ao viewer |
| studio | GET | company, study; scenario opcional | study, revision, readOnly |
| studio | POST | company, studyId, scenarioId, revision, raw, action save/apply | estudo atualizado, revision; gravação transacional |
| planning | GET | company, study, scenario | plan, revision |
| planning | POST | company, studyId, scenarioId, revision, plan | plano calculado e nova revisão |
| documents | GET | company, study, scenario; id opcional | lista ou download attachment |
| documents | POST multipart | parâmetros GET + file | valida e grava documento privado |
| documents | POST | parâmetros GET + remove=ID | remove documento autorizado |
| audit | GET | company, study, scenario | até 100 eventos recentes do estudo |

Códigos: 400 entrada incompatível, 401 sem sessão, 403 sem acesso/CSRF, 404 não localizado na empresa, 409 conflito, 413 limite, 500 erro interno, 503 instalação/dependência indisponível. Uma revisão atrasada nunca deve ser automaticamente reenviada como atual: reabra e revise o conflito. O cliente mantém backup da proposta recusada no motor independente. APIs originais de CAD, território e oportunidades foram preservadas.

Documento: nome até 180 caracteres; PDF/PNG/JPG/TXT/CSV com combinação MIME/extensão; conteúdo em MEDIUMBLOB, nunca em diretório executável. Download sem cache e com nosniff. Quota da empresa é conferida dentro de transação. Limites de PHP/MySQL/hospedagem podem ser mais restritivos.

## Cálculo e unidades

Geometria local usa metros e m²; GeoJSON usa coordenadas geográficas e exige a transformação prevista na importação. Não use graus como metros. Áreas usam produto vetorial (shoelace); perímetro usa distância euclidiana entre vértices. Torre é retângulo orientado; projeções são verificadas contra lote/envelope e sobreposição por eixos separadores. Recuo automático só cobre polígonos convexos; não é solução geral de legislação/geometria.

Área máxima computável = área do lote × coeficiente informado. Projeção indicativa = lote × taxa de ocupação / 100. Permeabilidade mínima = lote × taxa / 100. Essas expressões não substituem definições/exceções municipais. Fontes e vigência são registradas; “conferido” significa declaração do usuário, não validação por autoridade.

O modelo existente distingue projeção, áreas construídas, computáveis, privativas/vendáveis, circulação e vagas segundo os parâmetros do cenário. Para a formulação exata de cada campo, consulte engine.ts/calculations.php e a ajuda do indicador; os dois motores foram comparados numericamente. Sem topografia medida, não há quantitativo de terra.

VGV estimado = área vendável × preço médio/m² do cenário. O espelho de unidades tem preços comerciais próprios e não é automaticamente usado no VGV da viabilidade. Custos somam aquisição e componentes configurados, percentuais e contingência conforme o modelo. Resultado e margens dependem de valores positivos válidos; divisões por zero retornam estado neutro/indisponível apropriado. “Margem sobre receita” = resultado / receita; “sobre custo” = resultado / custo. Não confundir margem com taxa de retorno periódica.

Fluxo mensal: entradas, aquisição, projetos, construção linear ou curva senoidal, receitas distribuídas por vendas/recebimentos, tributos, ajustes e dívida. Se uma premissa não é informada, o software não busca automaticamente um valor de mercado. Fluxo do projeto e do capital próprio são apresentados separadamente, com empréstimos, juros e amortização explícitos.

Taxa mensal equivalente = (1 + taxa anual)^(1/12) - 1. VPL = soma de FC_t / (1 + taxa mensal)^t, com t=0 no primeiro mês. TIR resolve VPL=0 via intervalos/bisseção; sem raiz válida ou com múltiplas mudanças de sinal, retorna estado indisponível/ambíguo. TIR anual equivalente = (1 + TIR mensal)^12 - 1. Não escolher arbitrariamente uma entre múltiplas TIRs. O payback considera o primeiro mês cujo acumulado permanece não negativo até o fim, sem interpolação diária; descontado usa fluxo descontado. Necessidade de capital considera o pior saldo acumulado, conforme a modalidade de fluxo.

Cálculos usam ponto flutuante de 64 bits; apresentação monetária normalmente arredonda a centavos, sem arredondar cada etapa intermediária. Não é sistema contábil de partidas com precisão decimal legal. Nos testes de paridade, tolerância absoluta de 0,00001 nos resultados/linhas e 0,001 na conferência visual resumida. Não existe garantia metrológica de dimensões provenientes de mapas ou desenhos conceituais.

Snapshots: versão do motor, data UTC, SHA-256 do cenário canônico (chaves ordenadas) e resultados. O hash identifica entradas, não constitui assinatura digital. Datas exibidas nos logs podem estar em UTC. Estudos têm revisão otimista; planejamento tem revisão independente. Auditoria cobre operações novas, não é registro completo/inviolável de todo acesso anterior.

## Planejamento

Até 200 atividades, horizonte máximo de 7.300 dias, custos não negativos e progresso 0..100. Dependências são término-início sem defasagem. Ordenação topológica rejeita ciclos, referência ausente e autorreferência. Passagem para frente calcula início/fim mais cedo; passagem para trás calcula tarde/folga; folga zero identifica caminho crítico. Datas são dias corridos, sem feriados ou nivelamento de equipe. Custo distribuído linearmente por dias da atividade e agregado por mês; marco concentra custo na data. Progresso informado não prova medição de campo. O cronograma não altera orçamento ou fluxo sem ação explícita.

## Desenvolvimento e dependências

Em source/: Node 22.13+ para desenvolvimento, `npm ci`, `npm run check`, `npm test`, `npm run build`. O build gera motor/*.js e assets/*.js/css, além de app.html. Não se deve executar npm no servidor compartilhado para instalar a plataforma. Bibliotecas de produção usadas estão nos bundles/vendor; licenças de dependências compiladas em docs/licencas/. Artefatos antigos de build foram conservados nesta evolução para compatibilidade, mas app.html referencia a compilação atual.

Testes PHP: `php source/tests/build-backend.php CAMINHO-RAIZ` e `php source/tests/domain.php CAMINHO-RAIZ source/tests/build-fixture.json`. Runner HTTP documentado em TESTES.md usa uma base descartável e runtime configurado por VERTICE_RUNTIME. **Nunca apontar para produção.** Scripts integration.py e relatórios de versões anteriores são históricos e não são o comando de validação desta entrega.

Fontes técnicas consultadas: documentação oficial PHP de PDO/transações (https://www.php.net/manual/en/pdo.transactions.php), uploads (https://www.php.net/manual/en/features.file-upload.post-method.php) e Fileinfo (https://www.php.net/manual/en/function.finfo-file.php). A escolha de não prometer rollback de DDL decorre do comportamento documentado do MySQL/PDO.
