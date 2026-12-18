# Vértice 1.2.0 — estudo integrado

## Atualizar sem reinstalar
1. Faça backup da pasta do aplicativo e do banco.
2. Extraia o conteúdo do ZIP na pasta atual do Vértice. Envie app.html, assets/, api.php, private/ e os demais arquivos. O aplicativo já está compilado para public_html.
3. Preserve private/config.php, o banco e os arquivos da instalação. Este ZIP não contém config.php. Não execute install.php em uma instalação pronta.
4. Não há SQL para aplicar: as novas premissas são campos opcionais no JSON dos estudos. Estudos anteriores continuam válidos e não recebem premissas novas automaticamente no banco.
5. Use Ctrl+F5 após enviar os arquivos.

Nenhuma atualização foi aplicada diretamente na hospedagem.

## Navegação
O menu único reúne todas as funções, com busca pelo nome. No celular, abra-o no botão superior. O fluxo principal é: Imóvel e regras → Empreendimento → Viabilidade → Conclusão e relatório. CAD/DXF, plantas, garagens, assistente, alternativas, varandas, lazer, histórico, usuários, integrações municipais e exportações continuam acessíveis.

## Modelo 3D no mapa
- Em Empreendimento → Modelo 3D no mapa, autorize a visualização externa após conferir a prévia das fontes e dos dados enviados.
- O mapa usa buildModel, o mesmo gerador Three.js do estúdio, com fachadas, lajes, varandas e vegetação conceitual. A ancoragem é calculada com a mesma projeção UTM usada pelo terreno; o modelo mantém unidades em metros.
- Arraste os rótulos das torres e ajuste a rotação no painel. A geometria do estudo é atualizada, recalculando áreas, custos e receitas. Cores de fachada, vidro e lajes são compartilhadas com a cena 3D.
- A altitude é uma referência manual do modelo. O terreno permanece plano; não há topografia, recorte do relevo ou implantação automática na superfície.
- Use Modelo detalhado / Volumetria simples para alternar o nível de representação. Se a camada detalhada falhar, o aplicativo informa o problema e retorna à volumetria.
- PNG captura a vista do mapa. A iluminação é fixa e a imagem permanece conceitual. Render IA continua visível, porém sem provedor conectado; não foi habilitado gasto com IA.

## Fluxo mensal
Em Viabilidade → Fluxo de caixa mensal, revise Premissas e clique em Aplicar e recalcular. Sem configuração salva, a página mostra claramente uma simulação inicial.

O mês 0 é o mês inicial informado. Os valores são nominais e a unidade temporal é mensal. Custos e vendas usam as áreas e preços da alternativa ativa.

- Obra: linear ou curva S, com projetos e contingência distribuídos no mesmo perfil; outras despesas fixas distribuídas durante a obra.
- Vendas: distribuição uniforme em valor durante o período informado. Entrada na venda; parcelas no mês seguinte; repasse no maior entre mês da venda e entrega. O horizonte se estende até os últimos recebimentos.
- Terreno: pagamento em parcelas e permuta financeira adicional como percentual dos recebimentos. O valor do terreno em dinheiro NÃO é substituído automaticamente pela permuta.
- Comerciais e tributos: percentuais configurados sobre recebimentos. O regime e a base tributária reais precisam de revisão própria.
- Financiamento: libera uma parcela do custo direto de obra até o limite total de crédito, sem reutilização do limite. Juros sobre saldo de abertura, pagos mensalmente. Principal quitado integralmente no mês definido, no fim ou após a obra. Sem carência contratual, tarifas, correção monetária ou juros capitalizados.
- Lançamentos adicionais: valores líquidos por mês, positivos para entrada e negativos para saída. Podem representar aluguéis e eventos não cobertos pela distribuição padrão.

VPL do projeto exclui financiamento; VPL/TIR do investidor incluem crédito, juros e liquidação. A taxa efetiva anual de desconto é convertida pela equivalência composta mensal. Capital necessário é o maior déficit acumulado após financiamento, com compensação dentro de cada mês. Não é uma projeção diária de tesouraria.

TIR sem troca de sinal é sem solução. Uma troca de sinal permite a busca de uma raiz em domínio positivo do fator de desconto; mais de uma troca é sinalizada como ambígua / múltiplas raízes possíveis. O sistema não escolhe uma raiz arbitrária nem afirma que existam necessariamente várias raízes. O VPL continua disponível.

O preço máximo do terreno e o equilíbrio por m² buscam VPL do projeto igual a zero, sem o efeito do financiamento. Os cenários conservador/base/otimista são sensibilidades temporais de consulta, sem modificar alternativas salvas. O CSV contém todas as colunas.

## Regras, mercado e conclusão
- Regras e fontes urbanísticas: informe município/zona e, para cada parâmetro, documento, artigo, vigência, responsável e data. Registre a revisão manualmente. Mudança do valor torna a fonte desatualizada; mudar município/zona retira a revisão das referências. Histórico limitado às 30 últimas referências por parâmetro.
- Revisado significa conferido pelo responsável, sem aprovação municipal automática. Regras vencidas, incompletas ou com vigência futura continuam pendentes.
- Mercado: comparáveis separados entre venda e aluguel, com área, preço, localização, data e fonte. Somente amostras completas entram nas medianas. Aplicar uma mediana é uma ação explícita; aluguel não substitui preço de venda.
- Custos: importe um CSV próprio com cabeçalho uf;mes;fonte;residencial_m2;garagem_m2;terreo_m2;lazer_m2. Confira a referência selecionada antes de aplicar. Não é leitura direta dos arquivos SINAPI; conversão para R$/m² deve ser preparada e conferida pelo responsável.
- Conclusão e relatório: aplique riscos e conclusão e registre a revisão com responsável/data. Qualquer mudança posterior nas premissas da alternativa retira a conclusão do estado revisado. O PDF inclui geometria, resultado estático, fluxo mensal, premissas, evidências, comparáveis, comparação e conclusão. Texto local ainda não aplicado não entra no relatório.

## Consultas externas
O mapa exige autorização explícita da visualização antes de carregar fontes externas. Essa autorização cobre tiles da área visível e da navegação na mesma visualização/fontes, conforme a prévia. IBGE, geocodificação e consultas WMS exigem confirmação com ação, fonte e dados enviados. Nenhum envio de mensagens ou negociação é executado. Autenticação e salvamento na própria hospedagem continuam sendo operações normais do aplicativo.

## Limites desta versão
Esta é uma evolução do núcleo de estudo; não corresponde à implementação integral de todos os itens de um software imobiliário completo. Permanecem pendentes: topografia/relevo, terraplenagem, união/desmembramento cadastral, torres com pavimentos independentes, modelagem geral de usos mistos/casas/galpões, rampas e trajetórias veiculares, simulação solar geográfica, importação BIM, captação automática de comparáveis, normas municipais automáticas e render fotorealista por provedor.

A camada 3D e a interface foram implementadas e compiladas; o navegador WebGL real e a hospedagem MySQL/Apache não puderam ser verificados neste ambiente. Consulte VALIDACAO.md antes do uso de produção.
