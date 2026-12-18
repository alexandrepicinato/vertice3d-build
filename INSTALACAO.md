# Vértice Build 1.6.0 - implantação e uso

Entrega de 10/11/2026. Evolução do ZIP Vértice 1.4.0 fornecido. O motor independente é acessado por **motor.php**, usando a mesma sessão, empresa, estudo e cenário da aplicação principal. O pacote contém código PHP, frontend compilado, fontes, bibliotecas locais, SQL e migração. Não requer Node.js, Composer, Docker ou acesso root em produção.

Esta versão não conclui o escopo integral do prompt mestre. Leia docs/ESCOPO-E-LIMITACOES.md e docs/TESTES.md. A volumetria e as plantas são estudos conceituais, não projetos executivos nem aprovação legal.

## Instalação nova em public_html

1. Faça backup antes de substituir qualquer instalação. Para atualização da versão 1.4, use a seção seguinte.
2. No cPanel, crie um banco **MySQL 8.0+ ou MariaDB 10.6+** e um usuário exclusivo com privilégios no banco (CREATE, SELECT, INSERT, UPDATE, DELETE, INDEX e REFERENCES). Guarde o nome completo com o prefixo da conta.
3. Selecione PHP **8.2 ou superior** para o domínio. Em CloudLinux, abra **Select PHP Version / Selecionar versão PHP**, escolha a versão e habilite `pdo_mysql`, `curl`, `mbstring` e `fileinfo`. PDO, JSON, sessões e OpenSSL também precisam estar disponíveis. Ativar apenas linhas no editor php.ini não garante o carregamento de extensões do CloudLinux.
4. Extraia o conteúdo do ZIP em uma pasta exclusiva: `public_html/vertice/` ou diretamente na raiz se estiver vazia. Inclua os arquivos `.htaccess` e `.user.ini`. Não misture com outra aplicação ou com um CadCraft independente.
5. Use Apache 2.4 ou LiteSpeed compatível com `.htaccess` e rewrite. Antes de inserir dados reais, confirme que `private/schema.sql`, `private/config.php` e `source/package.json` retornam acesso negado. Em Nginx, bloqueios equivalentes precisam ser configurados pelo administrador; o pacote não administra Nginx.
6. Abra `https://SEU-DOMINIO/vertice/install.php`. Informe a URL completa, banco, host/porta e usuário, nome/e-mail/senha do administrador. A chave inicial deste pacote é: `3x8notVBuafk6MqMmywRIeIZQYPo3ntT`. Ela protege o bootstrap, não substitui sua senha. Para uma instalação pública, pode ser trocada em private/install-key.php antes do envio; use a mesma chave no formulário.
7. O instalador verifica extensões, versão do banco e escrita em private/, cria as tabelas e migrações, a empresa inicial e o administrador. O banco deve estar vazio ou sem usuários Vértice: não permite assumir uma base já utilizada.
8. Ao concluir, a presença de `private/config.php` bloqueia reinstalação. Preserve esse arquivo. Pode retirar install.php e private/install-key.php do servidor após instalar; guarde uma cópia segura fora do diretório público. Não apague config.php para tentar reinstalar.
9. Entre por login.php, renomeie sua empresa e crie colaboradores em Usuários. Perfis atuais: proprietário, editor e consulta.
10. Crie um estudo, salve e reabra. Abra o motor pelo botão **Abrir motor independente** no Estúdio ou na Central técnica. Também pode acessar motor.php diretamente.

Permissões típicas: diretórios 755 e arquivos 644; config.php 600 se o PHP executar como o usuário da conta. Ajuste conforme a hospedagem, sem usar 777. Memória recomendada: 256 MiB. Uploads gerais: 8 MiB/arquivo e 100 MiB/empresa. Verifique também `max_allowed_packet` do MySQL para BLOBs de até 8 MiB; em hospedagem compartilhada, peça ao provedor se necessário. HTTPS é recomendado para sessão segura e APIs modernas do navegador. Portas/credenciais do ambiente de teste não são configurações de produção.

## Atualizar 1.4 para 1.5 sem apagar os dados

