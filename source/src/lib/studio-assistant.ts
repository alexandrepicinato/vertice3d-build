import {scenarioSchema,type Scenario} from './types';
import {resizeTowers} from './setup';
import {autoParking} from './geometry';
export function assistantChange(s:Scenario,input:string,towerId:string){
 const text=input.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');let next=structuredClone(s),description='';
 const count=text.match(/^(\d+)\s*(pavimentos?|andares?|torres?)$/);
 const field=text.match(/^(varandas?|largura|profundidade|recuo frontal|recuo lateral|recuo fundos)\s+(\d+(?:[.,]\d+)?)\s*m?$/);
 if(count){const n=Number(count[1]);if(count[2].startsWith('torre')){if(n<1||n>16)throw Error('Use de 1 a 16 torres.');next=resizeTowers(next,n);description=`Definir ${n} torres`;}else{if(n<1||n>60)throw Error('Use de 1 a 60 pavimentos tipo.');next.building.floors=n;description=`Definir ${n} pavimentos tipo`;}}
 else if(field){const value=Number(field[2].replace(',','.'));const key=field[1];if(key.startsWith('varanda'))next.building.balcony=value;else if(key==='largura'||key==='profundidade'){const tower=next.building.towers.find(t=>t.id===towerId);if(!tower)throw Error('Selecione uma torre.');tower[key==='largura'?'width':'depth']=value;}else next.urban[key==='recuo frontal'?'front':key==='recuo lateral'?'side':'rear']=value;description=`${field[1]}: ${value} m`;}
 else if(text==='gerar vagas'){if(!next.building.garageFloors)throw Error('Configure pelo menos um subsolo.');next.building.parking=autoParking(next);description='Redistribuir vagas em fileiras com corredor central; rampas e giro pendentes';}
 else if(text==='gerar plantas'){next.building.unitOverrides=[];description='Restaurar a distribuição simétrica das unidades; paredes manuais preservadas';}
 else throw Error('Comando não reconhecido. Exemplos: 25 pavimentos, 2 torres, largura 18 m, varandas 1,5 m, recuo frontal 5 m, gerar plantas ou gerar vagas.');
 const valid=scenarioSchema.safeParse(next);if(!valid.success)throw Error('Valor fora dos limites permitidos. Confira dimensões, pavimentos e recuos nos parâmetros.');return {scenario:valid.data,description};
}
