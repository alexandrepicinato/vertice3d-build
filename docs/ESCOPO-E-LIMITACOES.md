# Matriz final de funcionalidades - Vértice Build 1.5.0

Data: 10/11/2026. Esta matriz complementa a auditoria inicial. **Preservado** significa que o módulo da base 1.4 foi mantido no pacote; não significa que todos os seus fluxos foram testados. **Implementado/testado** identifica a evidência em TESTES.md. **Parcial** não atende ao requisito integral. **Pendente** não tem implementação operacional nesta entrega. Não há dados urbanísticos nacionais certificados embutidos.

| Tema do prompt | Situação final | Implementação e limite |
|---|---|---|
| Auditoria de anexos | Executada com limites | Inventário SHA-256 dos 273 arquivos originais; dois prints; vídeo amostrado a cada 5 segundos. Sem transcrição do áudio ou análise de cada frame. Bibliotecas binárias/WASM não tiveram auditoria interna. |
| Arquitetura PHP/MySQL | Implementado/testado | PHP/PDO, REST, SQL versionado e frontend compilado; produção sem Node. Testado PHP 8.4.24/MariaDB 11.8.6, ainda sem validação real em cPanel/MySQL 8. |
| UI técnica | Preservada e ampliada | Sidebar, etapas, mapa/2D/3D, propriedades, busca de ferramentas, tema. Azul aplicado na interface principal. Motor com abas próprias. Busca global em todos os registros, favoritos e central unificada de notificações permanecem parciais. |
| Motor separado solicitado | Implementado; GPU pendente | motor.php + host.js + renderer.js separados do domínio financeiro. Banco/sessão compartilhados; salvar e aplicar separados, conflito, importação/exportação JSON, desfazer/refazer. Inspiração funcional no vídeo, sem equivalência fotorealista exata. |
| Prospecção | Preservada/parcial | Oportunidades, filtros, localização e vínculo com estudo. Sem coleta automática contínua, cadastro completo de conectores/fontes e sem disparos comerciais. |
| Geometria de terrenos | Preservada/parcial | Polígono/vértices, metros, medidas, GeoJSON, CRS/UTM e CAD existente. União/desmembramento robusto, todos os recortes e importações KML/KMZ não concluídos. |
| Topografia | Parcial/pendente | Fontes/camadas cartográficas preservadas. Sem DTM mensurado integrado, curvas de nível geradas, perfis, platôs ou quantitativos de corte/aterro. Nenhuma altitude é inventada. |
| Urbanismo | Preservado; cálculo PHP adicionado | CA, ocupação, permeabilidade, recuos, altura e alertas; fontes/vigência/revisão por cenário. Não cobre automaticamente exceções de todos os municípios. Envelope automático apenas convexo. Não equivale a parecer legal. |
| Implantação 2D/3D | Preservada/parcial | Torres retangulares posicionáveis e parâmetros; volumetria, garagens e editor CAD. Modelo de viabilidade usa pavimentos comuns às torres. Render do motor aceita formas independentes, mas aplicação ao estudo é restrita. |
| Plantas/interiores | Preservadas | Questionário, ambientes, mobiliário conceitual, ficha e seleção de unidades. Não são BIM, compatibilização estrutural ou plantas executivas. |
| Usos mistos/industrial/loteamento | Parcial/pendente | Modelo predominantemente residencial; não há motor completo específico para cada uso do prompt. |
| Financeiro | Preservado; PHP testado | VGV por preço médio, custos parametrizados, margens, fluxo mensal, dívida, VPL/TIR, exposição e payback. VGV com preços individuais detalhados e conciliação do espelho com o fluxo não implementados; ROE requer interpretação do fluxo de capital próprio, sem promessa de todos os indicadores do prompt. |
| SINAPI/CUB | Parcial | Importação/cadastro de referências existente; sem sincronismo automático ou garantia de preços oficiais atualizados. |
| Cenários | Preservado/testes de domínio | Até 12 cenários por estudo, comparação e revisões. Ranking ponderado configurável com exclusão automática de ilegalidade crítica não concluído. |
| Planejamento | Implementado/testado; parcial no escopo integral | EAP, tarefas, marcos, dependências término-início, caminho crítico, folgas, Gantt, custos mensais e acumulados, progresso informado. Sem calendário útil/feriados, tipos avançados de vínculo, nivelamento de recursos, Linha de Balanço completa ou medição executiva. |
| IA | Parcial/pendente | Assistente determinístico existente preservado. Sem conectores OpenAI/Anthropic/Ollama, OCR ou agentes de prospecção operacionais. Render IA anterior informa indisponibilidade; nenhuma resposta fictícia. |
| Relatórios/exports | Preservados; PDF exercitado | PDF, CSV, JSON, GeoJSON, PNG, GLB e DXF pelo CadCraft compatível; nova memória de cálculo JSON e planejamento JSON. XLSX/KML/KMZ e export BIM não concluídos. Exportação GLB em GPU real e todos os DXFs não foram testados nesta rodada. |
| CRM/condomínio do vídeo | Preservados/parciais | Registros de clientes, unidades, propostas, portaria, chamados, cobranças e moradores no estúdio. Não constitui portal independente autenticado de moradores, cobrança bancária, assinatura ou envio WhatsApp. Não duplicou Prospecta Obras do Gestrix; esse módulo não estava no ZIP Vértice analisado. |
| Integrações | Preservadas/parciais | Mapas e fontes municipais existentes mantidos. Sem integração operacional Sienge/ERP/SMTP/WhatsApp ou catálogo multiprovedor com credenciais criptografadas. Sem autorização comercial exercida. |
| Multiempresa/RBAC | Implementado/testado; parcial | Empresas, membros e owner/editor/viewer, isolamento e revisão testados. Não há os dez perfis granulares do prompt, compartilhamento externo completo nem convites por provedor SMTP. |
| Documentos | Implementado/testado | Upload MIME/extensão/tamanho, BLOB privado, SHA-256, download autenticado; 8 MiB/arquivo e 100 MiB/empresa. Não é antivírus, classificação documental nem suíte LGPD certificada. |
| Segurança | Implementada com limites | PDO preparado, sessão/CSRF, hash de senha, rate limit existente, escapes, bloqueios private/source, regras por empresa, conflito e auditoria de operações novas. Sem pentest completo, auditoria de fornecedores/WASM ou certificação LGPD. |
| Instalador/atualizador | Implementado/testado | Instalação em subpasta, bloqueio de reinstalação, migração aditiva/checksum; ensaio de atualização preservou dados legados. Hospedagem real não acessada. |
| Jobs/cron | Pendente | Não exigidos para os fluxos locais; sem fila MySQL de jobs nem sincronização agendada nesta versão. |
| Independência de IA | Implementada | Cálculos e cadastros não exigem chave IA. Mapas externos ainda exigem conectividade; não há promessa de PWA totalmente offline. |
| Testes e entrega | Executados com limites | Testes JS, PHP, HTTP/banco, migração e visual fallback. Evidências e comandos no relatório; sem alegação de teste de cada item do prompt. |

