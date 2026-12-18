# Vértice Build 1.6.0

Novo nesta versão: PosteGrid por padrão na janela “Empreendimento no mapa”, OpenStreetMap alternativo e modelos adicionais GLB/STL ou volumes desenhados. Veja ATUALIZAR-1.6.0.md.

Evolução da base Vértice 1.4.0 com **motor independente em motor.php**, preservando o estúdio e os módulos anteriores. Inclui cálculo PHP rastreável, migração aditiva, planejamento EAP/Gantt/CPM, documentos privados e auditoria.

Instalação: leia INSTALACAO.md. Atualização: mantenha private/config.php e execute update.php como administrador inicial. PHP 8.2+, MySQL 8+/MariaDB 10.6+, Apache/LiteSpeed e HTTPS recomendado. Frontend e bibliotecas locais já compilados; Node só no desenvolvimento.

Esta é uma evolução funcional, **não a conclusão integral do prompt mestre**. Consulte docs/ESCOPO-E-LIMITACOES.md e docs/TESTES.md. WebGL2 precisa de validação em GPU; fallback Canvas foi inspecionado. Não é cópia fotorealista exata do vídeo.

Os documentos ATUALIZAR/VALIDACAO de versões anteriores foram mantidos como histórico; requisitos e resultados atuais estão neste manual e em docs/TESTES.md. Scripts de teste usam dados sintéticos e jamais devem apontar para produção.
