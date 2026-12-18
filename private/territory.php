<?php
// Fixed-host IBGE transport. Only identifiers from the bundled catalogue are accepted.
function territoryRoute():never{
 if($_SERVER['REQUEST_METHOD']!=='GET')fail(405,'Método não permitido.');
 user();
 foreach(array_keys($_GET) as $key)if(!in_array($key,['route','ibge'],true))fail(400,'Parâmetro territorial inválido.');
 $id=$_GET['ibge']??'';
 if(!is_string($id)||!preg_match('/^\d{7}$/D',$id))fail(400,'Informe um código IBGE válido.');
 $catalog=json_decode(file_get_contents(__DIR__.'/brasil-codigos.json'),true,32,JSON_THROW_ON_ERROR);
 if(!isset($catalog[$id]))fail(400,'Município não encontrado no catálogo nacional.');
 rate('territory:'.($_SESSION['uid']??''),20,60);
 session_write_close();
 $dir=__DIR__.'/cache-territory';$cache=$dir.'/'.$id.'.json';
 if(is_file($cache)&&filemtime($cache)>time()-30*86400){$bytes=file_get_contents($cache);if($bytes!==false)respond(json_decode($bytes,true,128,JSON_THROW_ON_ERROR));}
 $url='https://servicodados.ibge.gov.br/api/v3/malhas/municipios/'.$id.'?formato=application%2Fvnd.geo%2Bjson&qualidade=minima';
 [$status,,$body]=remote($url,5000000,['Accept: application/vnd.geo+json, application/json']);
 if($status!==200)fail(502,'O IBGE está indisponível no momento. Tente carregar o limite mais tarde.');
 try{$geo=json_decode($body,true,128,JSON_THROW_ON_ERROR);}catch(Throwable){fail(502,'O IBGE retornou um limite inválido.');}
 if(($geo['type']??'')!=='FeatureCollection'||empty($geo['features'])||!is_array($geo['features']))fail(502,'Limite territorial não disponível nesta fonte.');
 $minX=180.;$minY=90.;$maxX=-180.;$maxY=-90.;$points=0;
 $walk=function($coords)use(&$walk,&$minX,&$minY,&$maxX,&$maxY,&$points){
  if(!is_array($coords)||!$coords)fail(502,'Coordenadas inválidas na malha territorial.');
  if(isset($coords[0])&&is_numeric($coords[0])){
   if(count($coords)<2||!is_numeric($coords[1]))fail(502,'Coordenadas territoriais incompletas.');
   $x=(float)$coords[0];$y=(float)$coords[1];
   if(!is_finite($x)||!is_finite($y)||$x< -75||$x> -28||$y< -35||$y>7||++$points>200000)fail(502,'Malha territorial fora dos limites esperados.');
   $minX=min($minX,$x);$maxX=max($maxX,$x);$minY=min($minY,$y);$maxY=max($maxY,$y);return;
  }
  foreach($coords as $ring)$walk($ring);
 };
 $features=[];foreach($geo['features'] as $feature){$g=$feature['geometry']??[];if(!in_array($g['type']??'',['Polygon','MultiPolygon'],true))fail(502,'Geometria territorial incompatível.');$walk($g['coordinates']??[]);$features[]=['type'=>'Feature','properties'=>['ibge'=>$id],'geometry'=>$g];}
 if($points<4||$minX>=$maxX||$minY>=$maxY)fail(502,'Extensão territorial inválida.');
 $result=['ibge'=>$id,'geojson'=>['type'=>'FeatureCollection','features'=>$features],'extent'=>[[$minX,$minY],[$maxX,$maxY]],'source'=>$url,'retrievedAt'=>now()];
 // Cache is optional; inability to write never prevents map use.
 if(is_dir($dir)||@mkdir($dir,0750,true)){$tmp=@tempnam($dir,'vx-');if($tmp!==false){if(@file_put_contents($tmp,json_encode($result,JSON_THROW_ON_ERROR))!==false)@rename($tmp,$cache);if(is_file($tmp))@unlink($tmp);}}
 respond($result);
}
