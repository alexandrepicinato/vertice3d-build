# Validação 1.3.0

## Resultado: aprovado nos testes automatizados; visual e hospedagem pendentes
- TypeScript: aprovado, sem erros.
- Produção Vite: aprovado. Aviso de bundle grande permanece; Node não é dependência da hospedagem.
- Vitest: 26 testes aprovados. Incluem reconciliação de áreas/VGV para 4/8/12 unidades, identificação única de torre/andar/unidade, preço zero, estados isolados, ida e volta JSON, preservação de registros órfãos, ambientes contidos/sem sobreposição, proteção contra sobrescrita, exportação CSV e acesso de leitura.
- Regressão: 19 testes existentes de território, estudos, análise e consentimento passaram.
- Geometria 3D: construção de cena e chaves de seleção testadas sem WebGL. Isso não comprova a imagem renderizada.
- PHP: esquema gerado e inspecionado estruturalmente. Não executado: binário PHP ausente. Nenhum banco real foi modificado.
- Navegador: bloqueado ao iniciar Chromium com socket() Operation not permitted. Desktop, tablet, celular e WebGL real não capturados. Métricas SSIM/MAE não calculadas; não se alega fidelidade à imagem de referência.

## Evidência e interpretação
Observado nas imagens e quadros do vídeo: edifício com unidades coloridas, ficha de unidade e planta aberta mobiliada com rótulos. Inferido: cores representam situação comercial. Projetado no Vértice: cinco situações explícitas, dados por unidade e sugestão dimensionada de ambientes. Não foram inferidas integrações, regras comerciais ou lógica interna do aplicativo mostrado.

## Conferir na hospedagem
1. Abrir estudo anterior e conferir as ferramentas existentes.
2. Abrir Espelho 3D e interiores, selecionar pelo modelo e pelo espelho, escolher torre e andar.
3. Marcar uma unidade disponível/reservada/vendida, informar preço e notas, salvar, sair e reabrir. Conferir isolamento entre empresas/perfis e alternativas.
4. Gerar ambientes em uma unidade vazia, abrir interior, alternar móveis/rótulos e planta; editar no desenho guiado. Conferir PNG e CSV.
5. Restaurar versão ou usar desfazer/refazer; exportar/importar JSON. Conferir redução de andares e aviso de registros preservados.
6. Verificar layout em 1440×900, 768×1024 e 390×844; inspecionar console e desempenho WebGL no equipamento real.
