import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import * as THREE from 'three';
import {detailedFurniture} from './room-furniture.ts';
import {createRoomMaterials,disposeRoomTextures} from './scene-realism.ts';
import {fitReferenceModel} from './scene-photography.ts';
import {contactShadow,selectionHalo} from './product-grounding.ts';
import {styleFurniture,addCurtains} from './room-atmosphere.ts';

function release(object){disposeRoomTextures(object);const materials=new Set();object.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});for(const m of materials)m.dispose();}

test('crafted furniture keeps finite dimensions and the kitchen counter meets the cooktop',()=>{
 const materials=createRoomMaterials();for(const [kind,key]of [['sofa','sofa'],['mattress','mattress'],['bedding','bedding'],['pillows','pillows'],['table','coffee'],['table','bedside'],['rug','living-rug'],['cabinet','cabinets'],['basin','basin'],['pot','stockpot'],['pan','pan']]){const piece=detailedFurniture(kind,key,materials);try{assert.ok(piece,key);const bounds=new THREE.Box3().setFromObject(piece),size=bounds.getSize(new THREE.Vector3());assert.ok([size.x,size.y,size.z].every(n=>Number.isFinite(n)&&n>0),key);if(key==='cabinets')assert.ok(Math.abs(bounds.max.y-.91)<.001);if(key==='sofa'){assert.ok(size.x>2&&size.x<2.4);assert.ok(size.y>.8&&size.y<1.2);}piece.traverse(o=>{if(o instanceof THREE.Mesh){assert.ok(Array.from(o.geometry.attributes.position.array).every(Number.isFinite));}});}finally{release(piece);}}
});

test('reference model fitting preserves proportions, grounds the base and stays in its allotted footprint',()=>{
 const model=new THREE.Group();model.add(new THREE.Mesh(new THREE.BoxGeometry(2,3,1),new THREE.MeshStandardMaterial()));model.position.set(.2,.5,-.1);assert.equal(fitReferenceModel(model,new THREE.Vector3(.8,1.2,.8)),true);const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3());assert.ok(Math.abs(box.min.y)<1e-6);assert.ok(Math.abs(box.getCenter(new THREE.Vector3()).x)<1e-6);assert.ok(size.x<=.80001&&size.y<=1.20001&&size.z<=.80001);assert.ok(Math.abs(size.x/size.y-2/3)<1e-6);release(model);assert.equal(fitReferenceModel(new THREE.Group(),new THREE.Vector3(1,1,1)),false);
});

test('contact shadows are transparent and cannot intercept product picking',()=>{
 const group=new THREE.Group();group.add(new THREE.Mesh(new THREE.BoxGeometry(1,1,.5),new THREE.MeshStandardMaterial()));const shadow=contactShadow(group);assert.ok(shadow.material.transparent);assert.equal(shadow.material.depthWrite,false);const hits=[];shadow.raycast(new THREE.Raycaster(),hits);assert.deepEqual(hits,[]);const halo=selectionHalo(group);assert.ok(halo instanceof THREE.Mesh);assert.equal(halo.geometry.type,'RingGeometry');assert.ok(halo.scale.x>0&&halo.scale.y>0);halo.geometry.dispose();halo.material.dispose();release(group);
});

test('room styling stays with its owning product and curtains retain a neutral rest pose',()=>{
 const materials=createRoomMaterials(),product=new THREE.Group();const decor=styleFurniture(product,'coffee',materials);assert.equal(decor.parent,product);assert.ok(decor.children.length>3);assert.ok(decor.children.every(o=>o.userData.styling));const architecture=new THREE.Group();addCurtains(architecture,-.3,materials);const curtains=architecture.children.filter(o=>o.userData.breeze);assert.equal(curtains.length,2);for(const curtain of curtains){assert.equal(curtain.userData.restPositions.length,curtain.geometry.attributes.position.array.length);assert.ok(Array.from(curtain.userData.restPositions).every(Number.isFinite));}release(product);release(architecture);
});

test('all bundled photographic assets are present, local and accompanied by CC0 provenance',async()=>{
 const base=new URL('../public/room-assets/',import.meta.url);const sources=JSON.parse(await readFile(new URL('sources.json',base),'utf8'));assert.ok(sources.length>=18);let bytes=0;for(const record of sources){assert.equal(record.license,'CC0-1.0');assert.match(record.source,/^https:\/\/dl\.polyhaven\.org\//);const file=record.derivedFile??record.file;assert.doesNotMatch(file,/(^\/|\.\.|https?:)/);const info=await stat(new URL(file,base));assert.ok(info.size>0);bytes+=info.size;}assert.ok(bytes<6_000_000,'Keep the complete local asset set below 6 MB');
 const model=JSON.parse(await readFile(new URL('plant/model.gltf',base),'utf8'));for(const resource of [...model.buffers,...model.images]){assert.doesNotMatch(resource.uri,/(^\/|\.\.|https?:|data:)/);assert.ok((await stat(new URL('plant/'+resource.uri,base))).size>0);}
 // Validate the actual downloaded mesh positions, not only a mocked loader.
 const buffers=await Promise.all(model.buffers.map(b=>readFile(new URL('plant/'+b.uri,base))));let vertices=0;for(const mesh of model.meshes)for(const primitive of mesh.primitives){const accessor=model.accessors[primitive.attributes.POSITION],view=model.bufferViews[accessor.bufferView],buffer=buffers[view.buffer];assert.equal(accessor.componentType,5126);assert.equal(accessor.type,'VEC3');const start=(view.byteOffset??0)+(accessor.byteOffset??0),stride=view.byteStride??12;for(let i=0;i<accessor.count;i++)for(let j=0;j<3;j++)assert.ok(Number.isFinite(buffer.readFloatLE(start+i*stride+j*4)));vertices+=accessor.count;}assert.ok(vertices>1000);
});


test('exterior slate roof uses a bounded number of batches with finite instance transforms',async()=>{const {buildHome}=await import('./home3d-model.ts');const home=buildHome();try{const batches=[];home.exterior.traverse(o=>{if(o instanceof THREE.InstancedMesh)batches.push(o);});assert.equal(batches.length,4);assert.equal(batches.reduce((n,b)=>n+b.count,0),320);const m=new THREE.Matrix4();for(const b of batches)for(let i=0;i<b.count;i++){b.getMatrixAt(i,m);assert.ok(m.elements.every(Number.isFinite));assert.ok(Math.abs(m.elements[12])<7);assert.ok(m.elements[13]>2.6&&m.elements[13]<4.9);}}finally{release(home.scene);}});
