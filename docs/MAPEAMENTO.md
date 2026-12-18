# Auditoria inicial — Vértice Build
Data: 10/11/2026. Base: Vértice 1.4.0. Original preservado. Inspeção precedeu alterações.

273 arquivos inventariados com tamanho e SHA-256; extração validou caminhos e links simbólicos. Nenhum script do ZIP foi executado durante a inspeção. Código da aplicação foi analisado por módulos; bibliotecas compiladas/WASM foram inventariadas, sem auditoria interna completa.

## Evidências visuais
- Prints A/B: edifício com cores por situação comercial, painel de unidades, interior 3D com nomes/áreas dos ambientes. Interface escura, navegação lateral e painel de propriedades.
- Vídeo de 149,27 s: amostragem a cada 5 s. 0–10s espelho de vendas e seleção; 15–20s planta/interior e aproximação; 25s ficha da unidade; 30s clientes; 35s indicadores; 60s CRM; 65s portaria; 70s ambientes; 75–80s edifício/ficha; 85–120s navegação móvel, morador, financeiro e consumo; 125–130s planta móvel. Trechos restantes mostram material promocional.
- Observado: telas, navegação, seleção, mudança de vista. Inferido: persistência, pagamentos, envio WhatsApp e autenticação de moradores. O vídeo não comprova esses serviços. Áudio não transcrito; movimentos entre amostras não foram auditados quadro a quadro.

## Matriz inicial
| Recurso | Evidência / implementação existente | Estado inicial | Evolução proposta |
|---|---|---|---|
| PHP/PDO/MySQL e sessão | api.php, private/core.php, schema.sql | Implementado, sem execução nesta auditoria | Testar instalação e sessões reais |
| Multiempresa e revisões | vx_companies, vx_members, vx_studies, vx_versions | Implementado com owner/editor/viewer | Preservar e ampliar controle por módulo |
| Terreno e medidas | Plan2D, geometry, PosteGridMap | Polígono, UTM, GeoJSON, recuos convexos | Reutilizar; não alegar união/divisão robusta |
| Mapas nacionais/municipais | BrazilWorkspace, territory, dados locais | Parcial, fontes externas | Preservar inclusive Xaxim/Chapecó |
| Torres/2D/3D | model, Scene3D, Studio | Implementado; pavimentos globais | Preservar |
| Plantas e interiores | estudio/, ProjectStudio, SalesSimulation | Implementado conceitual | Preservar referência do vídeo |
| CAD | cadcraft/, CadCraftEditor, vx_cad | DXF e WASM local | Preservar |
| Viabilidade | engine.ts, cashflow.ts | Browser; backend só snapshot estático | Motor PHP rastreável e verificação cruzada |
| Regras urbanísticas | RegulationWorkspace, regulation | Revisão/fontes no cenário | Preservar; sem base legal nacional certificada |
| Mercado/custos | MarketWorkspace | Comparáveis e CSV | Preservar |
| Cenários | Até 12 por estudo, histórico | Implementado | Comparação financeira no backend |
| CRM | Prospecting + estudio | Cadastro, etapas, filtros | Preservar; sem coleta automática |
| Relatórios | report.ts, exports.ts | PDF/CSV/JSON/GeoJSON/PNG/GLB | Incluir validação do backend |
| Instalação | install.php | Sem checagem versão DB; sem migração versionada | Corrigir, adicionar atualização preservadora |
| Planejamento | Não localizado | Ausente | EAP/Gantt/dependências/CPM e custos mensais |
| Topografia quantitativa | Camada WMS; plano horizontal no 3D | Parcial | Registrar lacuna; sem inventar elevação |
| Documentos gerais | DXF no banco | Parcial | Upload privado com validação |
| IA multiprovedor | Assistente determinístico; render 503 | Ausente para LLM | Documentar sem simular integração |
| Condomínio/portal | Dados dentro de studio JSON | Prévia administrativa | Não declarar portal independente/pagamentos |
| Integrações ERP/SMTP/WhatsApp | Sem conectores completos | Pendente | Preservar mapas; não enviar contatos |
| XLSX/KML/KMZ/terraplenagem/BIM | Não localizado | Pendente | Registrar escopo remanescente |

## Falhas / riscos encontrados
1. Validação anterior não executou PHP/MySQL; script integration.py depende de caminhos inexistentes neste pacote.
2. Instalador não impõe PHP 8.2 / MySQL 8 / MariaDB 10.6; não há trilha de migrações.
3. Snapshot financeiro PHP duplicado e incompleto: não expõe fluxo/VPL/TIR, envelope, premissas ou hash.
4. Documentação LEIA-ME contradiz versões posteriores sobre existência de fluxo/VPL/TIR.
5. Schema gerado em base64 dificulta revisão; preservar sem executar trechos arbitrários e tornar legível.
6. Assets antigos permanecem no pacote; dependências externas do estúdio precisam conferência para operação local.
7. RBAC de três níveis, sem controle granular por módulo. Tabelas de cenários/edificações são JSON dentro dos estudos, não entidades normalizadas.
8. Modelo de pavimentos globais e geometria residencial não cobre todos os usos mistos, loteamentos e torres independentes do prompt.

## Arquitetura da evolução
Manter SPA React compilada, páginas PHP e APIs existentes. Adicionar serviços PHP em private/, migrações aditivas, snapshots determinísticos com hash, API de cálculo autenticada por empresa, planejamento separado vinculado a estudo/cenário e documentos privados. Sem substituição de tenants ou atualização destrutiva. Dependências somente para build, não em produção. Cor azul/branco/cinza com tema escuro. Escopo completo do prompt permanece rastreado; entrega só declarará testado o que tiver evidência de execução.
