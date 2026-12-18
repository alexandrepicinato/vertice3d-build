import { z } from 'zod';
import type { Study, Scenario } from './types';
import { bounds, envelope } from './geometry';
const num=(min:number,max:number)=>z.number().finite().min(min).max(max);
export const setupSchema=z.object({
 name:z.string().trim().min(2,'Informe pelo menos 2 caracteres.').max(120),address:z.string().max(300),lat:num(-79,83),lon:num(-179,179),
 terrainMode:z.enum(['keep','rectangle']),width:num(8,1000),depth:num(8,1000),
 towerCount:num(1,16).int(),towerWidth:num(8,80),towerDepth:num(8,80),floors:num(1,60).int(),floorHeight:num(2.5,5),groundHeight:num(2.5,8),
 unitsPerFloor:z.union([z.literal(4),z.literal(8),z.literal(12)]),balcony:num(0,4),garageFloors:num(0,5).int(),front:num(0,50),side:num(0,50),rear:num(0,50),source:z.string().max(2000),
});
export type SetupAnswers=z.infer<typeof setupSchema>;
export function setupAnswers(study:Study,s:Scenario):SetupAnswers{const bb=bounds(s.terrain.points),t=s.building.towers[0];return {name:study.name,address:s.terrain.address,lat:s.terrain.origin.lat,lon:s.terrain.origin.lon,terrainMode:'keep',width:Math.max(8,Math.min(1000,bb.maxX-bb.minX)),depth:Math.max(8,Math.min(1000,bb.maxY-bb.minY)),towerCount:s.building.towers.length,towerWidth:t.width,towerDepth:t.depth,floors:s.building.floors,floorHeight:s.building.floorHeight,groundHeight:s.building.groundHeight,unitsPerFloor:s.building.unitsPerFloor,balcony:s.building.balcony,garageFloors:s.building.garageFloors,front:s.urban.front,side:s.urban.side,rear:s.urban.rear,source:s.urban.source};}
export function applySetup(study:Study,raw:SetupAnswers,towerIds?:string[]):Study{
 const a=setupSchema.parse(raw),next=structuredClone(study),s=next.scenarios.find(s=>s.id===next.activeId)!;
 next.name=a.name;next.setupCompletedAt=new Date().toISOString();s.demo=false;s.terrain.address=a.address;s.terrain.origin={lat:a.lat,lon:a.lon};
 if(a.terrainMode==='rectangle'){s.terrain.points=[{x:0,y:0},{x:a.width,y:0},{x:a.width,y:a.depth},{x:0,y:a.depth}];s.terrain.edgeTypes=['Frente','Lateral','Fundos','Lateral'];}
 Object.assign(s.urban,{front:a.front,side:a.side,rear:a.rear,source:a.source});
 const envelopePoints=envelope(s).points,bb=bounds(envelopePoints.length?envelopePoints:s.terrain.points),cols=Math.ceil(Math.sqrt(a.towerCount)),rows=Math.ceil(a.towerCount/cols);
 s.building.towers=Array.from({length:a.towerCount},(_,i)=>({id:s.building.towers[i]?.id??towerIds?.[i]??crypto.randomUUID(),name:'Torre '+String.fromCharCode(65+i),x:bb.minX+(i%cols+.5)*(bb.maxX-bb.minX)/cols,y:bb.minY+(Math.floor(i/cols)+.5)*(bb.maxY-bb.minY)/rows,width:a.towerWidth,depth:a.towerDepth,rotation:s.building.towers[i]?.rotation??0}));
 Object.assign(s.building,{floors:a.floors,floorHeight:a.floorHeight,groundHeight:a.groundHeight,unitsPerFloor:a.unitsPerFloor,balcony:a.balcony,garageFloors:a.garageFloors});
 const ids=new Set(s.building.towers.map(t=>t.id));s.building.drawings=s.building.drawings.filter(d=>ids.has(d.towerId)&&d.floor<=a.floors);s.building.unitOverrides=s.building.unitOverrides.filter(u=>[...ids].some(id=>u.id.startsWith(id+'-u')));s.building.parking=s.building.parking.filter(p=>p.floor<=a.garageFloors);
 return next;
}

export function resizeTowers(s:Scenario,count:number):Scenario{if(!Number.isInteger(count)||count<1||count>16)throw Error('Informe um número inteiro de 1 a 16 torres.');const next=structuredClone(s),old=next.building.towers;if(count>old.length){const template=old[0],bb=bounds(next.terrain.points);for(let i=old.length;i<count;i++)old.push({...template,id:crypto.randomUUID(),name:'Torre '+(i+1),x:bb.minX+(i%4+.5)*(template.width+4),y:bb.minY+(Math.floor(i/4)+.5)*(template.depth+4)})}else old.splice(count);const ids=new Set(old.map(t=>t.id));next.building.drawings=next.building.drawings.filter(d=>ids.has(d.towerId));next.building.unitOverrides=next.building.unitOverrides.filter(u=>[...ids].some(id=>u.id.startsWith(id+'-u')));return next;}
