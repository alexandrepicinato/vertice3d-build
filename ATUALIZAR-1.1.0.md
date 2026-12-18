# Vértice 1.1.0 — Brasil

## Atualização de instalação existente
1. Faça backup da pasta atual e do banco MySQL/MariaDB.
2. Extraia o conteúdo deste ZIP na mesma pasta do Vértice, substituindo os arquivos do aplicativo. Inclua app.html, assets/, api.php, private/ e data/; não envie apenas source/.
3. Preserve private/config.php, o banco e todos os arquivos próprios da instalação. Este pacote não contém config.php e não exige alteração de tabelas.
4. Não execute install.php para atualizar uma instalação pronta. A chave e o manual de instalação existentes são para instalações novas.
5. Atualize o navegador com Ctrl+F5. A entrada será Explorar Brasil.

Nenhuma alteração foi aplicada diretamente à sua hospedagem.

## Como usar
- Em Explorar Brasil, escolha uma região ou UF se desejar e digite o município. A busca aceita nomes sem acentos, siglas de UF e código IBGE.
- Selecione a cidade e clique em Abrir mapa. A posição inicial orienta a navegação; ela não identifica o imóvel.
- Abra Camadas e estudo → Posicionar estudo por clique, confirme o ponto e desenhe o terreno real ou importe GeoJSON. Confira as premissas locais antes de avaliar a implantação.
- O botão Carregar limite municipal consulta o IBGE, exige login e mantém cache de até 30 dias quando a hospedagem permite gravação. Se a fonte falhar, continue com a cartografia e o cadastro. O limite municipal não é um lote cadastral.
- Cadastre uma oportunidade pela cidade escolhida. Informe nome, contato e próxima ação; valores, coordenadas do imóvel e histórico ficam nos detalhes opcionais.
- Ao criar um estudo a partir da oportunidade sem coordenadas, escolha o município no catálogo. O estudo abrirá na cidade como referência; a localização do imóvel ainda precisa ser definida.
- Em Prospecção de obras, filtre por UF, etapa ou texto. A busca ocorre no servidor antes da paginação. Indicadores e CSV se referem às oportunidades carregadas (até 100 por página).
- Registros antigos sem UF continuam disponíveis em Todo o Brasil. Para incluí-los no filtro de UF, complete o campo Município / UF, preferencialmente pelo catálogo.
- Chapecó, Xaxim, AMOSC e demais atalhos regionais continuam em Integrações locais.

## Cobertura e fontes
Catálogo de 5.571 localidades territoriais nas 27 UFs, incluindo Brasília e Fernando de Noronha; códigos e nomes conferidos na lista oficial do IBGE em 04/11/2026. Dados de orientação das cidades e licenças: data/BRASIL-FONTES.md e data/LICENCA-MUNICIPIOS.txt.

A seleção de municípios funciona com os dados empacotados. Mapas exigem internet, WebGL2 e acesso do navegador ao OpenStreetMap. As chamadas PHP de limites exigem cURL/HTTPS para servicodados.ibge.gov.br. A base PosteGrid existente e a configuração de satélite continuam em Mapas e satélite. O OpenStreetMap é uma base pública sujeita à disponibilidade e à política do provedor, com atribuição visível e sem download em massa.

A cobertura nacional se refere à localização, cartografia, estudos e gestão de oportunidades. Não foi adicionada captação automática de obras nem integração cadastral/zoneamento automática para todas as prefeituras. Regras urbanísticas, precisão cadastral e dados legais precisam ser conferidos para cada imóvel.
