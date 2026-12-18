# Atualização atual: Vértice 1.4.0

Inclui o Estúdio de empreendimentos baseado no Prisma Estúdio 2.0. Consulte `ATUALIZAR-1.4.0.md` antes de atualizar.

# Vértice public_html — 1.2.0 Estudo Integrado
Frontend React/TypeScript compilado + PHP 8.1+ + MySQL 5.7+/MariaDB 10.3+. Não exige Node ou Composer no servidor. CadCraft integrado, mapas PosteGrid/CTMGEO, desenho, modelo 3D, estudos/cenários, PDF/CSV/JSON/GeoJSON/PNG/GLB, viabilidade e oportunidades preservados. A navegação usa um menu único por etapas. A tela inicial é Explorar Brasil. Chapecó, Xaxim e os acervos locais continuam disponíveis em Integrações locais.

Para atualizar uma instalação existente, leia ATUALIZAR-1.2.0.md. Para uma instalação nova, consulte INSTALACAO.md para configuração e a chave inicial. Consulte VALIDACAO.md para testes executados e pendências. A hospedagem real não foi acessada nem configurada nesta entrega.

## Diferenças da versão Sites
- Banco: MySQL/MariaDB, tabelas com prefixo vx_, incluindo versões e DXFs binários.
- Login: e-mail/senha local (password_hash/password_verify), sessões HttpOnly/SameSite, CSRF e limitação de tentativas.
- Cadastro público: exige confirmação de e-mail pelo PHP mail(); desativado sem remetente configurado.
- Proprietários podem criar usuários em users.php, sem depender de envio de e-mail. Conta já existente não tem a senha substituída pelo proprietário.
- Recuperação: link de uso único com validade de 1 hora, token armazenado como hash; depende do PHP mail(). Mudança de senha invalida outras sessões. A aceitação de mail() não garante entrega à caixa postal.
- Proxies em PHP com destinos e camadas fixos, limites de bytes e timeout. Nenhuma credencial municipal é embutida.
- Lotes de Xaxim: backend remove dados pessoais e envia geometria/campos cadastrais permitidos; o mesmo proj4 da versão Sites faz a reprojeção para importar em metros.
- Dados existentes no serviço Sites não são transferidos automaticamente. Exporte JSON dos estudos e importe nesta versão; baixe e reimporte os DXFs separadamente. Usuários/empresas/oportunidades não são migrados por esse backup de estudo.

## Uso
Entre, selecione a empresa, crie ou importe um estudo e responda ao assistente inicial. Configure terreno, torres e pavimentos; confira os alertas. CadCraft abre o desenho por torre/pavimento: Ctrl+S envia o DXF ao banco; “Aplicar paredes ao 3D” importa apenas as entidades suportadas. Exporte o PDF pela viabilidade/exportação. Prospecção permite cadastrar oportunidades e vinculá-las aos estudos.

No mapa de Xaxim, “Ver empreendimento” enquadra o modelo e “Centro de Xaxim” retorna à cidade. Clicar no cadastro permite consultar/importar o lote; a disponibilidade depende da prefeitura. O modo 3D é conceitual, sobre imagem aérea plana.

## Dependências externas e limites
Mapas: fonte PMTiles do PosteGrid, fontes/sprites Protomaps, Nominatim, serviços públicos municipais e camada de satélite configurada. Exigem internet e podem indisponibilizar ou alterar condições. Tráfego dos proxies consome banda/recursos da hospedagem. Nenhuma API paga de IA está ativada.
Chapecó usa os arquivos territoriais públicos incluídos. O cadastro GeoMais continua dependendo do portal externo; não há automação de CAPTCHA ou aprovação legal.
Sem render IA integrado, coleta automática de leads, VPL/TIR/fluxo de caixa, projeto executivo ou BIM completo. Esses limites permanecem visíveis no aplicativo.

## Backup e atualizações
Faça backup do banco completo e de private/config.php (contém credenciais). JSON do estudo não inclui DXFs. Nunca publique a configuração nem a inclua em ZIPs compartilhados. Não substitua private/config.php em atualizações. Não apague o banco para reinstalar. Teste atualizações em uma cópia.

## Código
source/ contém a interface TypeScript, configuração Vite e dependências de desenvolvimento. A pasta é bloqueada pelo Apache e não é necessária para executar a aplicação. O backend PHP está em api.php, private/core.php, private/proxy.php e páginas de acesso/instalação.


## Novidades da 1.2.0
Modelo detalhado Three.js no mapa MapLibre, com a geometria do estúdio; fluxo de caixa mensal e indicadores; referências urbanísticas com histórico de revisão; comparáveis de mercado e importação de custos CSV; conclusão revisada e relatório integrado. Consulte ATUALIZAR-1.2.0.md e VALIDACAO.md para métodos e limites.


## Versão 1.3.0
Espelho 3D e interiores: consulte ATUALIZAR-1.3.0.md e VALIDACAO-1.3.0.md.
