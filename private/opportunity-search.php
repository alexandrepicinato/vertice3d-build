<?php
function opportunitySearch(string $company,array $params):array{
 $where='company_id=?';$args=[$company];$q=text($params['q']??'',0,200,'Busca');$stage=text($params['stage']??'Todas',0,30,'Etapa');$uf=text($params['uf']??'',0,2,'UF');
   if($q!==''){$where.=' AND ('.implode(' OR ',array_map(fn($field)=>"JSON_UNQUOTE(JSON_EXTRACT(payload, '$.".$field."')) LIKE ?",['title','city','contact','address'])).')';foreach(range(1,4) as $_)$args[]='%'.$q.'%';}
   if($stage!==''&&$stage!=='Todas'){if(!in_array($stage,['Identificada','Contato','Qualificação','Viabilidade','Proposta','Ganha','Perdida'],true))fail(400,'Etapa inválida.');$where.=" AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.stage'))=?";$args[]=$stage;}
   if($uf!==''){if(!in_array($uf,array_values(json_decode(file_get_contents(__DIR__.'/brasil-codigos.json'),true)),true))fail(400,'UF inválida.');$where.=" AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.city')) LIKE ?";$args[]='% / '.$uf;}
 return [$where,$args];
}
