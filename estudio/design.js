'use strict';
// Numeric IDs survive edits to names, finishes, unit layouts and floor counts.
const ROOM_TYPES={living:'Estar',bed:'Quarto',kitchen:'Cozinha',bath:'Banheiro',balcony:'Varanda',office:'Escritório',empty:'Ambiente livre'};
const FINISH={living:'#cba888',bed:'#cfae89',kitchen:'#c2c7be',bath:'#aac4c2',balcony:'#ac987a',office:'#d1b99d',empty:'#c8c4bd'};
const entityLists=['units','parcels','tickets','bills','visitors','reservations','leads','proposals'];
const blankProject=()=>({...Object.fromEntries(entityLists.map(k=>[k,[]])),design:{name:'Meu empreendimento',towers:[]}});
const round2=n=>Math.round(n*100)/100;
const pad=n=>String(n).padStart(2,'0');
const towerNumber=u=>Math.floor(u.id/10000);
const unitKey=(tower,floor,stack)=>tower*10000+floor*100+stack;
function autoRooms(beds,baths,balcony){
 const specs=[['Sala de estar','living',5,4],['Cozinha','kitchen',3,4]];
 for(let i=0;i<beds;i++)specs.push(['Quarto '+(i+1),'bed',3.4,3.4]);
 for(let i=0;i<baths;i++)specs.push(['Banheiro '+(i+1),'bath',2,2.4]);
 if(balcony)specs.push(['Varanda','balcony',3,2]);
 return arrangeRooms(specs.map(([name,kind,w,d])=>({name,kind,w,d,x:0,z:0,color:FINISH[kind],door:'sul'})));
}
function arrangeRooms(rooms){
 const target=Math.max(...rooms.map(r=>r.w),Math.sqrt(rooms.reduce((n,r)=>n+r.w*r.d,0))*1.35);
 let x=0,z=0,height=0;
 return rooms.map(r=>{if(x&&x+r.w>target){x=0;z=round2(z+height);height=0;}
 const out={...r,x,z};x=round2(x+r.w);height=Math.max(height,r.d);return out;});
}
function newTower(key=0){return {key,name:'Torre '+String.fromCharCode(65+key%26),levels:Array(6).fill(4),width:19,depth:13,pitch:3.0,facade:'#c9b29a',trim:'#955e41',roof:'pergolado',balconies:true,rooms:autoRooms(2,1,true),rate:8200};}
function ensureDesign(data){
 if(!data.design){let t=newTower();Object.assign(t,{levels:Array(8).fill(4),name:'Torre A',width:15,depth:9.6,pitch:2.73,legacy:true});data.design={name:'Prisma Beira-Mar',towers:[t]};}
 return data.design;
}
function roomMetrics(rooms){return {area:round2(rooms.reduce((n,r)=>n+r.w*r.d,0)),beds:rooms.filter(r=>r.kind==='bed').length};}
function roomError(rooms){
 if(!Array.isArray(rooms)||rooms.length<1||rooms.length>60)return 'Use entre 1 e 60 ambientes.';
 const names=new Set();
 for(let i=0;i<rooms.length;i++){const r=rooms[i];
 if(!r.name?.trim()||r.name.length>64||names.has(r.name.trim().toLowerCase()))return 'Dê um nome único a cada ambiente.';
 names.add(r.name.trim().toLowerCase());
 if(!Object.hasOwn(ROOM_TYPES,r.kind)||![r.w,r.d,r.x,r.z].every(Number.isFinite)||r.w<1||r.d<1||r.w>80||r.d>80||Math.abs(r.x)>500||Math.abs(r.z)>500||!/^#[0-9a-f]{6}$/i.test(r.color)||!['norte','sul','leste','oeste'].includes(r.door))return 'Confira as medidas, o piso e a porta dos ambientes.';
 if(r.objects!==undefined){if(!Array.isArray(r.objects)||r.objects.length>25)return 'Limite de 25 peças por ambiente.';for(const o of r.objects){if(!o.name?.trim()||o.name.length>48||!/^#[a-f0-9]{6}$/i.test(o.color)||![o.w,o.d,o.h,o.x,o.z].every(Number.isFinite)||Math.min(o.w,o.d,o.h)<.05||o.h>80||Math.min(o.x,o.z)<0||o.x+o.w>r.w+.001||o.z+o.d>r.d+.001)return 'Confira as medidas e a posição dos móveis em '+r.name+'.';}}
 for(const b of rooms.slice(0,i))if(Math.min(r.x+r.w,b.x+b.w)-Math.max(r.x,b.x)>.015&&Math.min(r.z+r.d,b.z+b.d)-Math.max(r.z,b.z)>.015)return 'Sobreposição entre '+r.name+' e '+b.name+'. Ajuste as posições ou use Organizar ambientes.';}
 return '';
}
function inUse(data,u){return !!(u.name||u.status!=='Disponível'||u.history?.length||entityLists.slice(1).some(g=>data[g].some(r=>r.unit===u.id)));}
function buildTower(data,t,projectName,applyLayout=false){
 const design=ensureDesign(data),old=design.towers.find(v=>v.key===t.key),same=data.units.filter(u=>towerNumber(u)===t.key),prior=new Map(same.map(u=>[u.id,u]));
 if((!old&&design.towers.length>=100)||t.key>9999)throw Error('Limite de 100 prédios por empreendimento.');
 if(!projectName.trim()||projectName.length>80||!t.name.trim()||t.name.length>64)throw Error('Informe os nomes do empreendimento e da torre.');
 if(design.towers.some(v=>v.key!==t.key&&v.name.toLowerCase()===t.name.toLowerCase()))throw Error('Já existe uma torre com esse nome.');
 if(t.levels.length<1||t.levels.length>60||t.levels.some(n=>!Number.isInteger(n)||n<1||n>24))throw Error('Cada torre admite de 1 a 60 pavimentos e de 1 a 24 unidades por pavimento.');
 if(t.outline&&!outlineValid(t.outline))throw Error('Contorno da torre inválido.');
 const error=roomError(t.rooms);if(error)throw Error(error);
 let units=[],next=new Set(),metrics=roomMetrics(t.rooms);
 t.levels.forEach((n,i)=>{for(let j=1;j<=n;j++){let id=unitKey(t.key,i+1,j),u=prior.get(id);next.add(id);
 if(u){u={...u};if((!old?.legacy&&!u.rooms&&!u.legacyPlan)||applyLayout){delete u.rooms;delete u.legacyPlan;Object.assign(u,metrics);}else if(old?.legacy&&!applyLayout){u.legacyPlan=true;}}
 else u={id,floor:i+1,...metrics,price:Math.max(1,Math.round(metrics.area*t.rate)),status:'Disponível',name:'',phone:'',history:[]};
 units.push(u);}});
 for(let u of same)if(!next.has(u.id)&&inUse(data,u))throw Error('A unidade '+(u.id%10000)+' possui vínculos. Mantenha esse pavimento e final.');
 if(units.length+data.units.length-same.length>3500)throw Error('Este empreendimento comporta até 3.500 unidades.');
 t.legacy=false;return {...data,design:{name:projectName.trim(),towers:[...design.towers.filter(v=>v.key!==t.key),structuredClone(t)].sort((a,b)=>a.key-b.key)},units:[...data.units.filter(u=>towerNumber(u)!==t.key),...units].sort((a,b)=>a.id-b.id)};
}
function planGeometry(rooms){
 const minX=Math.min(...rooms.map(r=>r.x)),minZ=Math.min(...rooms.map(r=>r.z)),maxX=Math.max(...rooms.map(r=>r.x+r.w)),maxZ=Math.max(...rooms.map(r=>r.z+r.d));let cx=(minX+maxX)/2,cz=(minZ+maxZ)/2;
 return rooms.map(r=>({name:r.name,kind:r.kind,geom:[r.x-cx,r.z-cz,r.w,r.d],area:round2(r.w*r.d),floor:r.color,door:r.door,objects:r.objects||[]}));
}
const footprints={
 retangular:[[0,0],[100,0],[100,100],[0,100]],
 L:[[0,0],[100,0],[100,40],[45,40],[45,100],[0,100]],
 U:[[0,0],[100,0],[100,100],[72,100],[72,40],[28,40],[28,100],[0,100]]
};
function outlineValid(points){
 if(!Array.isArray(points)||points.length<3||points.length>24)return false;
 if(points.some(p=>!Array.isArray(p)||p.length!==2||p.some(v=>!Number.isFinite(v)||v<0||v>100)))return false;
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const touching=(a,b,c)=>Math.abs(cross(a,b,c))<.0001&&[0,1].every(k=>c[k]>=Math.min(a[k],b[k])&&c[k]<=Math.max(a[k],b[k]));
 let area=0;for(let i=0;i<points.length;i++){let a=points[i],b=points[(i+1)%points.length];if(Math.hypot(b[0]-a[0],b[1]-a[1])<1)return false;area+=a[0]*b[1]-b[0]*a[1];
 for(let j=i+2;j<points.length;j++){if(i===0&&j===points.length-1)continue;let c=points[j],d=points[(j+1)%points.length];
 if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0||touching(a,b,c)||touching(a,b,d)||touching(c,d,a)||touching(c,d,b))return false;}}
 return Math.abs(area)>100;
}
function parseOutline(str){return str.trim().split(/\s*;\s*|\n+/).map(line=>line.trim().split(/\s*,\s*/).map(v=>v===''?NaN:Number(v)));}
