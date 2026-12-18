import * as THREE from 'three';
import type {Scenario} from './types';
import {buildModel,defaultLayers} from './model';
import {salesUnits,statuses,selectedRooms,type SalesUnit} from './sales';
import {wallPieces} from './drawing';
export type SimulationView={towerId:string;floor:number|null;selectedKey:string|null;mode:'exterior'|'interior';furniture:boolean;labels:boolean};
export function buildSimulationModel(s:Scenario,v:SimulationView){
 const all=salesUnits(s),chosen=all.find(u=>u.key===v.selectedKey);if(v.mode==='interior'&&chosen)return interior(s,chosen,v);
 const copy={...s,building:{...s.building,towers:s.building.towers.filter(t=>t.id===v.towerId)}};
 const root=buildModel(copy,{...defaultLayers,envelope:false,landscape:false},v.floor===null?null:s.building.groundHeight+v.floor*s.building.floorHeight-.05,0);
 const previousMaterials=new Set<THREE.Material>();root.traverse(o=>{if(o instanceof THREE.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])previousMaterials.add(m);});
 const lookup=new Map(all.map(u=>[JSON.stringify([u.towerId,u.floor,u.id]),u]));const replace=(o:THREE.Mesh,m:THREE.Material)=>{o.material=m;};
 root.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const d=o.userData;if(d.unit){const u=lookup.get(JSON.stringify([d.tower,d.floor,d.unit]));if(!u)return;const selected=u.key===v.selectedKey;replace(o,new THREE.MeshStandardMaterial({color:statuses[u.status].color,transparent:true,opacity:v.floor!==null&&d.floor!==v.floor?.06:.88,roughness:.45,emissive:selected?'#2563eb':'#000000',emissiveIntensity:selected?.7:0,depthWrite:v.floor===null||d.floor===v.floor,clippingPlanes:(o.material as THREE.MeshStandardMaterial).clippingPlanes}));if(v.floor===null||d.floor===v.floor)d.salesKey=u.key;}
 else if(d.floor&&o.geometry.parameters&&'height' in o.geometry.parameters&&(o.geometry.parameters as any).height>1){const m=(o.material as THREE.MeshStandardMaterial).clone();m.opacity=.05;m.transparent=true;m.depthWrite=false;replace(o,m);}});const used=new Set<THREE.Material>();root.traverse(o=>{if(o instanceof THREE.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])used.add(m);});previousMaterials.forEach(m=>{if(!used.has(m))m.dispose()});return root;
}
function interior(s:Scenario,u:SalesUnit,v:SimulationView){
 const root=new THREE.Group();root.name='Interior conceitual · '+u.towerName+' '+u.label;
 const mat=(c:string)=>new THREE.MeshStandardMaterial({color:c,roughness:.8}),floor=mat('#ccb590'),wall=mat('#f3eee4'),wood=mat('#af7d4e'),fabric=mat('#8b9da3'),white=mat('#fffdf6'),dark=mat('#394451');
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.01,w),Math.max(.01,h),Math.max(.01,d)),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;root.add(o);return o;};
 box(u.width,.16,u.depth,0,-.08,0,floor);box(u.width,1.2,.12,0,.6,-u.depth/2,wall);box(.12,1.2,u.depth,-u.width/2,.6,0,wall);box(.12,1.2,u.depth,u.width/2,.6,0,wall);box(u.width*.6,1.2,.12,-u.width*.2,.6,u.depth/2,wall);
 const rooms=selectedRooms(s,u.towerId,u.floor,u),walls=s.building.drawings.filter(d=>d.towerId===u.towerId&&d.floor===u.floor&&d.type==='wall'&&[d.x,d.x2].every(x=>x>=u.x-u.width/2&&x<=u.x+u.width/2)&&[d.y,d.y2].every(y=>y>=u.y-u.depth/2&&y<=u.y+u.depth/2)),edges=new Set<string>();
 for(const r of rooms){const x=Math.min(r.x,r.x2)-u.x,z=-(Math.min(r.y,r.y2)-u.y),w=Math.abs(r.x2-r.x),d=Math.abs(r.y2-r.y),cx=x+w/2,cz=z-d/2;if(w<.05||d<.05)continue;box(w-.04,.025,d-.04,cx,.02,cz,/banho|cozinha|serviço/i.test(r.label)?white:floor);
  if(!walls.length)for(const [a,b,c,e] of [[x,z,x+w,z],[x+w,z,x+w,z-d],[x+w,z-d,x,z-d],[x,z-d,x,z]]){const key=[[a,b],[c,e]].sort((p,q)=>p[0]-q[0]||p[1]-q[1]).flat().map(n=>n.toFixed(3)).join(',');if(edges.has(key))continue;edges.add(key);const len=Math.hypot(c-a,e-b),opening=Math.min(.85,len*.3),remaining=(len-opening)/2;for(const side of [-1,1]){const center=len/2+side*(opening+remaining)/2,part=box(remaining,1.1,.09,a+(c-a)*center/len,.58,b+(e-b)*center/len,wall);part.rotation.y=-Math.atan2(e-b,c-a);}}
  if(v.furniture&&w>1&&d>1){const scale=Math.min(1,w/3,d/3),f=(bw:number,bh:number,bd:number,dx:number,dy:number,dz:number,m:THREE.Material)=>box(bw*scale,bh*scale,bd*scale,cx+dx*scale,dy*scale,cz+dz*scale,m);
   if(/quarto|suíte/i.test(r.label)){f(1.5,.32,2,0,.2,0,wood);f(1.46,.18,1.95,0,.47,0,white);f(.62,.13,.42,-.38,.61,-.65,white);f(.62,.13,.42,.38,.61,-.65,white);f(1.48,.04,1,0,.58,.4,fabric);f(1.5,.9,.12,0,.55,-1,wood);}
   else if(/cozinha/i.test(r.label)){f(2.4,.85,.6,0,.45,-.5,wood);f(2.4,.05,.65,0,.9,-.5,white);f(.5,.03,.4,0,.94,-.5,dark);}
   else if(/banho|serviço/i.test(r.label)){f(.55,.45,.7,-.35,.25,0,white);f(.6,.1,.45,.4,.8,-.4,white);}
   else{f(2,.4,.85,0,.25,-.65,fabric);f(2,.5,.15,0,.6,-1,fabric);f(.16,.55,.85,-.95,.43,-.65,fabric);f(.16,.55,.85,.95,.43,-.65,fabric);f(1,.25,.55,0,.2,.4,wood);f(1.25,.75,.8,0,.4,1.25,wood);}}
  if(v.labels&&typeof document!=='undefined'){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d');if(ctx){ctx.fillStyle='#122439';ctx.beginPath();ctx.roundRect(0,0,512,128,16);ctx.fill();ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 34px sans-serif';ctx.fillText(r.label.slice(0,24),256,47);ctx.font='30px sans-serif';ctx.fillText((w*d).toLocaleString('pt-BR',{maximumFractionDigits:1})+' m²',256,94);const texture=new THREE.CanvasTexture(canvas),sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:false}));sprite.position.set(cx,1.65,cz);const width=Math.min(3.2,Math.max(1.7,w));sprite.scale.set(width,width/4,1);root.add(sprite);}}}
 for(const w of walls){const len=Math.hypot(w.x2-w.x,w.y2-w.y);for(const p of wallPieces(w,s.building.drawings,1.2)){const center=(p.start+p.end)/2,o=box(p.end-p.start,p.top-p.bottom,.12,w.x-u.x+(w.x2-w.x)*center/len,(p.top+p.bottom)/2,-(w.y-u.y+(w.y2-w.y)*center/len),wall);o.rotation.y=Math.atan2(w.y2-w.y,w.x2-w.x);}}
 return root;
}
