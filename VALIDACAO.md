# Validação — Vértice 1.2.0

Data: 04/11/2026. Base: Vértice 1.1.0 Brasil entregue nesta conversa.

## Aprovado em ambiente isolado
- TypeScript: grafo completo da aplicação, incluindo as páginas novas.
- Build: Vite 8.0.13 / React 19.2.6, assets de produção e app.html.
- 19 testes Vitest/jsdom: catálogo nacional; filtros; cadastro por cidade; novo estudo na cidade escolhida; orçamento nominal conciliado com a análise estática; juros/principal/dívida final; NPV e IRR de exemplos independentes publicados; TIR ambígua/sem solução; preço máximo do terreno e equilíbrio por NPV; horizonte de recebimentos; esquemas legados; fontes vencidas/alteradas; medianas e CSV de custos; transformação de coordenadas em ambos os hemisférios; menu com ferramentas preservadas; campos inválidos; navegação integrada; retirada da revisão após alterar premissas; nenhum carregamento de mapa antes da autorização.
- PHP WebAssembly: testes antigos de esquema, geometria e paridade financeira; filtros nacionais; preservação dos campos cashflow, visual, regulation, market e decision; rejeição de pagamentos >100%, liquidação anterior ao fim da obra, datas/URLs inválidas, revisão incompleta e referências duplicadas.
- PDF de teste: relatório de 11 páginas gerado com jsPDF, renderizado com Poppler e inspecionado visualmente. Plantas, premissas, fluxo, referências e conclusão foram conferidos. O PDF de teste é apenas evidência interna e não é um laudo do imóvel do usuário.
- Compatibilidade: nenhum DDL alterado; os novos campos são opcionais no payload JSON. O esquema PHP foi regenerado a partir de Zod, preservando as demais entidades.

## Não verificado em produção
- Não há teste completo com o banco MySQL/MariaDB e o Apache da hospedagem do usuário. Login, persistência real e atualização precisam ser conferidos no servidor.
- A inicialização do Chromium local está bloqueada pela restrição de socket deste ambiente. Não foram obtidas capturas reais das páginas em 1440×900, 768×1024 ou 390×844. Os testes jsdom validam comportamento/estrutura, sem layout ou WebGL.
- A camada detalhada MapLibre/Three.js é implementação real e compartilha buildModel com o estúdio. Foram testados os eixos e a ancoragem; a renderização GPU, sombras/oclusão, desempenho e exportação PNG com fontes externas não foram validados em navegador real.
- Mapas e serviços municipais reais permanecem sujeitos à disponibilidade, licença e CORS. A indisponibilidade de IBGE foi simulada nos testes. Não se afirma acesso cadastral para todos os municípios.

## Referências técnicas utilizadas
- CustomLayerInterface / CustomRenderMethodInput, documentação MapLibre GL JS: https://maplibre.org/maplibre-gl-js/docs/API/interfaces/CustomLayerInterface/ e https://maplibre.org/maplibre-gl-js/docs/API/type-aliases/CustomRenderMethodInput/ . O pacote local usa MapLibre 5.24.0; a presença de defaultProjectionData foi conferida no código distribuído.
- NPV: https://numpy.org/numpy-financial/latest/_api_stubs/numpy_financial.npv.html . Exemplo testado: [-40000, 5000, 8000, 12000, 30000], taxa 8%, resultado 3065,22267.
- IRR: https://numpy.org/numpy-financial/latest/_api_stubs/numpy_financial.irr.html . Exemplos e alertas de múltiplas raízes usados para validação independente; não há dependência de NumPy em produção.

Relatório estruturado em source/relatorio-1.2.0.json. Métodos, fluxo de uso e limitações funcionais em ATUALIZAR-1.2.0.md.
