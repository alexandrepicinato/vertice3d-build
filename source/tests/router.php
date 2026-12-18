<?php
// PHP built-in-server test router; production uses Apache .htaccess instead.
$path=urldecode(parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH));
$root=getenv('VERTICE_TEST_ROOT');
if(str_starts_with($path,'/app/'))$path=substr($path,4);
if(str_starts_with($path,'/private/')||str_contains($path,'..')){http_response_code(403);exit;}
if(preg_match('~^/api/([a-z-]+)$~',$path,$m)){$_GET['route']=$m[1];require $root.'/api.php';return;}
if($path==='/'){$path='/index.php';}
$file=$root.$path;
if(is_file($file)){if(str_ends_with($file,'.php'))require $file;else readfile($file);return;}
http_response_code(404);
