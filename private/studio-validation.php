<?php
declare(strict_types=1);
require_once __DIR__.'/studio-topology.php';
function validateStudioState(string $raw):void {
 if(strlen($raw)>3000000)fail(400,'Estúdio excede 3 MB.');
 try{$data=json_decode($raw,true,32,JSON_THROW_ON_ERROR);}catch(Throwable){fail(400,'JSON do estúdio inválido.');}
 if(!is_array($data))fail(400,'Estúdio inválido.');
 foreach(['units','parcels','tickets','bills','visitors','reservations','leads','proposals'] as $k)if(!isset($data[$k])||!is_array($data[$k])||!array_is_list($data[$k])||count($data[$k])>5000)fail(400,'Lista do estúdio inválida.');
 if(!validDesign($data)||count($data['design']['towers'])<1)fail(400,'Topologia ou ambientes do estúdio inválidos.');
 $ids=array_column($data['units'],'id');
 foreach($data['units'] as $u){
 if(!in_array($u['status']??'', ['Não informado','Disponível','Reservado','Vendido','Bloqueado'],true)||!bounded($u['price']??null,0,1e12)||!is_string($u['name']??null)||!is_string($u['phone']??null)||!is_array($u['history']??null)||count($u['history'])>5000)fail(400,'Ficha do estúdio inválida.');
 foreach($u['history'] as $h)if(!is_array($h)||!is_string($h['date']??null)||!is_string($h['msg']??null))fail(400,'Histórico inválido.');
 }
 foreach(['parcels','tickets','bills','visitors','reservations','leads','proposals'] as $k){$seen=[];foreach($data[$k] as $r){if(!is_array($r)||!textLimit($r['id']??null,100)||isset($seen[$r['id']])||!in_array($r['unit']??null,$ids,true))fail(400,'Vínculo de unidade inválido.');$seen[$r['id']]=true;}}
}
