<?php
declare(strict_types=1);
// Validate the same topology the browser uses to pick a unit on the facade.
function bounded(mixed $n,float $min,float $max):bool {
 return (is_int($n)||is_float($n))&&is_finite((float)$n)&&$n>=$min&&$n<=$max;
}
function textLimit(mixed $value,int $limit):bool{return is_string($value)&&trim($value)!==''&&strlen($value)<=$limit*4;}
function hexColor(mixed $value):bool{return is_string($value)&&preg_match('/^#[0-9a-f]{6}$/iD',$value)===1;}
function validateRooms(mixed $list):bool {
 if(!is_array($list)||!array_is_list($list)||count($list)<1||count($list)>60)return false;
 $names=[];foreach($list as $i=>$r){if(!is_array($r)||!textLimit($r['name']??null,64)||isset($names[strtolower(trim($r['name']))])||!in_array($r['kind']??'', ['living','bed','kitchen','bath','balcony','office','empty'],true)||!hexColor($r['color']??null)||!in_array($r['door']??'',['norte','sul','leste','oeste'],true))return false;
 $names[strtolower(trim($r['name']))]=true;foreach(['w','d'] as $k)if(!bounded($r[$k]??null,1,80))return false;foreach(['x','z'] as $k)if(!bounded($r[$k]??null,-500,500))return false;
 if(isset($r['objects'])){if(!is_array($r['objects'])||!array_is_list($r['objects'])||count($r['objects'])>25)return false;
 foreach($r['objects'] as $o){if(!is_array($o)||!textLimit($o['name']??null,48)||!hexColor($o['color']??null))return false;foreach(['w','d','h'] as $k)if(!bounded($o[$k]??null,.05,80))return false;foreach(['x','z'] as $k)if(!bounded($o[$k]??null,0,80))return false;if($o['x']+$o['w']>$r['w']+.001||$o['z']+$o['d']>$r['d']+.001)return false;}}
 for($j=0;$j<$i;$j++){$b=$list[$j];if(min($r['x']+$r['w'],$b['x']+$b['w'])-max($r['x'],$b['x'])>.015 && min($r['z']+$r['d'],$b['z']+$b['d'])-max($r['z'],$b['z'])>.015)return false;}}
 return true;
}
function validOutline(array $points):bool {
 $n=count($points);if($n<3||$n>24||!array_is_list($points))return false;
 foreach($points as $v)if(!is_array($v)||!array_is_list($v)||count($v)!==2||!bounded($v[0],0,100)||!bounded($v[1],0,100))return false;
 $cross=fn($a,$b,$c)=>($b[0]-$a[0])*($c[1]-$a[1])-($b[1]-$a[1])*($c[0]-$a[0]);
 $touch=fn($a,$b,$c)=>abs($cross($a,$b,$c))<.0001&&$c[0]>=min($a[0],$b[0])&&$c[0]<=max($a[0],$b[0])&&$c[1]>=min($a[1],$b[1])&&$c[1]<=max($a[1],$b[1]);
 $area=0;for($i=0;$i<$n;$i++){$a=$points[$i];$b=$points[($i+1)%$n];if(hypot($a[0]-$b[0],$a[1]-$b[1])<1)return false;$area+=$a[0]*$b[1]-$b[0]*$a[1];
 for($j=$i+2;$j<$n;$j++){if($i===0&&$j===$n-1)continue;$c=$points[$j];$d=$points[($j+1)%$n];if(($cross($a,$b,$c)*$cross($a,$b,$d)<0&&$cross($c,$d,$a)*$cross($c,$d,$b)<0)||$touch($a,$b,$c)||$touch($a,$b,$d)||$touch($c,$d,$a)||$touch($c,$d,$b))return false;}}
 return abs($area)>100;
}
function validDesign(array $data):bool {
 $d=$data['design']??null;if(!is_array($d)||!textLimit($d['name']??null,80)||!is_array($d['towers']??null)||count($d['towers'])>100||!array_is_list($d['towers']))return false;
 $expected=[];$keys=[];$names=[];$towers=[];foreach($d['towers'] as $t){
 if(!is_array($t)||!is_int($t['key']??null)||$t['key']<0||$t['key']>9999||isset($keys[$t['key']])||!textLimit($t['name']??null,64)||isset($names[strtolower($t['name'])])||!is_array($t['levels']??null)||!array_is_list($t['levels'])||count($t['levels'])<1||count($t['levels'])>60||!validateRooms($t['rooms']??null))return false;
 if(!in_array($t['shape']??'retangular',['retangular','L','U','livre'],true)||(isset($t['outline'])&&(!is_array($t['outline'])||!validOutline($t['outline']))))return false;
 if(!empty($t['legacy'])&&($t['key']!==0||$t['levels']!==array_fill(0,8,4)))return false;
 $keys[$t['key']]=true;$towers[$t['key']]=$t;$names[strtolower($t['name'])]=true;
 if(!bounded($t['width']??null,3,150)||!bounded($t['depth']??null,3,150)||!bounded($t['pitch']??null,2,8)||!bounded($t['rate']??null,1,1000000)||!hexColor($t['facade']??null)||!hexColor($t['trim']??null)||!is_bool($t['balconies']??null)||!in_array($t['roof']??'',['laje','pergolado','técnica'],true))return false;
 foreach($t['levels'] as $i=>$n){if(!is_int($n)||$n<1||$n>24)return false;for($j=1;$j<=$n;$j++)$expected[$t['key']*10000+($i+1)*100+$j]=$i+1;}
 }
 if(count($expected)>3500||count($expected)!==count($data['units']))return false;
 $labels=[];foreach($data['units'] as $r){$id=$r['id']??null;if(!is_int($id)||!isset($expected[$id])||$r['floor']!==$expected[$id]||(isset($r['rooms'])&&!validateRooms($r['rooms']))||!bounded($r['area']??null,.01,400000)||!bounded($r['beds']??null,0,60))return false;
 $label=$r['label']??(string)($id%10000);if(!textLimit($label,32))return false;$key=intdiv($id,10000).':'.$label;if(isset($labels[$key]))return false;$labels[$key]=true;unset($expected[$id]);}
 return !$expected;
}
