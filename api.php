<?php
declare(strict_types=1);
require __DIR__.'/private/core.php';
try{
 $route=$_GET['route']??'';if($route==='')$route='map-tiles';
 $method=$_SERVER['REQUEST_METHOD'];
 if(!in_array($method,['GET','POST','HEAD'],true))fail(405,'Método não permitido.');
 if($method==='POST')csrf();
 if(in_array($route,['calculate','studio','planning','documents','audit'],true)){require_once __DIR__.'/private/build-api.php';buildRoute($route,$method);}
 if($route==='auth'){if($method!=='GET')fail(405,'Método não permitido.');$u=user(false);respond(['user'=>$u?['name'=>$u['name'],'email'=>$u['email']]:null,'csrf'=>$_SESSION['csrf']]);}
 if(in_array($route,['map-tiles','municipal','geocode'],true)){require __DIR__.'/private/proxy.php';proxyRoute($route);exit;}
 if($route==='territory'){require __DIR__.'/private/proxy.php';require __DIR__.'/private/territory.php';territoryRoute();}
 if($route==='render'){user();fail(503,'Provedor de renderização IA não configurado.');}
 if($route==='workspaces'){
  $u=user();
  if($method==='GET'){
   $rows=query('SELECT c.id,c.name,m.role FROM vx_companies c JOIN vx_members m ON m.company_id=c.id WHERE m.email=? ORDER BY c.created_at',[$u['email']])->fetchAll();
   if(!$rows){$id=uuid();db()->beginTransaction();query('INSERT INTO vx_companies VALUES (?,?,?)',[$id,'Meu escritório',now()]);query('INSERT INTO vx_members VALUES (?,?,?)',[$id,$u['email'],'owner']);db()->commit();$rows=[['id'=>$id,'name'=>'Meu escritório','role'=>'owner']];}
   respond(['workspaces'=>$rows,'user'=>['name'=>$u['name'],'email'=>$u['email']]]);
  }
  $d=input();$action=$d['action']??'';
  if($action==='create'){$id=uuid();$name=text($d['name']??null,2,100);db()->beginTransaction();query('INSERT INTO vx_companies VALUES (?,?,?)',[$id,$name,now()]);query('INSERT INTO vx_members VALUES (?,?,?)',[$id,$u['email'],'owner']);db()->commit();respond(['id'=>$id,'name'=>$name,'role'=>'owner']);}
  $company=text($d['companyId']??null,1,80);owner($company);
  if($action==='members')respond(query('SELECT email,role FROM vx_members WHERE company_id=?',[$company])->fetchAll());
  $e=email($d['email']??null);if($e===$u['email'])fail(400,'Proprietário protegido.');
  if($action==='remove'){query("DELETE FROM vx_members WHERE company_id=? AND email=? AND role!='owner'",[$company,$e]);respond(['ok'=>true]);}
  if($action!=='invite'||!in_array($d['role']??'', ['editor','viewer'],true))fail(400,'Ação ou permissão inválida.');
  $existing=query('SELECT role FROM vx_members WHERE company_id=? AND email=?',[$company,$e])->fetchColumn();if($existing==='owner')fail(400,'Proprietário protegido.');
  query('INSERT INTO vx_members VALUES (?,?,?) ON DUPLICATE KEY UPDATE role=IF(role=\'owner\',role,VALUES(role))',[$company,$e,$d['role']]);respond(['ok'=>true]);
 }
 if($route==='profile'){$u=user();if($method==='GET'){$row=query('SELECT payload,updated_at FROM vx_profiles WHERE user_id=?',[$u['id']])->fetch();respond(['profile'=>$row?json_decode($row['payload'],true):null,'email'=>$u['email'],'updatedAt'=>$row['updated_at']??null]);}$p=validated('profile',input());$now=now();query('INSERT INTO vx_profiles VALUES (?,?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload),updated_at=VALUES(updated_at)',[$u['id'],json_encode($p),$now]);respond(['profile'=>$p,'updatedAt'=>$now]);}
 if($route==='studies'){
  if($method==='GET'){$company=text($_GET['company']??null,1,80);member($company);$id=$_GET['id']??'';if($id&&isset($_GET['history']))respond(query('SELECT revision,created_at,created_by FROM vx_versions WHERE study_id=? AND company_id=? ORDER BY revision DESC LIMIT 100',[$id,$company])->fetchAll());
   if($id){$row=isset($_GET['revision'])?query('SELECT payload,revision FROM vx_versions WHERE study_id=? AND company_id=? AND revision=?',[$id,$company,integer($_GET['revision'],1)])->fetch():query('SELECT payload,revision FROM vx_studies WHERE id=? AND company_id=?',[$id,$company])->fetch();if(!$row)fail(404,'Estudo não encontrado.');respond(['study'=>json_decode($row['payload'],true),'revision'=>(int)$row['revision']]);}
   respond(query('SELECT id,name,revision,updated_at FROM vx_studies WHERE company_id=? ORDER BY updated_at DESC LIMIT 100',[$company])->fetchAll());
  }
  $d=input();$company=text($d['company']??null,1,80);$u=member($company,true);$study=validated('study',$d['study']??null);$rev=integer($d['revision']??null);$now=now();$payload=json_encode($study,JSON_THROW_ON_ERROR);db()->beginTransaction();
  if($rev===0){try{query('INSERT INTO vx_studies VALUES (?,?,?,?,?,?,?)',[$study['id'],$company,$study['name'],$payload,1,$now,$u['email']]);}catch(PDOException $e){if($e->getCode()==='23000')fail(409,'Estudo já existe. Reabra a versão salva.');throw $e;}}
  else{if(!query('UPDATE vx_studies SET name=?,payload=?,revision=revision+1,updated_at=?,updated_by=? WHERE id=? AND company_id=? AND revision=?',[$study['name'],$payload,$now,$u['email'],$study['id'],$company,$rev])->rowCount())fail(409,'Existe uma versão mais recente. Reabra o estudo.');}
  query('INSERT INTO vx_versions VALUES (?,?,?,?,?,?)',[$study['id'],$company,$rev+1,$payload,$now,$u['email']]);require_once __DIR__.'/private/build-api.php';calculationSnapshots($study,$company,$rev+1);auditBuild($company,'study.save',$study['id'],['revision'=>$rev+1]);db()->commit();respond(['revision'=>$rev+1,'savedAt'=>$now]);
 }
 if($route==='cad-files'){
  $company=text($_GET['company']??null,1,80);member($company,$method==='POST');$studyId=text($_GET['study']??null,1,80);$row=query('SELECT payload FROM vx_studies WHERE id=? AND company_id=?',[$studyId,$company])->fetch();if(!$row)fail(404,'Salve o estudo antes do desenho.');
  if($method==='GET'){if(isset($_GET['id'])){$r=query('SELECT payload FROM vx_cad WHERE id=? AND company_id=? AND study_id=?',[$_GET['id'],$company,$studyId])->fetch();if(!$r)fail(404,'Desenho não encontrado.');header('Content-Type: application/dxf');header('Cache-Control: no-store');header('X-Content-Type-Options: nosniff');echo $r['payload'];exit;}respond(query('SELECT id,name,scenario_id,kind,tower_id,floor,revision,size,updated_at FROM vx_cad WHERE company_id=? AND study_id=? ORDER BY updated_at DESC LIMIT 100',[$company,$studyId])->fetchAll());}
  $scenario=$_GET['scenario']??'';$kind=$_GET['kind']??'';$tower=$_GET['tower']??'';$floor=integer($_GET['floor']??null,0,60);$study=json_decode($row['payload'],true);$s=null;foreach($study['scenarios'] as $item)if($item['id']===$scenario)$s=$item;
  if(!$s||!in_array($kind,['site','floor'],true))fail(400,'Destino CAD inválido.');
  if(($kind==='site'&&($tower!==''||$floor!==0))||($kind==='floor'&&($floor<1||$floor>$s['building']['floors']||!in_array($tower,array_column($s['building']['towers'],'id'),true))))fail(400,'Torre ou pavimento inválido.');
  $bytes=file_get_contents('php://input',false,null,0,1048577);if(strlen($bytes)>1048576)fail(413,'DXF excede 1 MiB.');if(!preg_match('/\bSECTION\b/',$bytes)||!preg_match('/\bEOF\b/',$bytes))fail(400,'Use um arquivo DXF textual.');
  $name=str_replace(["/","\\","\r","\n"],'_',text($_GET['name']??'desenho.dxf',1,180));if(!str_ends_with(strtolower($name),'.dxf'))fail(400,'Use a extensão DXF.');$rev=integer($_GET['revision']??null);$target=[$company,$studyId,$scenario,$kind,$tower,$floor];$now=now();
  if(!$rev){try{query('INSERT INTO vx_cad VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',array_merge([uuid()],$target,[$name,$bytes,strlen($bytes),1,$now]));}catch(PDOException $e){if($e->getCode()==='23000')fail(409,'Desenho já existe. Baixe seu DXF antes de reabrir.');throw $e;}}
  elseif(!query('UPDATE vx_cad SET name=?,payload=?,size=?,revision=revision+1,updated_at=? WHERE company_id=? AND study_id=? AND scenario_id=? AND kind=? AND tower_id=? AND floor=? AND revision=?',array_merge([$name,$bytes,strlen($bytes),$now],$target,[$rev]))->rowCount())fail(409,'Outra versão do desenho já existe.');
  respond(query('SELECT id,name,scenario_id,kind,tower_id,floor,revision,size,updated_at FROM vx_cad WHERE company_id=? AND study_id=? AND scenario_id=? AND kind=? AND tower_id=? AND floor=?',$target)->fetch());
 }
 if($route==='opportunities'){
  if($method==='GET'){$company=text($_GET['company']??null,1,80);member($company);$offset=integer($_GET['offset']??0,0,100000);require_once __DIR__.'/private/opportunity-search.php';[$where,$args]=opportunitySearch($company,$_GET);
   $rows=query('SELECT payload,revision,updated_at,snapshot FROM vx_opportunities WHERE '.$where.' ORDER BY updated_at DESC,id LIMIT 100 OFFSET '.$offset,$args)->fetchAll();respond(['rows'=>array_map(fn($r)=>['opportunity'=>json_decode($r['payload'],true),'revision'=>(int)$r['revision'],'updatedAt'=>$r['updated_at'],'snapshot'=>$r['snapshot']?json_decode($r['snapshot'],true):null],$rows),'total'=>(int)query('SELECT COUNT(*) FROM vx_opportunities WHERE '.$where,$args)->fetchColumn()]);}
  $d=input();$company=text($d['company']??null,1,80);member($company,true);$o=validated('opportunity',$d['opportunity']??null);$rev=integer($d['revision']??null);$snapshot=null;
  if($o['studyId']){$row=query('SELECT payload,revision FROM vx_studies WHERE id=? AND company_id=?',[$o['studyId'],$company])->fetch();if(!$row)fail(400,'Estudo não encontrado nesta empresa.');$study=json_decode($row['payload'],true);foreach($study['scenarios'] as $s)if($s['id']===$study['activeId'])$snapshot=financialSnapshot($s,(int)$row['revision']);}
  $now=now();$payload=json_encode($o);$snap=$snapshot?json_encode($snapshot):null;
  if(!$rev){try{query('INSERT INTO vx_opportunities VALUES (?,?,?,?,?,?)',[$o['id'],$company,$payload,1,$now,$snap]);}catch(PDOException $e){if($e->getCode()==='23000')fail(409,'Oportunidade já existe. Atualize a lista.');throw $e;}}
  elseif(!query('UPDATE vx_opportunities SET payload=?,revision=revision+1,updated_at=?,snapshot=? WHERE id=? AND company_id=? AND revision=?',[$payload,$now,$snap,$o['id'],$company,$rev])->rowCount())fail(409,'A oportunidade mudou em outra sessão.');
  respond(['opportunity'=>$o,'revision'=>$rev+1,'updatedAt'=>$now,'snapshot'=>$snapshot]);
 }
 fail(404,'Endpoint não encontrado.');
}catch(Throwable $e){handleError($e);}
