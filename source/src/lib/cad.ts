import { z } from 'zod';
import type { Scenario, Point, Drawing } from './types';
import { footprint, units, rectangle } from './geometry';
export const cadTargetSchema=z.object({scenarioId:z.string().min(1).max(80),kind:z.enum(['floor','site']),towerId:z.string().max(80),floor:z.number().int().min(0).max(60)});
export type CadTarget=z.infer<typeof cadTargetSchema>;
export type CadDocument={id:string,name:string,scenario_id:string,kind:'floor'|'site',tower_id:string,floor:number,revision:number,size:number,updated_at:string};
export const MAX_CAD_BYTES=1024*1024;
export const targetKey=(t:CadTarget)=>[t.scenarioId,t.kind,t.towerId,t.floor].join('|');
export function checkCadTarget(s:Scenario,t:CadTarget){if(t.scenarioId!==s.id)throw Error('Alternativa não encontrada.');if(t.kind==='floor'&&(!s.building.towers.some(tower=>tower.id===t.towerId)||t.floor<1||t.floor>s.building.floors))throw Error('Torre ou pavimento não disponível.');if(t.kind==='site'&&(t.floor!==0||t.towerId!==''))throw Error('Destino de implantação inválido.');}
const safeText=(s:string)=>s.replace(/[\r\n\x00-\x1f]/g,' ').slice(0,100);
export function scenarioDXF(s:Scenario,target:CadTarget){checkCadTarget(s,target);const out:string[]=[];const pair=(code:number,value:string|number)=>{out.push(String(code),String(value))};
 const line=(a:Point,b:Point,layer:string)=>{pair(0,'LINE');pair(8,layer);pair(10,a.x);pair(20,a.y);pair(30,0);pair(11,b.x);pair(21,b.y);pair(31,0)};
 const polygon=(points:Point[],layer:string)=>{pair(0,'LWPOLYLINE');pair(100,'AcDbEntity');pair(8,layer);pair(100,'AcDbPolyline');pair(90,points.length);pair(70,1);for(const p of points){pair(10,p.x);pair(20,p.y)}};
 const text=(p:Point,content:string,layer='VERTICE_NOTES',height=.5)=>{pair(0,'TEXT');pair(8,layer);pair(10,p.x);pair(20,p.y);pair(30,0);pair(40,height);pair(1,safeText(content));};
 pair(0,'SECTION');pair(2,'HEADER');pair(9,'$ACADVER');pair(1,'AC1027');pair(9,'$INSUNITS');pair(70,6);pair(9,'$MEASUREMENT');pair(70,1);pair(0,'ENDSEC');
 pair(0,'SECTION');pair(2,'TABLES');pair(0,'TABLE');pair(2,'LAYER');pair(70,10);for(const [name,color] of [['VERTICE_TERRAIN',30],['VERTICE_TOWERS',4],['VERTICE_UNITS',3],['VERTICE_CORE',8],['VERTICE_BALCONY',40],['VERTICE_WALLS',7],['VERTICE_VOLUMES',2],['VERTICE_NOTES',7],['VERTICE_OPENINGS',4],['VERTICE_ROOMS',3]] as const){pair(0,'LAYER');pair(2,name);pair(70,0);pair(62,color);pair(6,'CONTINUOUS')}pair(0,'ENDTAB');pair(0,'ENDSEC');pair(0,'SECTION');pair(2,'ENTITIES');
 if(target.kind==='site'){polygon(s.terrain.points,'VERTICE_TERRAIN');for(const t of s.building.towers){polygon(footprint(t,s.building.balcony),'VERTICE_TOWERS');text(t,t.name)}}
 else {const t=s.building.towers.find(t=>t.id===target.towerId)!;polygon(rectangle(0,0,t.width,t.depth),'VERTICE_TOWERS');polygon(rectangle(0,0,s.building.coreWidth,s.building.coreDepth),'VERTICE_CORE');polygon(rectangle(0,0,t.width,s.building.corridor),'VERTICE_CORE');for(const u of units(s,t)){polygon(rectangle(u.x,u.y,u.width,u.depth),'VERTICE_UNITS');text(u,`${target.floor}${u.name}`,'VERTICE_UNITS')}
 if(s.building.balcony)for(const side of [-1,1])polygon(rectangle(0,side*(t.depth/2+s.building.balcony/2),t.width,s.building.balcony),'VERTICE_BALCONY');
 for(const d of s.building.drawings.filter(d=>d.towerId===t.id&&d.floor===target.floor)){if(d.type==='wall')line({x:d.x,y:d.y},{x:d.x2,y:d.y2},'VERTICE_WALLS');if(d.type==='door'||d.type==='window')line({x:d.x,y:d.y},{x:d.x2,y:d.y2},'VERTICE_OPENINGS');if(d.type==='room'){polygon(rectangle((d.x+d.x2)/2,(d.y+d.y2)/2,Math.abs(d.x2-d.x),Math.abs(d.y2-d.y)),'VERTICE_ROOMS');text({x:(d.x+d.x2)/2,y:(d.y+d.y2)/2},d.label)}if(d.type==='rectangle')polygon(rectangle((d.x+d.x2)/2,(d.y+d.y2)/2,Math.abs(d.x2-d.x),Math.abs(d.y2-d.y)),'VERTICE_VOLUMES');if(d.type==='text')text(d,d.label)}
 }pair(0,'ENDSEC');pair(0,'EOF');return out.join('\n')+'\n';
}
/** Only explicit Vértice wall/note layers are imported into the conceptual model.
 * Unrelated CAD geometry stays intact in the saved DXF and is never silently discarded there.
 */
