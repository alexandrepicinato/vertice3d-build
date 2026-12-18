import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
import type {Scenario} from './types';
import {bounds} from './geometry';
import {checkGLB,decodeModel,type MapModel} from './map-models';
export function releaseObject(root:THREE.Object3D){root.traverse(o=>{const mesh=o as THREE.Mesh;mesh.geometry?.dispose();for(const material of mesh.material?(Array.isArray(mesh.material)?mesh.material:[mesh.material]):[]){for(const value of Object.values(material))if(value instanceof THREE.Texture)value.dispose();material.dispose()}})}
export async function loadMapObject(model:MapModel){
 let object:THREE.Object3D;
 if(model.kind==='volume'){
  const shape=new THREE.Shape(model.points.map(p=>new THREE.Vector2(p.x,p.y)));
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:model.height,bevelEnabled:false});geometry.rotateX(-Math.PI/2);
  object=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:model.color,roughness:.75,side:THREE.DoubleSide}));
 }else{
  const data=decodeModel(model.data);
  if(model.kind==='glb'){
   checkGLB(data);const manager=new THREE.LoadingManager();manager.setURLModifier(url=>{if(!/^(data:|blob:)/i.test(url))throw Error('Recursos externos não incorporados ao GLB.');return url});
   object=(await new GLTFLoader(manager).parseAsync(data,'')).scene;
  }else{const geometry=new STLLoader().parse(data);geometry.rotateX(-Math.PI/2);geometry.computeVertexNormals();object=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:model.color,roughness:.7,side:THREE.DoubleSide}));}
  let vertices=0;object.traverse(o=>{const mesh=o as THREE.Mesh;vertices+=mesh.geometry?.getAttribute('position')?.count??0});
  const box=new THREE.Box3().setFromObject(object);if(vertices===0||vertices>600000||box.isEmpty()||![...box.min.toArray(),...box.max.toArray()].every(Number.isFinite)){releaseObject(object);throw Error('Modelo vazio, inválido ou com mais de 600 mil vértices.');}
  const center=box.getCenter(new THREE.Vector3());object.position.set(-center.x,-box.min.y,-center.z);
 }
 object.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true}});return object;
}
export function appendMapModels(root:THREE.Group,s:Scenario){
 const group=new THREE.Group();group.name='map-extra-models';root.add(group);const b=bounds(s.terrain.points),cx=(b.minX+b.maxX)/2,cy=(b.minY+b.maxY)/2;
 const pending=(s.mapModels??[]).filter(m=>m.visible).map(async model=>{try{
  const object=await loadMapObject(model);if(root.userData.disposed){releaseObject(object);return;}
  const placed=new THREE.Group();placed.name=model.name;placed.add(object);placed.position.set(model.x-cx,model.z,-(model.y-cy));placed.rotation.y=model.rotation*Math.PI/180;placed.scale.setScalar(model.scale);group.add(placed);root.userData.onModelsReady?.();
 }catch(error){root.userData.onModelsError?.(model.name+': '+(error as Error).message)}});
 root.userData.modelsReady=Promise.all(pending);
}
