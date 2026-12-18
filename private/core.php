<?php
declare(strict_types=1);
ini_set('display_errors','0');
final class ApiError extends RuntimeException {public int $status;function __construct(int $status,string $message){parent::__construct($message);$this->status=$status;}}
function fail(int $status,string $message):never{throw new ApiError($status,$message);}
function config():array{static $c;if($c===null){if(!is_file(__DIR__.'/config.php'))fail(503,'Instalação pendente. Abra install.php.');$c=require __DIR__.'/config.php';}return $c;}
function db():PDO{static $db;if(!$db){$c=config();$db=new PDO('mysql:host='.$c['host'].';port='.$c['port'].';dbname='.$c['database'].';charset=utf8mb4',$c['username'],$c['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);}return $db;}
function query(string $sql,array $params=[]):PDOStatement{$q=db()->prepare($sql);$q->execute($params);return $q;}
function now():string{return gmdate('Y-m-d\TH:i:s\Z');}
function uuid():string{$b=random_bytes(16);$b[6]=chr((ord($b[6])&15)|64);$b[8]=chr((ord($b[8])&63)|128);$s=bin2hex($b);return substr($s,0,8).'-'.substr($s,8,4).'-'.substr($s,12,4).'-'.substr($s,16,4).'-'.substr($s,20);}
function sessionStart():void{if(session_status()===PHP_SESSION_ACTIVE)return;ini_set('session.use_strict_mode','1');session_name('vertice_session');session_set_cookie_params(['lifetime'=>0,'path'=>parse_url(config()['url'],PHP_URL_PATH)?:'/','secure'=>str_starts_with(config()['url'],'https://'),'httponly'=>true,'samesite'=>'Lax']);session_start();if(empty($_SESSION['csrf']))$_SESSION['csrf']=bin2hex(random_bytes(32));}
function user(bool $required=true):?array{sessionStart();$u=empty($_SESSION['uid'])?null:query('SELECT id,name,email,password FROM vx_users WHERE id=? AND verified=1',[$_SESSION['uid']])->fetch();if($u&&!hash_equals($_SESSION['auth_hash']??'',hash('sha256',$u['password'])))$u=null;if($u)unset($u['password']);if(!$u&&$required)fail(401,'Entre com sua conta local.');return $u?:null;}
function csrf():void{sessionStart();$token=$_SERVER['HTTP_X_CSRF_TOKEN']??$_POST['csrf']??'';if(!is_string($token)||!hash_equals($_SESSION['csrf'],$token))fail(403,'Sessão expirada ou token inválido. Atualize a página.');$origin=$_SERVER['HTTP_ORIGIN']??'';if($origin){$url=parse_url(config()['url']);$expected=$url['scheme'].'://'.$url['host'].(isset($url['port'])?':'.$url['port']:'');if(!hash_equals($expected,$origin))fail(403,'Origem não autorizada.');}}
function member(string $company,bool $write=false):array{$u=user();$m=query('SELECT role FROM vx_members WHERE company_id=? AND email=?',[$company,$u['email']])->fetch();if(!$m)fail(403,'Você não tem acesso a esta empresa.');if($write&&$m['role']==='viewer')fail(403,'Seu perfil permite apenas consulta.');return $u+['role'=>$m['role']];}
function owner(string $company):array{$u=member($company,true);if($u['role']!=='owner')fail(403,'Apenas o proprietário gerencia usuários.');return $u;}
function respond(mixed $data,int $status=200):never{http_response_code($status);header('Content-Type: application/json; charset=utf-8');header('Cache-Control: no-store');header('X-Content-Type-Options: nosniff');echo json_encode($data,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);exit;}
function input(int $max=8000000):array{$raw=file_get_contents('php://input',false,null,0,$max+1);if(strlen($raw)>$max)fail(413,'Arquivo excede o limite permitido.');try{$data=json_decode($raw,true,64,JSON_THROW_ON_ERROR);}catch(Throwable){fail(400,'JSON inválido.');}if(!is_array($data))fail(400,'Objeto JSON obrigatório.');return $data;}
function text(mixed $v,int $min,int $max,string $label='Campo'):string{if(!is_string($v)||mb_strlen(trim($v))<$min||mb_strlen($v)>$max)fail(400,$label.' inválido.');return trim($v);}
function email(mixed $v):string{$e=strtolower(text($v,3,200,'E-mail'));if(!filter_var($e,FILTER_VALIDATE_EMAIL))fail(400,'E-mail inválido.');return $e;}
function integer(mixed $v,int $min=0,int $max=2147483647):int{if(filter_var($v,FILTER_VALIDATE_INT)===false||(int)$v<$min||(int)$v>$max)fail(400,'Número inteiro inválido.');return (int)$v;}
function passwordValue(mixed $p):string{if(!is_string($p)||strlen($p)<12||strlen($p)>72)fail(400,'Use uma senha de 12 a 72 bytes.');return $p;}
function rate(string $key,int $limit,int $seconds):void{$bucket=(int)floor(time()/$seconds);$key=hash('sha256',$key.':'.$bucket);query('INSERT INTO vx_limits (id,hits,expires) VALUES (?,1,?) ON DUPLICATE KEY UPDATE hits=hits+1',[$key,time()+$seconds]);$hits=(int)query('SELECT hits FROM vx_limits WHERE id=?',[$key])->fetchColumn();if($hits>$limit)fail(429,'Muitas tentativas. Aguarde e tente novamente.');if(random_int(1,100)===1)query('DELETE FROM vx_limits WHERE expires<?',[time()]);}
function schemaCheck(mixed $value,array $s,string $path='dados'):mixed{
 $t=$s['type'];if($value===null){if(array_key_exists('default',$s))return $s['default'];if(!empty($s['optional'])||$t==='nullable')return null;}
 $bad=fn()=>fail(400,'Valor inválido em '.$path);
 if($t==='nullable')return schemaCheck($value,$s['inner'],$path);
 if($t==='object'){if(!is_array($value))$bad();$out=[];foreach($s['fields'] as $k=>$field){if(!array_key_exists($k,$value)&&!empty($field['optional']))continue;$out[$k]=schemaCheck($value[$k]??null,$field,$path.'.'.$k);}return $out;}
 if($t==='array'||$t==='record'){if(!is_array($value)||($t==='array'&&!array_is_list($value))||count($value)>($s['max']??1000)||count($value)<($s['min']??0))$bad();foreach($value as $k=>$v)$value[$k]=schemaCheck($v,$s['inner'],$path.'.'.$k);return $value;}
 if($t==='union'){foreach($s['options'] as $option){try{return schemaCheck($value,$option,$path);}catch(ApiError){}}$bad();}
 if($t==='enum'){if(!in_array($value,$s['values'],true))$bad();return $value;}
 if($t==='literal'){if($value!==$s['value'])$bad();return $value;}
 if($t==='boolean'){if(!is_bool($value))$bad();return $value;}
 if($t==='number'&&(!is_int($value)&&!is_float($value)||!is_finite((float)$value)))$bad();
 if($t==='string'&&!is_string($value))$bad();
 foreach($s['checks']??[] as $c){$n=$t==='string'?mb_strlen($value):$value;switch($c['kind']){
 case 'min':if($n<$c['value'])$bad();break;case 'max':if($n>$c['value'])$bad();break;
 case 'int':if(floor($value)!=$value)$bad();break;case 'email':if(!filter_var($value,FILTER_VALIDATE_EMAIL))$bad();break;
 case 'url':if(!filter_var($value,FILTER_VALIDATE_URL))$bad();break;
 case 'uuid':if(!preg_match('/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i',$value))$bad();break;
 case 'regex':if(!preg_match('~'.str_replace('~','\\~',$c['pattern']).'~D',$value))$bad();break;
 case 'datetime':if(!preg_match('/^\d{4}-\d\d-\d\dT/',$value)||strtotime($value)===false)$bad();break;
 case 'trim':$value=trim($value);break;
 }}
 return $value;
}
function validated(string $kind,mixed $value):array{$schemas=require __DIR__.'/schemas.php';$v=schemaCheck($value,$schemas[$kind]);if($kind==='study'){if(!$v['id']||!$v['activeId'])fail(400,'Identificadores ausentes.');$ids=array_column($v['scenarios'],'id');if(count(array_unique($ids))!==count($ids)||!in_array($v['activeId'],$ids,true))fail(400,'Cenário ativo ausente ou IDs repetidos.');foreach($v['scenarios'] as $s){if(isset($s['mapModels'])){ $models=$s['mapModels'];$modelIds=array_column($models,'id');if(count($modelIds)!==count(array_unique($modelIds)))fail(400,'IDs de modelos repetidos.');$bytes=0;foreach($models as $model){$bytes+=strlen($model['data']);if($bytes>4000000)fail(400,'Anexos excedem 3 MB por alternativa.');if($model['kind']==='volume')polygonCheck($model['points']);elseif($model['data']===''||base64_decode($model['data'],true)===false)fail(400,'Anexo inválido.');}}if(isset($s['studio'])){require_once __DIR__.'/studio-validation.php';validateStudioState($s['studio']);}polygonCheck($s['terrain']['points']);if(isset($s['cashflow'])){ $f=$s['cashflow'];if($f['downPayment']+$f['handoverPercent']>100)fail(400,'Entrada e repasse não podem superar 100%.');if($f['loanLimit']>0&&$f['loanShare']>0&&$f['loanRepaymentMonth']<$f['constructionStart']+$f['constructionMonths']-1)fail(400,'Liquidação do financiamento antes do fim da obra.');}if(isset($s['regulation'])){$keys=array_column($s['regulation']['rules'],'key');if(count($keys)!==count(array_unique($keys)))fail(400,'Referências urbanísticas duplicadas.');foreach($s['regulation']['rules'] as $r){validateEvidence($r);foreach($r['history'] as $h)validateEvidence($h);}}if(isset($s['market']))foreach($s['market']['comparables'] as $c)validateEvidence($c);if(isset($s['decision'])){validateEvidence($s['decision']);if($s['decision']['status']==='reviewed'&&(!$s['decision']['reviewedBy']||!$s['decision']['reviewedAt']||!trim($s['decision']['conclusion'])))fail(400,'Revisão final incompleta.');}}}if($kind==='opportunity'){if(($v['lat']===null)!==($v['lon']===null))fail(400,'Informe ambas as coordenadas.');if($v['dueDate']&&date('Y-m-d',strtotime($v['dueDate']))!==$v['dueDate'])fail(400,'Data inválida.');if($v['source']&&!preg_match('~^https?://~i',$v['source']))fail(400,'Use URL HTTP ou HTTPS.');}return $v;}
function validateEvidence(array $v):void{
 foreach(['effectiveFrom','effectiveTo','reviewedAt','date'] as $key)if(isset($v[$key])&&$v[$key]!==''&&(!preg_match('/^\d{4}-\d{2}-\d{2}$/D',$v[$key])||date('Y-m-d',strtotime($v[$key]))!==$v[$key]))fail(400,'Data inválida na referência.');
 if(isset($v['url'])&&$v['url']!==''&&(!filter_var($v['url'],FILTER_VALIDATE_URL)||!preg_match('~^https?://~i',$v['url'])))fail(400,'Fonte deve ser URL HTTP ou HTTPS.');
 if(!empty($v['effectiveTo'])&&!empty($v['effectiveFrom'])&&$v['effectiveTo']<$v['effectiveFrom'])fail(400,'Fim da vigência anterior ao início.');
}
function polygonCheck(array $p):void{
 $cross=fn($a,$b,$c)=>($b['x']-$a['x'])*($c['y']-$a['y'])-($b['y']-$a['y'])*($c['x']-$a['x']);
 $on=fn($a,$b,$c)=>abs($cross($a,$b,$c))<1e-7&&$c['x']>=min($a['x'],$b['x'])-1e-7&&$c['x']<=max($a['x'],$b['x'])+1e-7&&$c['y']>=min($a['y'],$b['y'])-1e-7&&$c['y']<=max($a['y'],$b['y'])+1e-7;
 $n=count($p);$area=0;$perimeter=0;
 for($i=0;$i<$n;$i++){$a=$p[$i];$b=$p[($i+1)%$n];$d=hypot($a['x']-$b['x'],$a['y']-$b['y']);if($d<.05)fail(400,'Segmento menor que 5 cm.');$perimeter+=$d;$area+=$a['x']*$b['y']-$b['x']*$a['y'];for($j=$i+1;$j<$n;$j++){if($j===$i+1||($i===0&&$j===$n-1))continue;$c=$p[$j];$d=$p[($j+1)%$n];if(($cross($a,$b,$c)*$cross($a,$b,$d)<-1e-8&&$cross($c,$d,$a)*$cross($c,$d,$b)<-1e-8)||$on($a,$b,$c)||$on($a,$b,$d)||$on($c,$d,$a)||$on($c,$d,$b))fail(400,'O perímetro se cruza. Revise os vértices.');}}
 if(abs($area)/2<1||$perimeter>5000)fail(400,'Área mínima 1 m² e perímetro máximo 5 km.');
}
function financialSnapshot(array $s,int $revision):array{
 $b=$s['building'];$f=$s['finance'];$foot=0;$balcony=0;$interior=0;$units=0;
 foreach($b['towers'] as $t){$foot+=$t['width']*$t['depth'];$balcony+=2*$t['width']*$b['balcony'];$wing=($t['width']-$b['coreWidth'])/2;$depth=($t['depth']-$b['corridor'])/2;if($wing<=.1||$depth<=.1)continue;
 for($i=0;$i<$b['unitsPerFloor'];$i++){$w=$wing/($b['unitsPerFloor']/4);$d=$depth;foreach($b['unitOverrides'] as $o)if($o['id']===$t['id'].'-u'.$i){$w=$o['width'];$d=$o['depth'];break;}$interior+=$w*$d;$units++;}}
 $res=$foot*$b['floors'];$balcony*=$b['floors'];$garage=$b['garageFloors']*$b['garageWidth']*$b['garageDepth'];$leisure=$b['leisureArea'];$area=$res+$balcony+$foot+$garage+$leisure;
 $vgv=($interior*$b['floors']+$balcony)*$f['salePerM2'];$construction=($res+$balcony)*$f['residentialCost']+$garage*$f['garageCost']+$foot*$f['groundCost']+$leisure*$f['leisureCost'];
 $cost=$construction*(1+($f['projects']+$f['contingency'])/100)+$f['land']+$vgv*($f['selling']+$f['tax'])/100+$f['other'];
 return ['vgv'=>$vgv,'result'=>$vgv-$cost,'margin'=>$vgv?($vgv-$cost)/$vgv*100:0,'area'=>$area,'units'=>$units*$b['floors'],'studyRevision'=>$revision,'scenarioName'=>$s['name']];
}
function handleError(Throwable $e):never{if(dbSafeTransaction())db()->rollBack();if(!$e instanceof ApiError)error_log('Vértice: '.$e->getMessage());respond(['error'=>$e instanceof ApiError?$e->getMessage():'Falha interna. Consulte o log PHP.'],$e instanceof ApiError?$e->status:500);}
function dbSafeTransaction():bool{try{return is_file(__DIR__.'/config.php')&&db()->inTransaction();}catch(Throwable){return false;}}
