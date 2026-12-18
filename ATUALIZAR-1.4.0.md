# Vértice 1.4.0 — Estúdio de empreendimentos

## Atualizar uma instalação existente

1. Faça backup dos arquivos e do banco.
2. Extraia o conteúdo deste ZIP na pasta atual do Vértice/public_html, incluindo a nova pasta `estudio/`, os arquivos de `assets/` e os validadores em `private/`.
3. Preserve `private/config.php`, a chave de instalação atual e os arquivos privados da sua instalação. Não reinstale o banco. O ZIP não inclui configuração de banco.
4. Atualize o navegador com Ctrl+F5. Abra **2 · Empreendimento → Estúdio de empreendimentos**.

Não há SQL adicional. O estúdio é um campo opcional no JSON de cada alternativa das tabelas existentes `vx_studies` e `vx_versions`. Estudos antigos continuam válidos. O novo `private/schemas.php`, `private/core.php`, `private/studio-validation.php` e `private/studio-topology.php` devem ser atualizados juntos para o campo ser validado e preservado.

## O que foi copiado do Prisma Estúdio 2.0

- Questionário para prédios, pavimentos, unidades por pavimento, exceções por andar, dimensões, altura e preço inicial por m².
- Torres retangulares, L, U e contorno poligonal próprio; fachadas, sacadas e cobertura configuráveis.
- Planta padrão e personalização por unidade: nomes, usos, medidas, posições, portas, pisos e móveis com dimensões e acabamentos próprios.
- Espelho de vendas e condomínio, seleção na fachada e na matriz, plantas mobiliadas, clientes, propostas, portaria, encomendas, chamados, contas, visitantes e reservas.
- Aceitar proposta reserva a unidade. Registrar venda ou cobrança não realiza transação financeira externa.

O código do configurador e do renderizador do Prisma está incluído em `estudio/`. Não há CDN, API de IA ou serviço externo necessário para esse módulo. As integrações de mapas do Vértice mantêm suas próprias dependências e autorizações.

## Relação com o estudo

Ao abrir uma alternativa pela primeira vez, o módulo prepara uma cópia de suas torres, pavimentos, unidades e fichas comerciais existentes. Situações ausentes continuam **Não informado**. Não são criados compradores, moradores ou vendas fictícias. A planta inicial usa um ambiente livre; a distribuição pode ser gerada pelas perguntas. Ambientes antigos do desenho guiado não são convertidos automaticamente.

A cópia passa a ser gravada na alternativa quando uma alteração é confirmada. Depois disso, cada estúdio tem sua própria topologia, fichas e históricos. O espelho anterior do Vértice continua disponível. Alterações posteriores na implantação ou no espelho anterior não sobrescrevem o estúdio e não são sincronizadas automaticamente. Alternativas e empresas continuam isoladas pelo fluxo de estudos existente.

O módulo usa os acessos do Vértice: administradores/editores alteram o estudo e leitores somente consultam. **App do morador é uma prévia administrativa** dentro deste módulo; não cria logins individuais, links públicos ou convites. Não é um segundo sistema de autenticação de condomínio.

**Aplicar volumetria ao estudo** atualiza torres, dimensões, quantidade de pavimentos e unidades por pavimento na implantação existente, mantendo as posições das torres reconhecidas. Novas torres recebem posição preliminar e precisam ser posicionadas e conferidas. O terreno, as regras, as finanças, os desenhos e os registros comerciais anteriores permanecem no estudo. Revise recuos, colisões, áreas e viabilidade após aplicar.

A implantação atual do Vértice aceita até 16 torres retangulares, dimensões entre 8 e 80 m, altura entre pisos entre 2,5 e 5 m, mesma altura e número de pavimentos em todas as torres e 4, 8 ou 12 unidades em todos os andares. Configurações que não atendam a esses limites ficam disponíveis no estúdio; o botão de aplicação explica a incompatibilidade. Não há conversão aproximada silenciosa de L/U em retângulo.

A aplicação de volumetria não importa as plantas individuais, preços ou contas para a viabilidade. O caixa e o PDF financeiro continuam calculados pelas áreas geométricas e pelo preço/m² do Vértice. O valor comercial e a soma de ambientes do estúdio são independentes. Esta edição não equivale a um motor BIM ou projeto executivo.

## Salvamento, histórico e backup

As confirmações do estúdio atualizam o estado do estudo. O indicador de salvamento na barra superior do Vértice informa quando a gravação no servidor foi concluída. Em uma sessão autenticada, usa o salvamento automático, controle de revisão e permissões já existentes. Em demonstração sem login, exporte JSON para guardar o trabalho.

Ctrl+Z, Ctrl+Y e Ctrl+Shift+Z fora de campos de texto e o histórico de versões incluem o estúdio. **Backup JSON do estudo** exporta o estudo completo, incluindo todos os estúdios das alternativas, e pode ser importado pelo fluxo JSON existente. Não é uma cópia HTML autônoma. A restauração de backup cria uma nova cópia do estudo, conforme o comportamento anterior.

Limites do módulo: 100 torres, 60 pavimentos por torre, 24 unidades por andar, 3.500 unidades no total, 60 ambientes por planta e 25 móveis por ambiente. Até 3 MB de JSON por estúdio e 8 MB por requisição/backup do estudo completo. A hospedagem precisa aceitar esses limites; `.user.ini` ajusta o limite de POST para 12 MB. Não há limite de armazenamento garantido pela hospedagem.

Se a alternativa original ultrapassar 3.500 unidades, use **Iniciar pelo questionário** ou uma alternativa menor. Os dados originais são preservados. Unidades com histórico ou vínculos não podem ser removidas pelo questionário ao reduzir pavimentos.

## Validação desta entrega

Veja `VALIDACAO-1.4.0.md`. Compilação e testes automatizados foram executados localmente; PHP/MySQL, renderização real e operação da hospedagem ainda precisam ser conferidos no ambiente de instalação.
