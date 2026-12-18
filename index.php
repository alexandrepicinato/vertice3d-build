<?php
if(!is_file(__DIR__.'/private/config.php')){header('Location: install.php');exit;}
header('Cache-Control: no-cache');header('Content-Type: text/html; charset=utf-8');
readfile(__DIR__.'/app.html');
