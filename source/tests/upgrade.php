<?php
// Test-only database created by the integration runner; never point at production.
declare(strict_types=1);
require $argv[1].'/private/migrations.php';
$p=new PDO(getenv('VERTICE_UPGRADE_DSN'),'root','',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
$p->exec('CREATE DATABASE vertice_upgrade_test CHARACTER SET utf8mb4');
$p->exec('USE vertice_upgrade_test');
foreach(explode(';',file_get_contents($argv[1].'/private/schema.sql'))as$sql)if(trim($sql))$p->exec($sql);
$fixture=json_decode(file_get_contents(__DIR__.'/build-fixture.json'),true);
$p->prepare('INSERT INTO vx_users VALUES (?,?,?,?,?,?)')->execute(['legacy-user','Usuário legado','legacy@example.test',password_hash('Only-For-Test-2026',PASSWORD_DEFAULT),1,'2026-01-01']);
$p->prepare('INSERT INTO vx_companies VALUES (?,?,?)')->execute(['legacy-company','Empresa preservada','2026-01-01']);
$p->prepare('INSERT INTO vx_members VALUES (?,?,?)')->execute(['legacy-company','legacy@example.test','owner']);
$payload=json_encode($fixture['study'],JSON_UNESCAPED_UNICODE);
$p->prepare('INSERT INTO vx_studies VALUES (?,?,?,?,?,?,?)')->execute([$fixture['study']['id'],'legacy-company','Legado',$payload,7,'2026-01-01','legacy@example.test']);
$p->prepare('INSERT INTO vx_versions VALUES (?,?,?,?,?,?)')->execute([$fixture['study']['id'],'legacy-company',7,$payload,'2026-01-01','legacy@example.test']);
$p->prepare('INSERT INTO vx_opportunities VALUES (?,?,?,?,?,?)')->execute(['legacy-opp','legacy-company','{"name":"Negociação preservada"}',2,'2026-01-01','{}']);
$tables=['vx_users','vx_companies','vx_members','vx_studies','vx_versions','vx_opportunities'];
$snapshot=fn()=>array_map(fn($t)=>$p->query('SELECT * FROM '.$t)->fetchAll(PDO::FETCH_ASSOC),$tables);
$before=serialize($snapshot());
if(count(migrate($p))!==1)throw new RuntimeException('Expected one migration');
if(migrate($p)!==[])throw new RuntimeException('Repeated migration');
if(serialize($snapshot())!==$before)throw new RuntimeException('Legacy records changed');
if($p->query('SELECT COUNT(*) FROM vx_migrations')->fetchColumn()!=1)throw new RuntimeException('Migration journal');
echo "PASS upgrade: base schema 1.4 populated, passwords/companies/studies/history/CRM preserved byte for byte; migration twice; one checksum record.\n";
