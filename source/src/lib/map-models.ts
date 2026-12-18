import {z} from 'zod';
import {bounds,validatePolygon} from './geometry';
import type {Point,Scenario} from './types';
const num=(min:number,max:number)=>z.number().finite().min(min).max(max);
export const mapModelSchema=z.object({
 id:z.string().min(1).max(80),name:z.string().min(1).max(100),kind:z.enum(['volume','glb','stl']),
 x:num(-10000,10000),y:num(-10000,10000),z:num(-100,1000),rotation:num(-180,180),scale:num(.001,1000),
 height:num(.1,400),color:z.string().regex(/^#[0-9a-fA-F]{6}$/),visible:z.boolean(),
 points:z.array(z.object({x:num(-10000,10000),y:num(-10000,10000)})).max(80),
 data:z.string().max(2800000).regex(/^[A-Za-z0-9+/]*={0,2}$/)
});
export type MapModel=z.infer<typeof mapModelSchema>;
export function validateMapModels(models:MapModel[]){
 if(models.length>30||new Set(models.map(m=>m.id)).size!==models.length)throw Error('Limite de 30 modelos com identificadores únicos.');
 if(models.reduce((n,m)=>n+m.data.length,0)>4000000)throw Error('Os anexos desta alternativa excedem 3 MB no total.');
 for(const model of models){mapModelSchema.parse(model);if(model.kind==='volume'){const error=validatePolygon(model.points);if(error)throw Error(error)}else if(!model.data)throw Error('Anexo sem conteúdo.');}
 return models;
}
export function newVolume(s:Scenario,points:Point[]):MapModel{
 const error=validatePolygon(points);if(error)throw Error(error);const b=bounds(points),x=(b.minX+b.maxX)/2,y=(b.minY+b.maxY)/2;
 return {id:crypto.randomUUID(),name:'Volume '+((s.mapModels?.length??0)+1),kind:'volume',x,y,z:0,rotation:0,scale:1,height:10,color:'#5a92c4',visible:true,points:points.map(p=>({x:p.x-x,y:p.y-y})),data:''};
}
export function decodeModel(data:string){return Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer;}
export function checkGLB(buffer:ArrayBuffer){
 const view=new DataView(buffer);if(buffer.byteLength<20||view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==buffer.byteLength||view.getUint32(16,true)!==0x4e4f534a)throw Error('GLB 2.0 inválido.');
 const length=view.getUint32(12,true);if(length+20>buffer.byteLength)throw Error('GLB incompleto.');
 const json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,length)));
 for(const resource of [...(json.buffers??[]),...(json.images??[])])if(resource.uri&&!/^data:/i.test(resource.uri))throw Error('Exporte GLB com texturas e recursos incorporados.');
 if(json.extensionsRequired?.some((name:string)=>['KHR_draco_mesh_compression','EXT_meshopt_compression','KHR_texture_basisu'].includes(name)))throw Error('Exporte GLB sem compressão Draco, Meshopt ou KTX2.');
}
export async function importMapModel(file:File,s:Scenario):Promise<MapModel>{
 const kind=file.name.toLowerCase().endsWith('.glb')?'glb':file.name.toLowerCase().endsWith('.stl')?'stl':null;
 if(!kind)throw Error('Selecione GLB 2.0 ou STL.');if(file.size>2000000||file.size<15)throw Error('Use um arquivo de até 2 MB.');
 const buffer=await file.arrayBuffer();if(kind==='glb')checkGLB(buffer);
 let raw='';const bytes=new Uint8Array(buffer);for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
 const b=bounds(s.terrain.points);const model:MapModel={id:crypto.randomUUID(),name:file.name.slice(0,100),kind,x:(b.minX+b.maxX)/2,y:(b.minY+b.maxY)/2,z:0,rotation:0,scale:1,height:10,color:'#5a92c4',visible:true,points:[],data:btoa(raw)};
 validateMapModels([...(s.mapModels??[]),model]);return model;
}
