<?php
declare(strict_types=1);
require __DIR__.'/private/core.php';require __DIR__.'/private/web.php';
try{config();sessionStart();}catch(Throwable){header('Location: install.php');exit;}
$action=$_GET['action']??'login';$error='';$message='';
try{
 if($_SERVER['REQUEST_METHOD']==='POST'){
  csrf();rate('auth-ip:'.($_SERVER['REMOTE_ADDR']??''),20,900);
  if($action==='login'){$e=email($_POST['email']??null);rate('login:'.$e,10,900);$u=query('SELECT * FROM vx_users WHERE email=?',[$e])->fetch();$valid=password_verify((string)($_POST['password']??''),$u['password']??'$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.');if(!$u||!$valid||!(int)$u['verified'])fail(401,'E-mail ou senha inválidos, ou cadastro não confirmado.');session_regenerate_id(true);$_SESSION['uid']=$u['id'];$_SESSION['auth_hash']=hash('sha256',$u['password']);$_SESSION['csrf']=bin2hex(random_bytes(32));header('Location: ./');exit;}
  if($action==='register'){
   if(empty(config()['mail_from']))fail(503,'Cadastro público desativado. Peça ao proprietário para criar seu usuário.');
   $name=text($_POST['name']??null,2,120);$e=email($_POST['email']??null);$password=passwordValue($_POST['password']??null);
   $u=query('SELECT id,email,verified FROM vx_users WHERE email=?',[$e])->fetch();
   if(!$u){$u=['id'=>uuid(),'email'=>$e,'verified'=>0];query('INSERT INTO vx_users VALUES (?,?,?,?,0,?)',[$u['id'],$name,$e,password_hash($password,PASSWORD_DEFAULT),now()]);}
   if(!(int)$u['verified'])mailToken($u,'verify');$message='Se o cadastro estiver apto, você receberá um link de confirmação. Confira seu e-mail.';
  }
  if($action==='forgot'){
   if(empty(config()['mail_from']))fail(503,'Recuperação por e-mail não configurada. Contate o proprietário.');
   $e=email($_POST['email']??null);$u=query('SELECT id,email FROM vx_users WHERE email=? AND verified=1',[$e])->fetch();if($u)mailToken($u,'reset');$message='Se a conta existir, um link será enviado para o e-mail informado.';
  }
  if(in_array($action,['verify','reset'],true)){
   $token=text($_POST['token']??null,64,64);$hash=hash('sha256',$token);db()->beginTransaction();$r=query('SELECT * FROM vx_tokens WHERE token_hash=? AND purpose=? AND expires>? FOR UPDATE',[$hash,$action,time()])->fetch();if(!$r)fail(400,'Link inválido ou expirado.');
   if($action==='verify')query('UPDATE vx_users SET verified=1 WHERE id=?',[$r['user_id']]);else query('UPDATE vx_users SET password=? WHERE id=?',[password_hash(passwordValue($_POST['password']??null),PASSWORD_DEFAULT),$r['user_id']]);
   query('DELETE FROM vx_tokens WHERE user_id=?',[$r['user_id']]);db()->commit();$message='Operação concluída. Entre com sua senha.';
  }
 }
}catch(Throwable $e){if(dbSafeTransaction())db()->rollBack();$error=$e instanceof ApiError?$e->getMessage():'Falha ao processar. Consulte o administrador.';if(!$e instanceof ApiError)error_log($e->getMessage());}
$titles=['login'=>'Entrar','register'=>'Criar conta','forgot'=>'Recuperar acesso','reset'=>'Nova senha','verify'=>'Confirmar e-mail'];pageStart($titles[$action]??'Entrar');
if($error)echo '<p class="error">'.h($error).'</p>';if($message)echo '<p class="ok">'.h($message).'</p>';
echo '<form method="post">';csrfField();
if(in_array($action,['verify','reset'],true)){echo '<input type="hidden" name="token" value="'.h($_GET['token']??'').'">';if($action==='reset')field('password','Nova senha','password');}
else{if($action==='register')field('name','Nome completo');field('email','E-mail','email');if($action!=='forgot')field('password','Senha','password');}
echo '<button>Continuar</button></form><nav><a href="./login.php">Entrar</a><a href="?action=register">Criar conta</a><a href="?action=forgot">Recuperar senha</a><a href="./">Abrir estúdio</a></nav>';pageEnd();
