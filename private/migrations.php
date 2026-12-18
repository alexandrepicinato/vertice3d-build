<?php
declare(strict_types=1);
function databaseVersionCheck(PDO $pdo):void{$v=(string)$pdo->query('SELECT VERSION()')->fetchColumn();$isMaria=stripos($v,'MariaDB')!==false;if(!preg_match('/(\d+\.\d+\.\d+)/',$v,$m)||version_compare($m[1],$isMaria?'10.6.0':'8.0.0','<'))throw new RuntimeException('Exige MySQL 8.0+ ou MariaDB 10.6+.');}
function migrate(PDO $pdo):array{
 databaseVersionCheck($pdo);$q=$pdo->query("SELECT GET_LOCK('vertice_build_migrations',10)");if((int)$q->fetchColumn()!==1)throw new RuntimeException('Outra atualização está em andamento.');$applied=[];
 try{$pdo->exec('CREATE TABLE IF NOT EXISTS vx_migrations (version VARCHAR(80) CHARACTER SET ascii PRIMARY KEY,checksum CHAR(64) CHARACTER SET ascii NOT NULL,applied_at VARCHAR(30) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
 foreach(glob(__DIR__.'/migrations/*.sql') as $file){$version=basename($file);$sha=hash_file('sha256',$file);$q=$pdo->prepare('SELECT checksum FROM vx_migrations WHERE version=?');$q->execute([$version]);$old=$q->fetchColumn();if($old){if(!hash_equals($old,$sha))throw new RuntimeException('Migração já aplicada foi alterada: '.$version);continue;}
 // MySQL DDL commits implicitly. Migrations are additive and reentrant, never wrapped in a fictitious rollback.
 foreach(explode(';',file_get_contents($file)) as $sql)if(trim($sql))$pdo->exec($sql);
 $q=$pdo->prepare('INSERT INTO vx_migrations VALUES (?,?,?)');$q->execute([$version,$sha,gmdate('c')]);$applied[]=$version;}
 }finally{$pdo->query("SELECT RELEASE_LOCK('vertice_build_migrations')");}return $applied;
}
