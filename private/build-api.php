<?php
declare(strict_types=1);
require_once __DIR__.'/calculations.php';
function auditBuild(string $company,string $action,string $id,array $details=[]):void{$u=user();query('INSERT INTO vx_audit (company_id,actor,action,entity_id,details,created_at) VALUES (?,?,?,?,?,?)',[$company,$u['email'],$action,$id,json_encode($details,JSON_THROW_ON_ERROR),now()]);}
function calculationSnapshots(array $study,string $company,int $revision):void{foreach($study['scenarios'] as $s){$r=BuildCalculator::report($s);query('INSERT INTO vx_calculations VALUES (?,?,?,?,?,?,?,?)',[$study['id'],$company,$s['id'],$revision,BuildCalculator::VERSION,$r['inputHash'],json_encode($r,JSON_THROW_ON_ERROR),now()]);}}
function studioProjection(array &$s,array &$p):void{
 $ts=$p['design']['towers'];$first=$ts[0];if(count($ts)>16)fail(400,'Máximo 16 torres na implantação.');$per=$first['levels'][0];if(!in_array($per,[4,8,12],true))fail(400,'Implantação aceita 4, 8 ou 12 unidades por pavimento.');
 foreach($ts as $t){if(($t['shape']??'retangular')!=='retangular'||$t['width']<8||$t['width']>80||$t['depth']<8||$t['depth']>80||$t['pitch']<2.5||$t['pitch']>5||count($t['levels'])!==count($first['levels'])||$t['pitch']!=$first['pitch']||array_filter($t['levels'],fn($n)=>$n!==$per))fail(400,'Geometria permanece no motor: implantação exige torres retangulares com pavimentos compatíveis.');}
 $points=$s['terrain']['points'];$minX=min(array_column($points,'x'));$centerY=(min(array_column($points,'y'))+max(array_column($points,'y')))/2;$reserved=array_filter(array_column($ts,'verticeId'));$used=[];$out=[];
 foreach($ts as $i=>$t){$old=null;foreach($s['building']['towers'] as $v)if($v['id']===($t['verticeId']??'studio-'.$t['key'])){$old=$v;break;}$id=$old['id']??'studio-'.$t['key'];$suffix=0;while(in_array($id,$used,true)||(!$old&&in_array($id,$reserved,true)))$id='studio-'.$t['key'].'-'.(++$suffix);$used[]=$id;$out[]=['id'=>$id,'name'=>$t['name'],'x'=>$old['x']??$minX+$t['width']/2+$i*($t['width']+3),'y'=>$old['y']??$centerY,'rotation'=>$old['rotation']??0,'width'=>$t['width'],'depth'=>$t['depth']];$p['design']['towers'][$i]['verticeId']=$id;}
 $s['building']['towers']=$out;$s['building']['floors']=count($first['levels']);$s['building']['floorHeight']=$first['pitch'];$s['building']['unitsPerFloor']=$per;
}
function buildRoute(string $route,string $method):never{
 $d=$method==='POST'&&$route!=='documents'?input():[];$company=text($d['company']??$_GET['company']??null,1,80);$u=member($company,$method==='POST'&&$route!=='calculate');$studyId=text($d['studyId']??$_GET['study']??null,1,80);
 if($route==='studio'&&$method==='POST')db()->beginTransaction();
 $row=query('SELECT payload,revision FROM vx_studies WHERE id=? AND company_id=?'.($route==='studio'&&$method==='POST'?' FOR UPDATE':''),[$studyId,$company])->fetch();if(!$row)fail(404,'Estudo não encontrado nesta empresa.');$study=json_decode($row['payload'],true);$scenarioId=$d['scenarioId']??$_GET['scenario']??$study['activeId'];$s=null;$idx=null;foreach($study['scenarios'] as $i=>$v)if($v['id']===$scenarioId){$s=$v;$idx=$i;}if(!$s)fail(404,'Cenário não encontrado.');
 if($route==='calculate'){
  if($method==='POST'){$candidate=$d['scenario']??null;$check=$study;$check['scenarios']=[$candidate];$check['activeId']=$candidate['id']??'';$check=validated('study',$check);$s=$check['scenarios'][0];}
  respond(['revision'=>(int)$row['revision'],'report'=>BuildCalculator::report($s)]);
 }
 if($route==='studio'){
  if($method==='GET')respond(['study'=>$study,'revision'=>(int)$row['revision'],'readOnly'=>$u['role']==='viewer']);
  if(integer($d['revision']??null)!==(int)$row['revision'])fail(409,'O estudo mudou em outra janela. Exporte seu motor e reabra a versão salva antes de continuar.');
  require_once __DIR__.'/studio-validation.php';$raw=text($d['raw']??null,2,3000000);validateStudioState($raw);$p=json_decode($raw,true);$action=$d['action']??'save';if(!in_array($action,['save','apply'],true))fail(400,'Ação inválida.');if($action==='apply')studioProjection($s,$p);$s['studio']=json_encode($p,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);if(isset($s['decision']))$s['decision']['status']='draft';$study['scenarios'][$idx]=$s;$study=validated('study',$study);$payload=json_encode($study,JSON_THROW_ON_ERROR);$rev=(int)$row['revision']+1;$now=now();query('UPDATE vx_studies SET payload=?,revision=?,updated_at=?,updated_by=? WHERE id=? AND company_id=?',[$payload,$rev,$now,$u['email'],$studyId,$company]);query('INSERT INTO vx_versions VALUES (?,?,?,?,?,?)',[$studyId,$company,$rev,$payload,$now,$u['email']]);calculationSnapshots($study,$company,$rev);auditBuild($company,'studio.'.$action,$studyId,['scenario'=>$scenarioId,'revision'=>$rev]);db()->commit();respond(['study'=>$study,'revision'=>$rev]);
 }
 if($route==='audit'){respond(query('SELECT actor,action,entity_id,details,created_at FROM vx_audit WHERE company_id=? AND entity_id=? ORDER BY id DESC LIMIT 100',[$company,$studyId])->fetchAll());}
 if($route==='planning'){require_once __DIR__.'/planning.php';planningRoute($method,$d,$company,$studyId,$scenarioId);}
 if($route==='documents'){
  if($method==='GET'){
   if(isset($_GET['id'])){$doc=query('SELECT name,mime,payload FROM vx_documents WHERE id=? AND company_id=? AND study_id=?',[$_GET['id'],$company,$studyId])->fetch();if(!$doc)fail(404,'Documento não encontrado.');header('Content-Type: application/octet-stream');header('Content-Disposition: attachment; filename="documento"; filename*=UTF-8\'\''.rawurlencode($doc['name']));header('X-Content-Type-Options: nosniff');header('Cache-Control: no-store');echo $doc['payload'];exit;}
   respond(query('SELECT id,name,mime,size,sha256,created_at,created_by FROM vx_documents WHERE company_id=? AND study_id=? ORDER BY created_at DESC',[$company,$studyId])->fetchAll());
  }
  if(isset($_GET['remove'])){query('DELETE FROM vx_documents WHERE id=? AND company_id=? AND study_id=?',[$_GET['remove'],$company,$studyId]);auditBuild($company,'document.remove',$studyId);respond(['ok'=>true]);}
  $file=$_FILES['file']??null;if(!$file||is_array($file['error'])||$file['error']!==UPLOAD_ERR_OK||!is_uploaded_file($file['tmp_name']))fail(400,'Upload inválido.');if($file['size']>8*1024*1024||$file['size']<1)fail(413,'Limite 8 MiB por documento.');
  $name=text(basename(str_replace('\\','/',$file['name'])),1,180);$ext=strtolower(pathinfo($name,PATHINFO_EXTENSION));$mime=(new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);$allowed=['pdf'=>['application/pdf'],'png'=>['image/png'],'jpg'=>['image/jpeg'],'jpeg'=>['image/jpeg'],'txt'=>['text/plain'],'csv'=>['text/plain','text/csv','application/csv']];if(!isset($allowed[$ext])||!in_array($mime,$allowed[$ext],true))fail(400,'Use PDF, PNG, JPG, TXT ou CSV compatível com o conteúdo.');
  db()->beginTransaction();query('SELECT id FROM vx_companies WHERE id=? FOR UPDATE',[$company]);$usage=(int)query('SELECT COALESCE(SUM(size),0) FROM vx_documents WHERE company_id=?',[$company])->fetchColumn();if($usage+$file['size']>100*1024*1024)fail(413,'Limite de documentos da empresa: 100 MiB.');$bytes=file_get_contents($file['tmp_name']);$id=uuid();query('INSERT INTO vx_documents VALUES (?,?,?,?,?,?,?,?,?,?)',[$id,$company,$studyId,$name,$mime,strlen($bytes),hash('sha256',$bytes),$bytes,now(),$u['email']]);auditBuild($company,'document.upload',$studyId,['document'=>$id,'name'=>$name]);db()->commit();respond(['id'=>$id]);
 }
 fail(404,'Endpoint não encontrado.');
}