1. Planeje uma janela sem edições simultâneas. Faça backup completo pelo painel: arquivos, banco e especialmente private/config.php. Exporte também JSON dos estudos importantes. JSON de estudo não substitui o backup do banco: documentos, empresas, usuários, oportunidades, auditoria e alguns DXFs têm armazenamento próprio.
2. Copie os arquivos novos sobre a pasta da instalação 1.4, mantendo **private/config.php original**. O ZIP novo não contém configuração de produção. Não execute o instalador na base existente e não recrie tabelas antigas.
3. Entre com o administrador inicial e abra update.php. Se necessário, abra login.php diretamente durante a atualização. Execute **Aplicar migrações compatíveis**.
4. O atualizador aplica private/migrations/001_build.sql, registra seu SHA-256 e adiciona cinco tabelas. Não reescreve usuários, empresas, estudos, históricos, oportunidades ou CAD existentes. Em instalações antigas sem installation_admin, o usuário mais antigo (created_at e id) é usado como administrador da instalação. Se essa conta estiver indisponível, o responsável pelo servidor deve definir o ID correto em config.php; isso concede permissão de atualização e deve ser controlado.
5. Atualize o navegador e reabra um estudo. Confirme terreno, cenários, CAD e dados comerciais. Abra o motor, faça uma edição de teste e reabra. O teste automatizado da migração em base legada está descrito no relatório.
6. Reexecutar update.php sem modificar a migração já aplicada não duplica tabelas ou dados. Nunca altere uma migração já registrada: crie uma migração com novo número.
7. Em falha de DDL, a página informa erro. MySQL pode confirmar DDL implicitamente; não há promessa de rollback atômico da migração. Corrija a causa e reexecute a migração aditiva. Em falha operacional, restaure o backup completo em uma pasta/base de recuperação. Não remova tabelas de produção às cegas.

**Não existe migração automática de Gestrix/Engixx neste pacote.** O ZIP analisado é Vértice 1.4. A integração com outra suíte exige os respectivos arquivos e esquema; não substitua tenants G2/Civil de outra aplicação.

## Fluxo de uso recomendado

1. Terreno e perímetro: informe ou desenhe vértices, confira unidade, referência e área; importe GeoJSON ou coordenadas compatíveis. Diferencie levantamento certificado de medida cartográfica. Sem altitude fornecida, não há levantamento topográfico.
2. Regras e fontes: informe município, zona, parâmetros, norma, artigo, vigência e responsável pela conferência. Números iniciais são premissas de demonstração. As regras não constituem uma base jurídica nacional verificada.
3. Implantação 2D: insira torres, mova/rotacione, ajuste dimensões e pavimentos. Confira recuos, ocupação e alertas. Modelo 3D e Modelo 3D no mapa usam esses parâmetros.
4. Estúdio ou motor.php: configure empreendimento/torres, unidades, ambientes e mobiliário conceitual. Selecione um apartamento no espelho para abrir a ficha e explorar a planta. Cores representam o status comercial cadastrado; não comprovam contratos ou pagamentos.
5. Custos e alternativas: informe aquisição, custo por área e demais premissas. No fluxo mensal, configure prazo, vendas, recebimentos, despesas, taxa de desconto e financiamento. Compare cenários antes de decidir.
6. Central técnica: **Conferir cenário no PHP** valida as entradas e calcula áreas, custos, fluxo, VPL e TIR no servidor. Exporte a memória JSON com versão e hash. Ao salvar um estudo, cada cenário recebe snapshot de cálculo associado à revisão.
7. Planejamento: adicione tarefas EAP, duração em dias corridos, precedências, custos, equipe e avanço. Salve para obter Gantt/caminho crítico e distribuição mensal. Duração zero representa marco. A transferência ao fluxo é explícita e representa **despesas adicionais**: não transfira custos já incluídos no custo/m².
8. Documentos: anexe PDF, JPG, PNG, TXT ou CSV ao estudo. Os downloads exigem acesso à empresa. Consulte Auditoria para alterações registradas nesta versão.
9. Duplique o cenário para comparar alternativas. Salve, encerre e reabra a sessão para conferir persistência. Use Conclusão e relatório PDF para gerar o estudo. O PDF usa o motor frontend, comparado numericamente ao PHP nos testes; o hash detalhado está na memória JSON da Central técnica.

## Como funciona o motor separado

