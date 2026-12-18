<?php
require __DIR__.'/private/core.php';require __DIR__.'/private/web.php';
try{$u=user();}catch(Throwable){header('Location: login.php');exit;}
$companies=query("SELECT c.id,c.name FROM vx_companies c JOIN vx_members m ON c.id=m.company_id WHERE m.email=? AND m.role='owner'",[$u['email']])->fetchAll();$error='';$message='';
try{if($_SERVER['REQUEST_METHOD']==='POST'){csrf();$company=text($_POST['company']??null,1,80);owner($company);$e=email($_POST['email']??null);$name=text($_POST['name']??null,2,120);$password=passwordValue($_POST['password']??null);$role=$_POST['role']??'';if(!in_array($role,['viewer','editor'],true))fail(400,'Permissão inválida.');db()->beginTransaction();
 if(query('SELECT id FROM vx_users WHERE email=?',[$e])->fetch())fail(409,'Este e-mail já possui conta. Autorize seu acesso no menu Usuários do estúdio; a senha existente não será alterada.');
 query('INSERT INTO vx_users VALUES (?,?,?,?,1,?)',[uuid(),$name,$e,password_hash($password,PASSWORD_DEFAULT),now()]);
 query("INSERT INTO vx_members VALUES (?,?,?) ON DUPLICATE KEY UPDATE role=IF(role='owner',role,VALUES(role))",[$company,$e,$role]);db()->commit();$message='Usuário criado. Entregue a senha por um canal seguro. Nenhum e-mail foi enviado.';
}}catch(Throwable $e){if(dbSafeTransaction())db()->rollBack();$error=$e instanceof ApiError?$e->getMessage():'Falha ao cadastrar usuário.';}
pageStart('Usuários locais');if($error)echo '<p class="error">'.h($error).'</p>';if($message)echo '<p class="ok">'.h($message).'</p>';
if(!$companies)echo '<p>Somente proprietários podem criar usuários.</p>';
else{echo '<form method="post">';csrfField();echo '<label>Empresa<select name="company">';foreach($companies as $c)echo '<option value="'.h($c['id']).'">'.h($c['name']).'</option>';echo '</select></label>';field('name','Nome');field('email','E-mail','email');field('password','Senha inicial','password');echo '<label>Permissão<select name="role"><option value="editor">Editor</option><option value="viewer">Leitor</option></select></label><button>Criar usuário</button></form>';}
echo '<nav><a href="./">Voltar ao estúdio</a><a href="./password.php">Alterar minha senha</a></nav>';pageEnd();
