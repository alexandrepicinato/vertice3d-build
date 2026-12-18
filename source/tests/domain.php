<?php
require $argv[1].'/private/core.php';
$data=json_decode(file_get_contents($argv[2]),true);$study=validated('study',$data['study']);$s=$study['scenarios'][0];$c=financialSnapshot($s,1);$expected=$data['expected'];
foreach(['vgv'=>'vgv','result'=>'result','margin'=>'margin','area'=>'total','units'=>'unitCount'] as $key=>$source)if(abs($c[$key]-$expected[$source])>0.00001)throw new Exception('Divergência em '.$key);
$s['building']['towers'][0]['width']=-1;$bad=$study;$bad['scenarios'][0]=$s;
try{validated('study',$bad);throw new Exception('Aceitou largura negativa');}catch(ApiError $e){if($e->status!==400)throw $e;}
try{polygonCheck([['x'=>0,'y'=>0],['x'=>10,'y'=>10],['x'=>0,'y'=>10],['x'=>10,'y'=>0]]);throw new Exception('Aceitou polígono cruzado');}catch(ApiError){}
echo "PASS schema, geometric validation and financial parity\n";
