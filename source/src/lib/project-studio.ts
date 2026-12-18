import {z} from 'zod';
import type {Scenario} from './types';
import {units,bounds} from './geometry';
import {salesUnits,statuses} from './sales';
const n=(a:number,b:number)=>z.number().finite().min(a).max(b);
const color=z.string().regex(/^#[a-f0-9]{6}$/i);
const room=z.object({name:z.string().min(1).max(64),kind:z.enum(['living','bed','kitchen','bath','balcony','office','empty']),w:n(1,80),d:n(1,80),x:n(-500,500),z:n(-500,500),color,door:z.enum(['norte','sul','leste','oeste']),objects:z.array(z.object({name:z.string().min(1).max(48),w:n(.05,80),d:n(.05,80),h:n(.05,80),x:n(0,80),z:n(0,80),color})).max(25).optional()});
const tower=z.object({key:n(0,9999).int(),verticeId:z.string().max(80).optional(),name:z.string().min(1).max(64),levels:z.array(n(1,24).int()).min(1).max(60),width:n(3,150),depth:n(3,150),pitch:n(2,8),facade:color,trim:color,roof:z.enum(['laje','pergolado','técnica']),balconies:z.boolean(),rooms:z.array(room).min(1).max(60),rate:n(1,1000000),shape:z.enum(['retangular','L','U','livre']).optional(),outline:z.array(z.tuple([n(0,100),n(0,100)])).min(3).max(24).optional()}).passthrough();
const unit=z.object({id:n(101,99999999).int(),floor:n(1,60).int(),area:n(.01,400000),beds:n(0,60).int(),price:n(0,1e12),status:z.enum(['Não informado','Disponível','Reservado','Vendido','Bloqueado']),name:z.string().max(300),phone:z.string().max(100),history:z.array(z.object({date:z.string().max(100),msg:z.string().max(3000)})).max(5000),rooms:z.array(room).min(1).max(60).optional(),label:z.string().min(1).max(32).optional()}).passthrough();
const record=z.object({id:z.string().min(1).max(100),unit:n(101,99999999).int()}).passthrough();
export const projectStudioSchema=z.object({design:z.object({name:z.string().min(1).max(80),towers:z.array(tower).min(1).max(100)}),units:z.array(unit).max(3500),parcels:z.array(record).max(5000),tickets:z.array(record).max(5000),bills:z.array(record).max(5000),visitors:z.array(record).max(5000),reservations:z.array(record).max(5000),leads:z.array(record).max(5000),proposals:z.array(record).max(5000)});
export type StudioProject=z.infer<typeof projectStudioSchema>;
export function parseStudio(raw:string):StudioProject{
 if(new TextEncoder().encode(raw).length>3000000)throw Error('O estúdio excede 3 MB. Exporte o backup e reduza fotos ou históricos.');
 const data=projectStudioSchema.parse(JSON.parse(raw));
 const expected=new Map<number,number>();const names=new Set<string>(),keys=new Set<number>();
 for(const t of data.design.towers){if(keys.has(t.key)||names.has(t.name.toLowerCase()))throw Error('Torres duplicadas.');keys.add(t.key);names.add(t.name.toLowerCase());t.levels.forEach((count,i)=>{for(let j=1;j<=count;j++)expected.set(t.key*10000+(i+1)*100+j,i+1)});}
 if(expected.size!==data.units.length)throw Error('Quantidade de unidades incompatível com os pavimentos.');
 const ids=new Set<number>();for(const u of data.units){if(expected.get(u.id)!==u.floor||ids.has(u.id))throw Error('Unidade duplicada ou fora da topologia.');ids.add(u.id);}
 for(const name of ['parcels','tickets','bills','visitors','reservations','leads','proposals'] as const){const seen=new Set<string>();for(const r of data[name]){if(!ids.has(r.unit)||seen.has(r.id))throw Error('Registro sem unidade ou duplicado.');seen.add(r.id);}}
 return data;
}
export function seedStudio(s:Scenario,name:string):StudioProject{
 const count=s.building.towers.length*s.building.floors*s.building.unitsPerFloor;if(count>3500)throw Error('A alternativa possui '+count+' unidades. O estúdio aceita até 3.500; use uma alternativa menor ou inicie pelo questionário.');
 const commercial=salesUnits(s);const towers=s.building.towers.map((t,key)=>{const u=units(s,t)[0];return {key,verticeId:t.id,name:t.name.slice(0,64),levels:Array(s.building.floors).fill(s.building.unitsPerFloor),width:t.width,depth:t.depth,pitch:s.building.floorHeight,facade:s.visual?.facade??'#d5c4ac',trim:'#3476a8',roof:'laje' as const,balconies:s.building.balcony>0,rate:s.finance.salePerM2,shape:'retangular' as const,rooms:[{name:'Ambiente livre',kind:'empty' as const,w:Math.max(1,u?.width??4),d:Math.max(1,u?.depth??5),x:0,z:0,color:'#c8c4bd',door:'sul' as const}]};});
 const list=commercial.map(u=>{const key=s.building.towers.findIndex(t=>t.id===u.towerId),stack=Number(u.name);return {id:key*10000+u.floor*100+stack,floor:u.floor,area:u.interior,beds:0,price:u.price,status:statuses[u.status].label as StudioProject['units'][number]['status'],name:'',phone:'',history:u.notes?[{date:new Date().toLocaleString('pt-BR'),msg:u.notes}]:[]};});
 return parseStudio(JSON.stringify({design:{name:name.slice(0,80)||'Meu empreendimento',towers},units:list,parcels:[],tickets:[],bills:[],visitors:[],reservations:[],leads:[],proposals:[]}));
}
export function projectionIssue(p:StudioProject):string|null{
 const ts=p.design.towers,first=ts[0];if(ts.length>16)return 'A implantação do Vértice aceita até 16 torres.';
 if(ts.some(t=>t.shape&&t.shape!=='retangular'))return 'Contornos L, U e livres permanecem no estúdio. A implantação atual aceita torres retangulares.';
 if(ts.some(t=>t.width<8||t.width>80||t.depth<8||t.depth>80||t.pitch<2.5||t.pitch>5))return 'Para aplicar à implantação, use largura e profundidade entre 8 e 80 m e altura entre pisos entre 2,5 e 5 m.';
 const per=first.levels[0];if(![4,8,12].includes(per)||ts.some(t=>t.levels.length!==first.levels.length||t.pitch!==first.pitch||t.levels.some(v=>v!==per)))return 'A implantação atual exige o mesmo número de pavimentos e altura entre pisos em todas as torres, com 4, 8 ou 12 unidades em todos os andares. Plantas livres e exceções permanecem no estúdio.';
 return null;
}
export function applyStudioProjection(s:Scenario,p:StudioProject){
 const issue=projectionIssue(p);if(issue)throw Error(issue);
 const bb=bounds(s.terrain.points),first=p.design.towers[0];
 const reserved=new Set(p.design.towers.map(t=>t.verticeId).filter(Boolean)),used=new Set<string>();
 const towers=p.design.towers.map((t,i)=>{const old=s.building.towers.find(v=>v.id===(t.verticeId??'studio-'+t.key));let id=old?.id??'studio-'+t.key;let suffix=0;while(used.has(id)||(!old&&reserved.has(id)))id='studio-'+t.key+'-'+(++suffix);used.add(id);return {id,name:t.name,x:old?.x??bb.minX+t.width/2+i*(t.width+3),y:old?.y??(bb.minY+bb.maxY)/2,rotation:old?.rotation??0,width:t.width,depth:t.depth};});
 p.design.towers.forEach((t,i)=>{t.verticeId=towers[i].id});s.studio=JSON.stringify(p);
 s.building.towers=towers;s.building.floors=first.levels.length;s.building.floorHeight=first.pitch;s.building.unitsPerFloor=first.levels[0] as 4|8|12;
 // Original drawings, overrides and sales stay in the study, including orphan records.
 // Interiors and operations remain attached to their stable IDs in the studio.
}
