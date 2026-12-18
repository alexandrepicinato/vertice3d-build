<?php
require $argv[1].'/private/core.php';
function canonicalAnalysis($v){if(!is_array($v))return $v;if(!array_is_list($v))ksort($v);return array_map('canonicalAnalysis',$v);}
function checkAnalysis($ok,$message){if(!$ok)throw new Exception($message);}
try{$study=json_decode(file_get_contents($argv[2]),true);$result=validated('study',$study);foreach(['cashflow','visual','regulation','market','decision'] as $key)checkAnalysis(canonicalAnalysis($result['scenarios'][0][$key])===canonicalAnalysis($study['scenarios'][0][$key]),'Novo campo perdido: '.$key);
foreach(['percentages','repayment','date','url','decision','rules'] as $case){$bad=$study;$s=&$bad['scenarios'][0];if($case==='percentages'){$s['cashflow']['downPayment']=90;$s['cashflow']['handoverPercent']=20;}if($case==='repayment'){$s['cashflow']['loanLimit']=100000;$s['cashflow']['loanRepaymentMonth']=1;}if($case==='date')$s['market']['comparables'][0]['date']='2026-02-30';if($case==='url')$s['market']['comparables'][0]['url']='javascript:alert(1)';if($case==='decision')$s['decision']['reviewedBy']='';if($case==='rules')$s['regulation']['rules'][]=$s['regulation']['rules'][0];try{validated('study',$bad);throw new Exception('Aceitou caso inválido: '.$case);}catch(ApiError $e){checkAnalysis($e->status===400,'Código inválido');}unset($s);}
echo "PASS optional analysis persistence and invalid payments, loan schedule, evidence dates, source URL, review and duplicate rules\n";
}catch(Throwable $e){echo 'FAIL: '.$e->getMessage()."\n";exit(1);}
