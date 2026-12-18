<?php
require __DIR__.'/private/core.php';require __DIR__.'/private/web.php';sessionStart();
try{if($_SERVER['REQUEST_METHOD']==='POST'){csrf();$_SESSION=[];session_destroy();header('Location: ./login.php');exit;}}catch(Throwable $e){http_response_code(403);exit('Solicitação inválida.');}
pageStart('Sair da conta');echo '<form method="post">';csrfField();echo '<button>Confirmar saída</button></form><a href="./">Voltar</a>';pageEnd();
