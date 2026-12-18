# Relatório de testes realmente executados - Vértice Build 1.5.0

Data: 10/11/2026. Base: ZIP Vértice 1.4.0 fornecido. Ambiente descartável, com dados sintéticos. Sem acesso à hospedagem ou banco real do usuário. Nenhuma mensagem ou contato comercial enviado.

## Resultado

| Verificação | Resultado observado | Evidência |
|---|---|---|
| PHP syntax | 31 arquivos, zero falhas | php-lint.log |
| TypeScript | tsc --noEmit concluído sem erro | typescript.log |
| Produção | bundles do motor + Vite SPA gerados | build.log |
| JS/React | 38 testes passaram em 10 arquivos | vitest.log |
| Cálculo backend | 12.489 asserções passaram | backend-calculos.log |
| Contrato legado | schema, largura negativa, polígono cruzado e paridade financeira passaram | domain.log |
| HTTP/banco | 58 asserções passaram | http-integration.log |
| Migração legada | Estrutura 1.4 populada → migração 1.5 duas vezes, registros originais idênticos e um checksum registrado | http-integration.log; tests/upgrade.php |
| Export PDF | Arquivo real gerado com 11 páginas; páginas renderizadas e revisadas em mosaico, página de fluxo e capa em tamanho maior | DEMONSTRACAO-SINTETICA.pdf |
| Visual | Estúdio em desktop e quadro de 390×844; torre, seleção da unidade 501, ficha, abertura de planta com lista de ambientes | Inspeção de navegador; renderizador canvas-fallback |

As 12.489 asserções não representam 12.489 funcionalidades. A maioria compara valores e linhas de fluxo de 16 cenários entre PHP e TypeScript. Testes de fórmulas conhecidas e erros complementam essa paridade. Os testes JS de interface usam JSDOM, com serviços simulados; os testes HTTP usam banco real descartável.

## O que foi exercitado

- Instalador em subdiretório `/qa/`, conta/empresa iniciais e bloqueio de reinstalação.
- Login, token CSRF, recusa de gravação sem token, proprietário/consulta e empresa sem permissão.
- Salvar estudo, reabrir, histórico, revisão desatualizada, parâmetro inválido e persistência após logout/login.
- Calcular pelo PHP, salvar estúdio independente, aplicar projeção, rejeitar geometria inválida e conflito de revisão.
- Host do motor: confirmação depois de resposta, token enviado, desfazer persistido, erro de gravação/backup, viewer e origem não autorizada.
- Geometria conhecida: lote 40×60 m = 2.400 m², perímetro 200 m; recuos 5/3/4/3 m resultam em envelope 1.734 m²; torre 20×20 m, dois pavimentos e térreo = 1.200 m², área vendável 576 m², oito unidades e VGV R$576.000 com preço hipotético R$1.000/m². Sobreposição/separação de retângulos verificadas.
- VPL/TIR com valores conhecidos, inexistência/ambiguidade de TIR, dívida/juros, payback sustentado, percentuais, limites e fluxo mensal. Premissas fictícias explicitadas.
- Plano EAP: cálculo do caminho crítico, folgas, conservação de custos, recusa de ciclo/autorreferência/predecessora inexistente/data inválida/custo negativo; persistência e conflitos.
- Upload de TXT compatível, download exato, recusa de extensão PHP, restrição de leitura/escrita por empresa/perfil. Não é teste antivírus nem fuzzing de todos os formatos.
- Auditoria de operações novas, atualização idempotente e conservação byte a byte de payloads/hashes de senha/empresas/histórico/CRM no ensaio legado.
- Casos originais: navegação principal, oportunidades nacionais com falha de fonte, consentimento de consulta, questionário de torre, ambientes, planta, dados de unidades, revisão de fontes e cálculos financeiros.

## Ambiente e comandos

PHP CLI 8.4.24 e MariaDB 11.8.6, extraídos de pacotes Debian oficiais e conferidos por SHA-256. Frontend: React 19.2.0, Three.js 0.180.0, Vite 6.4.1, TypeScript 5.9.3, Vitest 3.2.4, Node local. Pacotes/versões completos em DEPENDENCIAS.md e source/package-lock.json.

Comandos efetivamente usados: `npm run build`, `npm run check`, `vitest run`; `php -l` por arquivo; `php source/tests/build-backend.php app`; `php source/tests/domain.php app app/source/tests/build-fixture.json`; `python3 app/source/tests/http-integration.py`; geração do PDF com `node --import tsx tests/make-report-sample.ts`; renderização com pdftoppm. Nos comandos com prefixo `app`, esse nome era o diretório da cópia de trabalho, não é uma subpasta obrigatória de produção.

Os logs finais estão em docs/evidencias/. Caminhos temporários neles identificam o ambiente de teste, não arquivos a instalar. Credenciais de teste são fictícias e só constam no runner descartável.

## Limites e ocorrências corrigidas

O teste novo do host inicialmente precisou de correções do próprio harness: resolução do caminho do bundle, TextEncoder/TextDecoder no JSDOM e espera pela conclusão assíncrona. O resultado final é 38/38. No produto, corrigiu-se navegação móvel cortada, backup de edição recusada e estado dos botões de desfazer/refazer. A compilação emitiu aviso de chunk principal acima de 500 kB; concluiu com sucesso. Esse aviso permanece como oportunidade de otimização, não como falha de build.

**Não executados / não comprovados nesta entrega:**

- WebGL2/Three.js em GPU: o navegador disponível utilizou fallback Canvas; renderizador GPU compilado, mas ainda sem homologação visual/funcional.
- Um único fluxo ponta a ponta autenticado que atravesse todas as telas, use GPU e exporte PDF em hospedagem real. Os testes visuais usaram fixture sintética em memória; a gravação real foi verificada por HTTP separadamente.
- MySQL 8.0, MariaDB 10.6 exatos, PHP 8.2 exato, Apache/LiteSpeed/cPanel/CloudLinux reais. A suíte HTTP usou roteador PHP de teste, portanto o 403 das pastas privadas não é evidência de execução do .htaccess no Apache. As regras foram preservadas/revisadas e precisam do teste de proteção indicado no manual.
- Conexões reais com todas as fontes de mapas, ERP/Sienge/WhatsApp/SMTP/LLM; não há esses conectores novos operacionais.
- Todas as exportações CAD/GLB em dispositivo real, limites máximos, desempenho de muitos usuários, load test e pentest completo.
- Restaurar backup real do usuário, migrar tenants de Gestrix/Engixx ou verificar conformidade municipal/LGPD.
- Funcionalidades marcadas parciais/pendentes em ESCOPO-E-LIMITACOES.md.

Conclusão: a evolução implementada passou nas verificações descritas. O pacote permite instalação e homologação do motor separado com os módulos preservados; não autoriza declarar o escopo integral do prompt concluído ou a plataforma homologada em produção.