export function cadDrawings(text:string,target:CadTarget):Drawing[]{if(target.kind!=='floor')throw Error('Escolha um pavimento para aplicar paredes ao modelo.');if(new TextEncoder().encode(text).length>MAX_CAD_BYTES)throw Error('DXF excede 1 MiB.');const raw=text.replace(/\r/g,'').split('\n'),entities:{type:string,groups:[number,string][]}[]=[];let current:typeof entities[number]|null=null,section='',sectionPending=false;
 for(let i=0;i+1<raw.length;i+=2){const code=Number(raw[i].trim()),value=raw[i+1].trim();if(code===0){if(current&&section==='ENTITIES')entities.push(current);current=null;if(value==='SECTION')sectionPending=true;else if(value==='ENDSEC'){section='';sectionPending=false}else if(section==='ENTITIES')current={type:value,groups:[]};}else if(code===2&&sectionPending){section=value;sectionPending=false}else if(current)current.groups.push([code,value]);}
 const drawings:Drawing[]=[];
 for(const e of entities){const get=(code:number)=>e.groups.find(g=>g[0]===code)?.[1],layer=get(8)?.toUpperCase();if(!['VERTICE_WALLS','VERTICE_NOTES'].includes(layer??''))continue;const x=Number(get(10)),y=Number(get(20)),x2=e.type==='LINE'?Number(get(11)):x,y2=e.type==='LINE'?Number(get(21)):y;if(![x,y,x2,y2].every(n=>Number.isFinite(n)&&Math.abs(n)<=100))throw Error('Há paredes/anotações fora do limite local de ±100 m.');if(e.type==='LINE'&&layer==='VERTICE_WALLS')drawings.push({id:crypto.randomUUID(),type:'wall',x,y,x2,y2,floor:target.floor,towerId:target.towerId,label:''});if(e.type==='TEXT'&&layer==='VERTICE_NOTES')drawings.push({id:crypto.randomUUID(),type:'text',x,y,x2,y2,floor:target.floor,towerId:target.towerId,label:safeText(get(1)??'')});if(drawings.length>300)throw Error('O modelo aceita até 300 desenhos.');}
 if(!drawings.length)throw Error('Nenhuma LINE na camada VERTICE_WALLS ou TEXT em VERTICE_NOTES. O DXF completo pode ser salvo e baixado normalmente.');return drawings;
}
