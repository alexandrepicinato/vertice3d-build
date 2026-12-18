<?php
function remote(string $url,int $limit,array $requestHeaders=[],bool $head=false):array{
 $body='';$headers=[];$ch=curl_init($url);curl_setopt_array($ch,[CURLOPT_FOLLOWLOCATION=>false,CURLOPT_CONNECTTIMEOUT=>8,CURLOPT_TIMEOUT=>35,CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2,CURLOPT_HTTPHEADER=>$requestHeaders,CURLOPT_USERAGENT=>'VerticePublicHtml/1.1 (+'.config()['url'].')',CURLOPT_NOBODY=>$head,CURLOPT_HEADERFUNCTION=>function($ch,$line)use(&$headers){if(str_contains($line,':')){[$k,$v]=explode(':',$line,2);$headers[strtolower(trim($k))]=trim($v);}return strlen($line);},CURLOPT_WRITEFUNCTION=>function($ch,$part)use(&$body,$limit){if(strlen($body)+strlen($part)>$limit)return 0;$body.=$part;return strlen($part);}]);
 $ok=curl_exec($ch);$status=curl_getinfo($ch,CURLINFO_RESPONSE_CODE);curl_close($ch);if($ok===false)fail(502,'Fonte externa indisponível, lenta ou resposta acima do limite.');return [$status,$headers,$body];
}
function proxyRoute(string $route):never{
 if(!in_array($_SERVER['REQUEST_METHOD'],['GET','HEAD'],true))fail(405,'Método não permitido.');
 rate('maps:'.($_SERVER['REMOTE_ADDR']??''),1500,60);
 if($route==='geocode'){
  user();rate('nominatim-global',1,2);$q=text($_GET['q']??null,4,200,'Endereço');session_write_close();
  [$status,,$bytes]=remote('https://nominatim.openstreetmap.org/search?'.http_build_query(['format'=>'jsonv2','limit'=>4,'q'=>$q,'countrycodes'=>'br','accept-language'=>'pt-BR']),500000);
  if($status!==200)fail(502,'Busca indisponível. Informe coordenadas.');respond(json_decode($bytes,true,64,JSON_THROW_ON_ERROR));
 }
 if($route==='map-tiles'){
  foreach(array_keys($_GET) as $k)if(!in_array($k,['route','offset','length'],true))fail(400,'Parâmetro não autorizado.');
  $offset=$_GET['offset']??null;$length=$_GET['length']??null;
  if($offset===null&&$length===null&&preg_match('/^bytes=(\d+)-(\d+)$/',$_SERVER['HTTP_RANGE']??'',$m)){$offset=$m[1];$length=(int)$m[2]-(int)$m[1]+1;}
  $offset=integer($offset,0,PHP_INT_MAX-16777216);$length=integer($length,1,16777216);
  [$status,$headers,$bytes]=remote('https://mapa.alexandrepicinato.com.br/pmtiles.php?offset='.$offset.'&length='.$length,$length,['Accept-Encoding: identity'],$_SERVER['REQUEST_METHOD']==='HEAD');
  if($status!==206||!preg_match('~^bytes (\d+)-(\d+)/(\d+|\*)$~',$headers['content-range']??'',$m)||(int)$m[1]!==$offset||(int)$m[2]<$offset||(int)$m[2]>=$offset+$length)fail(502,'Intervalo PMTiles inválido retornado pela fonte.');
  $size=(int)$m[2]-$offset+1;if($_SERVER['REQUEST_METHOD']!=='HEAD'&&strlen($bytes)!==$size)fail(502,'Resposta PMTiles incompleta.');
  http_response_code(206);header('Content-Type: application/vnd.pmtiles');header('Content-Range: '.$headers['content-range']);header('Content-Length: '.$size);header('Accept-Ranges: bytes');header('Cache-Control: private, max-age=3600, no-transform');header('X-Content-Type-Options: nosniff');echo $bytes;exit;
 }
 foreach(array_keys($_GET) as $k)if(!in_array($k,['route','city','action','layer','z','x','y','lon','lat'],true))fail(400,'Parâmetro municipal não autorizado.');
 if(($_GET['city']??'')!=='xaxim')fail(400,'Serviço municipal não disponível.');
 $layers=['lots'=>['ctmgeo_22s:Lotes_labels',true],'blocks'=>['ctmgeo_22s:vw_quadras',true],'zoning'=>['ctmgeo_22s:vw_zoneamentos',true],'urban'=>['ctmgeo_22s:perimetro_urbano_xaxim_leicomplementar86_2011',false],'municipal'=>['ctmgeo_22s:perimetro_municipal_xaxim',false],'contours'=>['ctmgeo_22s:curva_de_nivel_xaxim_2022',false],'ortho'=>['ctmgeo_22s:ortofoto_xaxim_dezembro_2021',false]];
 $action=$_GET['action']??'';$params=['SERVICE'=>'WMS','VERSION'=>'1.1.1','SRS'=>'EPSG:3857'];
 if($action==='tile'){
  $layer=$layers[$_GET['layer']??'']??null;if(!$layer)fail(400,'Camada não permitida.');$z=integer($_GET['z']??null,0,21);$x=integer($_GET['x']??null,0,2**$z-1);$y=integer($_GET['y']??null,0,2**$z-1);$width=40075016.68557849/2**$z;$minx=-20037508.342789244+$x*$width;$maxy=20037508.342789244-$y*$width;
  $params+=['REQUEST'=>'GetMap','LAYERS'=>$layer[0],'STYLES'=>'','FORMAT'=>'image/png','TRANSPARENT'=>'TRUE','WIDTH'=>256,'HEIGHT'=>256,'BBOX'=>implode(',',[$minx,$maxy-$width,$minx+$width,$maxy])];if($layer[1])$params['CQL_FILTER']='idempresa=77';
 }elseif($action==='identify'){
  $lon=filter_var($_GET['lon']??'',FILTER_VALIDATE_FLOAT);$lat=filter_var($_GET['lat']??'',FILTER_VALIDATE_FLOAT);if($lon===false||$lat===false||$lon< -52.9||$lon> -52.1||$lat< -27.3||$lat> -26.5)fail(400,'Consulte um ponto da região de Xaxim.');
  $x=$lon*20037508.342789244/180;$y=log(tan((90+$lat)*M_PI/360))*20037508.342789244/M_PI;
  $params+=['REQUEST'=>'GetFeatureInfo','LAYERS'=>$layers['lots'][0],'QUERY_LAYERS'=>$layers['lots'][0],'CQL_FILTER'=>'idempresa=77','WIDTH'=>101,'HEIGHT'=>101,'X'=>50,'Y'=>50,'INFO_FORMAT'=>'application/json','FEATURE_COUNT'=>3,'BBOX'=>implode(',',[$x-20,$y-20,$x+20,$y+20])];
 }else fail(400,'Ação inválida.');
 [$status,,$bytes]=remote('https://geoserver.ctmgeo.com.br/geoserver/wms?'.http_build_query($params),$action==='tile'?3000000:500000);
 if($status!==200)fail(502,'O serviço municipal respondeu HTTP '.$status.'.');
 if($action==='tile'){if(substr($bytes,0,8)!=="\x89PNG\r\n\x1a\n")fail(502,'A fonte devolveu um erro WMS em vez de imagem.');header('Content-Type: image/png');header('Cache-Control: public,max-age=900');header('X-Content-Type-Options: nosniff');echo $bytes;exit;}
 $raw=json_decode($bytes,true,64,JSON_THROW_ON_ERROR);$name=$raw['crs']['properties']['name']??'';preg_match('~EPSG(?::|::|/0/)+(\d+)$~i',$name,$m);$epsg=$m[1]??'';if(!in_array($epsg,['4326','3857','900913','31982'],true)&&!empty($raw['features']))fail(502,'A fonte retornou projeção desconhecida.');
 // Return only cadastral geometry and allowlisted non-personal fields. The same
 // proj4 normalizer used by Sites performs reprojection in the compiled client.
 $features=[];foreach(array_slice($raw['features']??[],0,3) as $f){if((int)($f['properties']['idempresa']??0)!==77||($f['geometry']['type']??'')!=='Polygon')continue;$properties=array_intersect_key($f['properties'],array_flip(['idempresa','idlote','cdlote','cdquadra','cdsetor','cddistrito','cdzona','cdbairro']));$features[]=['type'=>'Feature','id'=>substr((string)($f['id']??''),0,100),'properties'=>$properties,'geometry'=>$f['geometry']];}
 respond(['municipalRaw'=>['type'=>'FeatureCollection','crs'=>$raw['crs']??null,'features'=>$features]]);
}
