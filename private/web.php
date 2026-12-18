<?php
function h(mixed $s):string{return htmlspecialchars((string)$s,ENT_QUOTES,'UTF-8');}
function pageStart(string $title):void{header('Content-Type: text/html; charset=utf-8');header('Cache-Control: no-store');header('X-Content-Type-Options: nosniff');echo '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'.h($title).' · Vértice</title><link rel="stylesheet" href="./auth.css"><main><div class="brand">Vértice<span>.</span></div><h1>'.h($title).'</h1>';}
function pageEnd():void{echo '</main></html>';}
function csrfField():void{echo '<input type="hidden" name="csrf" value="'.h($_SESSION['csrf']).'">';}
function field(string $name,string $label,string $type='text',string $value='',bool $required=true):void{echo '<label>'.h($label).'<input name="'.h($name).'" type="'.h($type).'" value="'.h($value).'" '.($required?'required':'').' '.($type==='password'?'minlength="12" maxlength="72" autocomplete="new-password"':'maxlength="200"').'></label>';}
function mailToken(array $u,string $purpose):void{
 $c=config();if(empty($c['mail_from']))fail(503,'Envio de e-mail não configurado. Solicite acesso ao proprietário da empresa.');
 $token=bin2hex(random_bytes(32));query('DELETE FROM vx_tokens WHERE user_id=? AND purpose=?',[$u['id'],$purpose]);query('INSERT INTO vx_tokens VALUES (?,?,?,?)',[hash('sha256',$token),$u['id'],$purpose,time()+3600]);
 $url=rtrim($c['url'],'/').'/login.php?action='.($purpose==='verify'?'verify':'reset').'&token='.$token;
 $sent=mail($u['email'],'Vertice - acesso', "Abra este link em até 1 hora:\n".$url."\nSe não solicitou, ignore.",'From: '.$c['mail_from']."\r\nContent-Type: text/plain; charset=UTF-8");
 if(!$sent){query('DELETE FROM vx_tokens WHERE token_hash=?',[hash('sha256',$token)]);fail(503,'O servidor recusou o envio do e-mail. Consulte o administrador.');}
}
