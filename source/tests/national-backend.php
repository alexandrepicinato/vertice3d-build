<?php
require $argv[1].'/private/core.php';
require $argv[1].'/private/opportunity-search.php';
function check($ok,$message){if(!$ok)throw new Exception($message);}
try{
[$sql,$params]=opportunitySearch('empresa',['q'=>"obra' OR 1=1 --",'stage'=>'Proposta','uf'=>'SP']);
check(count($params)===7,'Número de parâmetros de filtro incorreto.');check(!str_contains($sql,"OR 1=1 --"),'Busca inserida na SQL.');check($params[6]==='% / SP','Filtro de UF inválido.');check($params[5]==='Proposta','Filtro de etapa inválido.');
[$plain,$params]=opportunitySearch('empresa',[]);check($plain==='company_id=?'&&$params===['empresa'],'Regressão na busca sem filtros.');
foreach([['uf'=>'ZZ'],['stage'=>'inexistente']] as $bad){try{opportunitySearch('empresa',$bad);throw new Exception('Aceitou filtro inválido.');}catch(ApiError $e){check($e->status===400,'Status de filtro inválido.');}}
$data=json_decode(file_get_contents($argv[2]),true);$study=$data['study'];
$context=['base'=>'osm','satelliteUrl'=>'','satelliteAttribution'=>'','municipality'=>'São Paulo / SP','portal'=>'','url'=>'','kind'=>'wms','layer'=>'','attribution'=>'','opacity'=>0.65,'enabled'=>false];
foreach(['osm','postegrid','neutral','satellite'] as $base){$context['base']=$base;$study['scenarios'][0]['mapContext']=$context;$validated=validated('study',$study);check($validated['scenarios'][0]['mapContext']['base']===$base,'Mapa não preservado no esquema PHP.');}
echo "PASS bound nationwide search, UF/stage validation, legacy and national map persistence schema\n";

}catch(Throwable $e){echo "FAIL: ".$e->getMessage()."\n";exit(1);}