- Interface própria em motor.php; renderização empacotada em motor/renderer.js. O estúdio integrado continua disponível.
- Renderizador Three.js com câmera orbital, seleção, cores por status e interiores paramétricos. Se WebGL2 não estiver disponível, utiliza o renderizador Canvas ortográfico original. **A validação visual realizada nesta entrega usou o fallback; o caminho WebGL ainda exige validação em dispositivo com GPU/WebGL2.**
- Salvamento usa API PHP e banco, com CSRF, autorização por empresa e revisão otimista. A confirmação de sucesso só é enviada à tela após resposta do servidor. Conflitos retornam erro e não sobrescrevem a revisão remota; exporte a cópia JSON da alteração recusada antes de reabrir.
- Desfazer/refazer mantém até 30 alterações na sessão do motor; cada desfazer/refazer confirmado grava uma nova revisão. Ctrl+Z/Ctrl+Y funcionam fora de campos de texto. O histórico persistido do estudo continua disponível na aplicação principal.
- **Salvar motor** preserva os dados do estúdio no cenário. **Aplicar volumetria ao estudo** transfere apenas torres/dimensões/pavimentos compatíveis e recalcula indicadores; não converte automaticamente interiores, preços individuais, contas ou propostas em premissas de viabilidade.
- Para manter o modelo original sem distorções, aplicar exige torres retangulares, mesmas quantidades de pavimentos e pé-direito, 4/8/12 unidades por pavimento, dimensões 8 a 80 m, pé-direito 2,5 a 5 m e até 16 torres. Geometrias L/U/livres e pavimentos diferentes permanecem editáveis no motor, mas a transferência incompatível é recusada. Posições/rotações existentes são conservadas quando o ID corresponde; novos blocos precisam de revisão de implantação.
- VGV de viabilidade usa área vendável × preço médio do cenário. Preços individuais do espelho comercial têm outro propósito; diferenças são explicitadas, não reconciliadas automaticamente.
- Reabra o estudo principal após aplicar alterações no motor. Se ambas as telas editarem simultaneamente, o controle de revisão impede sobrescrita silenciosa.
- Os dados de condomínio preservados são registros administrativos do estúdio. “App do morador” é uma vista interna, não um portal externo autenticado; “pago” é marcação manual, sem transação bancária.

## E-mail, mapas e serviços externos

O e-mail existente usa PHP mail(), se autorizado pela hospedagem. Sem remetente configurado, criação local de usuários continua disponível; recuperação por e-mail e cadastro público podem ficar indisponíveis. Não foi acrescentado servidor SMTP. Nenhum contato comercial foi enviado. Mapas online dependem das respectivas fontes; cadastros, cálculos e edição local não dependem de IA. Base neutra serve como alternativa quando uma fonte cartográfica falha. Não há conector LLM multiprovedor operacional nesta versão; o assistente local não substitui cálculos.

## Backup, cron e diagnóstico

Agende backups pelo cPanel/serviço da hospedagem, guarde cópia externa e ensaie restauração. **Cron não é obrigatório**; esta entrega não implementa jobs persistentes ou coleta automática de oportunidades. Não crie um cron apontando para endpoints web sem autenticação.

- Erro 500: leia o log PHP; verifique PHP/extensões e suporte às diretivas do .htaccess. Não elimine os bloqueios da pasta private para resolver erro.
- 404 em api/auth: envie .htaccess e habilite rewrite/AllowOverride.
- 403 ao salvar: sessão expirada ou CSRF inválido; entre novamente. Confira URL/subpasta em config.php.
- 409: outra janela modificou o estudo. Exporte alterações locais, reabra e reaplique conscientemente.
- “Tabela vx_calculations/vx_plans não existe”: execute update.php como administrador inicial.
- mbstring/fileinfo ausentes no CloudLinux: habilite em Select PHP Version para a versão efetiva do domínio. Se necessário, peça ao suporte da hospedagem; edição isolada de php.ini pode não carregar módulos indisponíveis.
- Mapa indisponível: verifique saída HTTPS e fonte, mantenha a edição local. Sem dados de altitude, não serão inventadas cotas.
- Motor sem WebGL: fallback preserva navegação conceitual; teste outro navegador/dispositivo para aceleração. O modelo não é uma renderização fotorealista equivalente quadro a quadro ao vídeo.

## Arquivos de referência

- docs/MAPEAMENTO.md: inventário e matriz anterior às alterações.
- docs/ESCOPO-E-LIMITACOES.md: estado final e pendências do prompt.
- docs/ARQUITETURA-API-FORMULAS.md: módulos, contrato, dados e fórmulas.
- docs/TESTES.md: testes efetivamente executados e seus limites.
- private/schema.sql: estrutura base conservada; private/migrations/001_build.sql: extensão aditiva.
- docs/SQL-INICIAL-1.5.sql: base e extensão juntas para inspeção/instalação controlada; preferir instalador web, que cria usuário e configuração. Não contém dados/senhas reais.
- source/: código para desenvolvimento e testes; produção já compilada.
