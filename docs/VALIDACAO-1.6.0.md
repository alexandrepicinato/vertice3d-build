# Validação — Vértice Build 1.6.0

## Resultado

- Aprovado: verificação TypeScript, compilação de produção e 45 testes de regressão/unidade (44 na execução completa e o teste adicional de GLB na execução específica).
- Aprovado: criação/edição/exclusão de volume pelo painel, preservação das premissas, serialização dos modelos no estudo, rejeição de polígonos cruzados e anexos excessivos, leitura de STL e GLB sintéticos e geometria de extrusão com posição/elevação corretas.
- Aprovado: teste de interface da janela com PosteGrid inicial, alternativa OSM e retorno da base após satélite.
- Não executado: testes PHP/HTTP e persistência real no banco; este ambiente não possui executável PHP. O descritor de validação PHP foi gerado do schema TypeScript, e os limites adicionais foram incluídos no backend.
- Bloqueado: teste real de arraste, GPU/WebGL e capturas desktop/mobile. O Chromium encerrou antes de abrir a página porque a criação do socket de processo foi negada pelo ambiente. Não há alegação de fidelidade visual medida ou teste de disponibilidade dos serviços de mapa.

## Alterações

A janela fornecida no print passa a expor o seletor de base. O arraste e os gestos são habilitados explicitamente; áreas vazias entre botões e legendas informativas deixam passar o ponteiro. A câmera é guardada ao recriar a base, com invalidação quando muda a origem geográfica.

O painel de modelos permite importar GLB/STL, desenhar polígonos extrudados, editar transformações, duplicar, ocultar e remover. Os modelos são armazenados por alternativa no JSON existente. O renderizador compartilhado do estudo incorpora os modelos ao mapa e à vista 3D; a exportação GLB aguarda o carregamento. O motor independente usa outro contrato e não foi ampliado para esses anexos.

## Verificação após instalar

1. Abra “Empreendimento no mapa” e confirme PosteGrid inicial. Autorize a visualização quando solicitado.
2. Arraste uma área vazia e confira que a câmera navega sem alterar as coordenadas do terreno.
3. Troque para OpenStreetMap e confira o enquadramento.
4. Desenhe um volume, ajuste altura/cor/posição e anexe um GLB ou STL pequeno.
5. Salve o estudo, reabra e confira os modelos, a captura PNG e a vista 3D.

Os testes usam dados sintéticos. Não houve acesso ou alteração na instalação em produção.
