<?php
// Isolated service test: no real user session, database or external requests.
final class Sent extends Exception{function __construct(public array $data){parent::__construct('response');}}
final class InvalidRequest extends Exception{function __construct(public int $status,$message){parent::__construct($message);}}
function fail(int $status,string $message):never{throw new InvalidRequest($status,$message);}
function user(){return ['id'=>'fixture'];}function rate(...$args){}function now(){return '2026-11-04T00:00:00Z';}
function respond($data):never{throw new Sent($data);}
$remoteCalls=0;$status=200;$geometry=['type'=>'FeatureCollection','features'=>[['type'=>'Feature','properties'=>['personal'=>'remove'],'geometry'=>['type'=>'Polygon','coordinates'=>[[[-46.8,-23.8],[-46.4,-23.8],[-46.4,-23.4],[-46.8,-23.8]]]]]]];
function remote($url,$limit,$headers){global $remoteCalls,$status,$geometry;$remoteCalls++;if(!str_starts_with($url,'https://servicodados.ibge.gov.br/api/v3/malhas/municipios/3550308?'))throw new Exception('Host inesperado');return [$status,[],json_encode($geometry)];}
require $argv[1].'/private/territory.php';
$_SERVER['REQUEST_METHOD']='GET';
foreach([['ibge'=>'../../config.php'],['ibge'=>'9999999'],['ibge'=>'3550308','url'=>'https://example.test']] as $bad){$_GET=$bad;try{@territoryRoute();throw new Exception('Entrada inválida aceita');}catch(InvalidRequest $e){if($e->status!==400)throw $e;}}
if($remoteCalls!==0)throw new Exception('Executou rede antes da validação');
$_GET=['ibge'=>'3550308'];$cache=$argv[1].'/private/cache-territory/3550308.json';
if(is_file($cache))throw new Exception('Use diretório isolado e sem cache no teste');
try{try{@territoryRoute();}catch(Sent $response){if($response->data['extent']!==[[-46.8,-23.8],[-46.4,-23.4]])throw new Exception('Extensão incorreta');if($response->data['geojson']['features'][0]['properties']!==['ibge'=>'3550308'])throw new Exception('Propriedades externas não removidas');}if($remoteCalls!==1)throw new Exception('Consulta não executada');}finally{if(is_file($cache))unlink($cache);}
$status=503;try{@territoryRoute();throw new Exception('Erro externo não reportado');}catch(InvalidRequest $e){if($e->status!==502)throw $e;}
echo "PASS fixed IBGE host, invalid identifier rejection, boundary bounds, property minimization and outage handling\n";
