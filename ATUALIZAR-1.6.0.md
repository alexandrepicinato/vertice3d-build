# Vértice Build 1.6.0 — mapa e modelos adicionais

## Atualizar a instalação 1.5.0

1. Faça uma cópia dos arquivos e do banco atuais.
2. Extraia o pacote na pasta do Vértice, substituindo arquivos. Preserve `private/config.php` e os dados privados de sua instalação. Não substitua sua configuração por um exemplo.
3. Recarregue o navegador com Ctrl+F5. Não há migração SQL nova para este ajuste; os modelos ficam no JSON do estudo existente. O pacote já inclui JavaScript/CSS compilados. Node não é necessário na hospedagem.

## Usar a janela do print

- Abra “Empreendimento no mapa”. A base inicial é PosteGrid, mesmo quando uma alternativa antiga usava OSM. O seletor no cabeçalho oferece OpenStreetMap como segunda opção. Satélite continua disponível e volta à base escolhida.
- Autorize a visualização externa quando solicitado. Arraste com o botão esquerdo ou com um dedo para navegar. Use a roda/pinça para zoom e o botão direito para girar. A navegação move a câmera, mantendo a implantação geográfica. O enquadramento é preservado ao trocar de fonte nesta janela.
- Arraste os rótulos das torres/modelos para reposicioná-los. Use “Enquadrar” para voltar ao terreno.

## Anexar ou desenhar modelos

1. Clique em “Modelos adicionais”.
2. “Anexar GLB / STL”: selecione um GLB 2.0 com recursos incorporados ou um STL. O modelo é centralizado e apoiado na cota zero; sua origem de implantação começa no centro do terreno.
3. “Desenhar volume”: marque pelo menos três pontos no mapa e clique em “Concluir volume”. O perímetro ganha uma extrusão cuja altura pode ser ajustada. O desenho não substitui o terreno. “Desfazer ponto” remove o último vértice.
4. Selecione o modelo para ajustar nome, coordenadas X/Y em metros locais, elevação, rotação, escala e altura de volumes. STL e volumes aceitam cor. Você pode ocultar, duplicar ou excluir os modelos.
5. Deixe o estudo concluir o salvamento. Em demonstração sem conta, use a exportação JSON para preservar o trabalho. Os modelos pertencem à alternativa e acompanham o JSON exportado.

Os modelos adicionais aparecem na janela do mapa em 3D, na vista 3D do Vértice que utiliza o modelo do estudo e nas respectivas capturas PNG. A exportação GLB da vista 3D aguarda o carregamento dos anexos. O motor independente `motor.php`, que usa o contrato próprio do estúdio, permanece com sua geometria anterior.

Limites: 30 modelos por alternativa, 80 vértices por volume, 2 MB por arquivo, cerca de 3 MB de anexos no total por alternativa. O estudo completo continua sujeito ao limite existente da API (8 MB). GLB sem Draco/Meshopt/KTX2; texturas externas e arquivos .gltf com dependências soltas não são aceitos. STL usa eixo Z vertical: para arquivos em milímetros, use escala 0,001. Animações de GLB não são reproduzidas nesta versão.

Os modelos extras são elementos visuais de implantação. Não entram automaticamente nos cálculos financeiros, áreas, índices urbanísticos ou no cadastro de unidades.

Validação: veja `docs/VALIDACAO-1.6.0.md`.