## Compatibilidade e reaproveitamento

A estrutura principal, APIs existentes, estudos em JSON, empresas, histórico e arquivos do CAD foram mantidos. A nova migração só adiciona tabelas. O pacote original foi conservado fora da cópia de trabalho durante a auditoria. Arquivos de desenvolvimento de versões antigas permanecem como histórico; o build atual utiliza package.json e package-lock.json em source/. O manifesto de arquivos alterados permite conferir a evolução.

Não existe dado real de usuário no pacote novo. Fixture/demonstração são sintéticos e não são automaticamente importados no banco. O instalador cria apenas a conta e empresa informadas; o estudo inicial da interface contém premissas que devem ser substituídas ou identificadas como hipotéticas.

## Critérios de aceitação ainda não integralmente comprovados

Login, empresa, estudo, geometria/cálculo, motor salvar/aplicar, cenários persistidos, permissões, fluxo e atualização foram exercitados por testes automatizados em ambiente local. A interface do estúdio foi inspecionada em desktop e quadro de 390×844 usando dados sintéticos e persistência de teste em memória; a persistência real foi verificada separadamente via HTTP/MySQL. Portanto, **o fluxo completo autenticado com todas as etapas gráficas, GPU, PDF e restauração em cPanel não foi executado como um único teste ponta a ponta**. A renderização WebGL, desempenho de modelos grandes, fontes externas e implantação real precisam de homologação.

O escopo integral solicitado continua aberto nos itens explicitamente marcados como parciais ou pendentes. Não se deve anunciar esta entrega como plataforma completa e homologada em produção.
