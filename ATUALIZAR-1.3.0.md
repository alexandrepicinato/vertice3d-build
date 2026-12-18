# Vértice 1.3.0 — Espelho 3D e interiores

## Atualização
1. Faça backup dos arquivos e do banco.
2. Envie o conteúdo do ZIP para a pasta atual do Vértice, substituindo os arquivos do aplicativo.
3. Preserve private/config.php e arquivos privados da instalação. Este ZIP não inclui credenciais. Não reinstale o banco e não execute install.php em uma instalação já pronta.
4. Não é necessário SQL: os novos dados comerciais são opcionais no JSON já salvo por alternativa. private/schemas.php também deve ser atualizado para aceitar esses campos.
5. Atualize o navegador com Ctrl+F5.

## Usar a simulação
Abra **Empreendimento → Espelho 3D e interiores**.

- As torres, pavimentos, quantidade de unidades, medidas e varandas vêm da alternativa ativa. Não há prédio fixo da demonstração de referência.
- Selecione uma unidade no 3D ou no espelho. Use torre, pavimento e situação para navegar. A situação filtra o espelho; o edifício mantém todas as cores. Pavimentos inferiores ficam esmaecidos ao escolher um andar; o corte visual remove os superiores.
- Todas as unidades iniciam como **Não informado**. Atribua Disponível, Reservado, Vendido ou Bloqueado conforme seus próprios dados. Nada é marcado como vendido automaticamente.
- O preço estimado é a área interior + a varanda média alocada, multiplicadas pelo preço/m² do estudo. O somatório inicial reconcilia com o VGV da viabilidade. Preço individual em branco acompanha o preço/m²; zero é um preço explícito válido. Clique fora do campo para aplicar.
- Situação, preço e notas pertencem à combinação torre/pavimento/unidade. Alternativas independentes têm registros separados. Salvamento, versões, permissões e desfazer/refazer usam a infraestrutura existente. A demonstração sem login não salva no servidor; exporte o backup JSON para guardar suas alterações.
- Após reduzir andares ou remover torres, registros comerciais órfãos ficam preservados no JSON e excluídos dos totais. A tela avisa sobre eles. Restaurar a mesma geometria/IDs os recupera.

## Interior aberto
Selecione a unidade e abra **Interior aberto**. Os ambientes retangulares já cadastrados no desenho guiado, na mesma torre e pavimento e contidos na unidade, aparecem com nomes e áreas. Ative ou desative mobiliário e rótulos. A planta 2D mostra as mesmas marcações de ambientes.

Sem ambientes, escolha a quantidade de quartos e clique em **Gerar sugestão de ambientes**. O aplicativo usa a largura e profundidade atuais e cria estar/jantar, cozinha, banho/serviço e quartos somente nessa unidade/pavimento. A geração não sobrescreve ambientes existentes e recusa dimensões insuficientes. Usa o limite existente de 300 desenhos por alternativa.

**Editar ambientes e paredes** abre o desenho guiado na torre e no pavimento selecionados. As paredes desenhadas e suas aberturas são reutilizadas no interior 3D quando contidas na unidade; sem paredes desenhadas, divisórias baixas e passagens são representações sugeridas dos retângulos. A planta simplificada mostra áreas, não detalhamento CAD. A vista aberta tem paredes baixas para leitura do interior; não é uma seção executiva. Móveis são volumes procedurais ilustrativos, não objetos BIM ou catálogo de marcenaria.

## Exportação e escopo
- CSV do espelho: todas as unidades da alternativa, inclusive preço, situação e notas, independentemente do filtro.
- PNG: captura da cena 3D aberta. Na aba Planta, abra o 3D para capturar.
- JSON existente: inclui registros comerciais e ambientes; segue o fluxo de importação/exportação do Vértice.
- O VGV comercial com preços individuais aparece somente no espelho. O caixa, a viabilidade e o PDF existentes continuam usando o preço/m² cadastrado na análise. Venda marcada não é recebimento financeiro. Não foi criado CRM de clientes, contrato, cobrança, reserva com validade ou gestão de condomínio.
- A simulação é local e não consulta serviços externos. As autorizações dos mapas e integrações existentes permanecem preservadas.

## Limitações e validação
O layout gerado é uma sugestão conceitual: não verifica requisitos legais, ventilação, insolação, acessibilidade ou instalações. Áreas de ambientes não descontam paredes. Varanda é uma alocação média contábil por unidade, não medição individual de sacada.

Passaram 26 testes automatizados (19 anteriores e 7 novos), verificação de tipos e compilação de produção. O ensaio de navegador foi bloqueado pelo ambiente ao iniciar Chromium (socket não permitido); não há captura validada nem comparação visual com as referências. A renderização WebGL real, PHP/MySQL e salvamento na hospedagem precisam ser conferidos antes de produção. PHP não está disponível neste ambiente. Veja VALIDACAO-1.3.0.md.
