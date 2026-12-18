import type {Scenario} from './types';
import {ruleKeys,type Rule,type Regulation} from './analysis-types';
export const ruleLabels:Record<typeof ruleKeys[number],string>={front:'Recuo frontal (m)',side:'Recuo lateral (m)',rear:'Recuo de fundos (m)',maxOccupancy:'Ocupação máxima (%)',maxCA:'Coeficiente máximo',minPermeable:'Permeabilidade mínima (%)',maxHeight:'Altura máxima (m)',maxFloors:'Pavimentos máximos',parkingPerUnit:'Vagas por unidade',balconyComputable:'Varandas computáveis',garageComputable:'Garagens computáveis'};
export function ruleStatus(rule:Rule|undefined,s:Scenario,today=new Date().toISOString().slice(0,10)){
 if(!s.regulation?.municipality.trim()||!s.regulation?.zone.trim())return 'Município / zona pendentes';
 if(!rule||rule.status!=='checked')return 'Pendente de verificação';
 if(rule.value!==s.urban[rule.key])return 'Parâmetro alterado após revisão';
 if(!rule.document.trim()||!rule.article.trim()||!rule.reviewedBy.trim()||!rule.reviewedAt||!rule.effectiveFrom)return 'Revisão incompleta';
 if(rule.reviewedAt>today)return 'Data de revisão futura';
 if(rule.effectiveFrom>today)return 'Vigência futura';if(rule.effectiveTo&&rule.effectiveTo<today)return 'Vigência encerrada';return 'Revisado pelo responsável';
}
export function regulationSummary(s:Scenario){const rules=s.regulation?.rules??[],reviewed=ruleKeys.filter(key=>ruleStatus(rules.find(r=>r.key===key),s)==='Revisado pelo responsável').length;return {reviewed,total:ruleKeys.length,pending:ruleKeys.length-reviewed,complete:reviewed===ruleKeys.length};}
export function emptyRule(key:Rule['key'],s:Scenario):Rule{return {key,value:s.urban[key],document:'',url:'',article:'',effectiveFrom:'',effectiveTo:'',reviewedAt:'',reviewedBy:'',notes:'',status:'pending',history:[]};}
export const emptyRegulation=():Regulation=>({municipality:'',zone:'',allowedUses:'',rules:[]});
