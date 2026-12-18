# Desenvolvimento - Vértice Build 1.5.0

Produção já compilada. PHP 8.2+/MySQL 8+/MariaDB 10.6+; Node não roda na hospedagem.

Em source/, com Node 22.13+ e npm:

```sh
npm ci
npm run check
npm test
npm run build
```

O build compila os dois bundles de motor, a SPA React e app.html. O renderer Canvas original de estudio/ é preservado como fallback. O manifesto anterior/pnpm foi arquivado em docs/; não utilize suas versões como dependências do build atual.

Testes adicionais, a partir da raiz do pacote:

```sh
php source/tests/build-backend.php .
php source/tests/domain.php . source/tests/build-fixture.json
```

`source/tests/http-integration.py` inicia PHP e MariaDB em base descartável, testa HTTP em subdiretório e a atualização da estrutura legada. Usa VERTICE_RUNTIME apontando para um runtime preparado com bin/php, root/usr/bin/mariadb-install-db e root/usr/sbin/mariadbd; esses binários pertencem ao ambiente de QA e não são distribuídos nem necessários na hospedagem. Adapte o runner ao runtime de CI. Usa portas locais 33079 e 18761; não execute contra banco de produção. O script upgrade.php também é exclusivo de teste.

O script antigo integration.py e relatórios 1.1-1.4 são históricos. Leia ../docs/TESTES.md para os comandos e evidências efetivamente executados na entrega. Testes JS de UI usam JSDOM/mocks; não comprovam GPU ou serviços externos. Não forneça credenciais reais nas fixtures.
