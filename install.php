<?php
declare(strict_types=1);
require __DIR__.'/private/core.php';require __DIR__.'/private/migrations.php';require __DIR__.'/private/web.php';
if(is_file(__DIR__.'/private/config.php')){http_response_code(403);pageStart('Instalação bloqueada');echo '<p>O sistema já está instalado. Nenhum dado foi alterado.</p><a href="./">Abrir Vértice</a>';pageEnd();exit;}
session_name('vertice_setup');session_start();$_SESSION['csrf']??=bin2hex(random_bytes(32));$error='';$success=false;
if($_SERVER['REQUEST_METHOD']==='POST'){try{
 if(!hash_equals($_SESSION['csrf'],$_POST['csrf']??''))fail(403,'Atualize a página.');
 $key=require __DIR__.'/private/install-key.php';if(!hash_equals($key,$_POST['install_key']??''))fail(403,'Chave de instalação inválida. Consulte INSTALACAO.md do pacote.');
 foreach(['pdo_mysql','curl','mbstring','fileinfo'] as $ext)if(!extension_loaded($ext))fail(400,'Ative a extensão PHP '.$ext);
 if(PHP_VERSION_ID<80200)fail(400,'Exige PHP 8.2 ou superior.');if(!is_writable(__DIR__.'/private'))fail(400,'Diretório private sem permissão de escrita.');
 $host=text($_POST['host']??null,1,200);$database=text($_POST['database']??null,1,64);if(!preg_match('/^[a-zA-Z0-9_.-]+$/',$host)||!preg_match('/^[a-zA-Z0-9_-]+$/',$database))fail(400,'Host ou banco inválido.');
 $url=rtrim(text($_POST['url']??null,8,200),'/').'/';if(!filter_var($url,FILTER_VALIDATE_URL)||!in_array(parse_url($url,PHP_URL_SCHEME),['http','https'],true)||parse_url($url,PHP_URL_QUERY)||parse_url($url,PHP_URL_FRAGMENT))fail(400,'Informe a URL pública completa, com a subpasta se houver.');
 $c=['host'=>$host,'port'=>integer($_POST['port']??3306,1,65535),'database'=>$database,'username'=>text($_POST['username']??null,1,200),'password'=>$_POST['dbpassword']??'','url'=>$url,'mail_from'=>empty($_POST['mail_from'])?'':email($_POST['mail_from'])];
 $name=text($_POST['name']??null,2,120);$e=email($_POST['email']??null);$password=passwordValue($_POST['password']??null);
 $lock=fopen(__DIR__.'/private/setup.lock','c');if(!$lock||!flock($lock,LOCK_EX))fail(500,'Não foi possível bloquear a instalação.');if(is_file(__DIR__.'/private/config.php'))fail(403,'Sistema já instalado.');
 $pdo=new PDO('mysql:host='.$host.';port='.$c['port'].';dbname='.$database.';charset=utf8mb4',$c['username'],$c['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
 databaseVersionCheck($pdo);
 // Existing tables are not reset or taken over.
 $existing=$pdo->query("SHOW TABLES LIKE 'vx_users'")->fetchColumn();if($existing&&$pdo->query('SELECT COUNT(*) FROM vx_users')->fetchColumn()>0)fail(409,'Este banco já contém usuários Vértice. Restaure o config.php original; não reinstale.');
 foreach(explode(';',file_get_contents(__DIR__.'/private/schema.sql')) as $sql)if(trim($sql))$pdo->exec($sql);
 migrate($pdo);$uid=uuid();$cid=uuid();$c['installation_admin']=$uid;$pdo->beginTransaction();
 $q=$pdo->prepare('INSERT INTO vx_users VALUES (?,?,?,?,1,?)');$q->execute([$uid,$name,$e,password_hash($password,PASSWORD_DEFAULT),now()]);
 $q=$pdo->prepare('INSERT INTO vx_companies VALUES (?,?,?)');$q->execute([$cid,'Meu escritório',now()]);$q=$pdo->prepare('INSERT INTO vx_members VALUES (?,?,?)');$q->execute([$cid,$e,'owner']);
 $target=__DIR__.'/private/config.php';$out=fopen($target,'x');if(!$out)fail(500,'Sem permissão para criar a configuração.');$code="<?php\nreturn ".var_export($c,true).";\n";
 if(fwrite($out,$code)!==strlen($code)){fclose($out);unlink($target);fail(500,'Falha ao escrever configuração.');}fclose($out);chmod($target,0600);
 try{$pdo->commit();}catch(Throwable $ex){unlink($target);throw $ex;}
 flock($lock,LOCK_UN);fclose($lock);$success=true;
}catch(Throwable $ex){if(isset($pdo)&&$pdo->inTransaction())$pdo->rollBack();$error=$ex instanceof ApiError?$ex->getMessage():'Não foi possível instalar. Confira os dados do banco e o log PHP.';if(!$ex instanceof ApiError)error_log('Instalação Vértice: '.$ex->getMessage());}}
pageStart('Instalar Vértice');
if($success){echo '<p class="ok">Instalação concluída e bloqueada contra reinstalação.</p><a href="./login.php">Entrar com e-mail e senha</a>';pageEnd();exit;}
if($error)echo '<p class="error">'.h($error).'</p>';
echo '<p>PHP 8.2+ · MySQL 8.0+ / MariaDB 10.6+ · Apache com rewrite · HTTPS recomendado.</p><p>Extensões: ';
foreach(['pdo_mysql','curl','mbstring','fileinfo'] as $ext)echo h($ext).': '.(extension_loaded($ext)?'OK':'AUSENTE').' · ';
echo '</p><form method="post">';csrfField();field('install_key','Chave de instalação (INSTALACAO.md)','password');
field('url','URL pública (ex.: https://dominio.com/vertice/)','url');field('host','Host MySQL','text','localhost');field('port','Porta MySQL','number','3306');field('database','Nome do banco');field('username','Usuário do banco');echo '<label>Senha do banco<input name="dbpassword" type="password" autocomplete="new-password"></label>';
field('name','Nome do administrador');field('email','E-mail do administrador','email');field('password','Senha do administrador (12 a 72 bytes)','password');field('mail_from','Remetente do PHP mail() — opcional','email','',false);
echo '<small>Sem remetente, o proprietário cria os usuários em usuários locais. Cadastro público e recuperação por e-mail ficam desativados. O envio depende do serviço de e-mail da hospedagem.</small><button>Instalar sem apagar dados existentes</button></form>';pageEnd();
