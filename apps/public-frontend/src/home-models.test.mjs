import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import * as THREE from 'three';
import {buildHome,homeSelection} from './home3d-model.ts';
import {HOME_ITEMS} from '../../../packages/api-contracts/src/home-catalog.ts';
import {homeProductModel} from './home-product-models.ts';
import {createHomeProductMaterials} from './home-product-materials.ts';
import {createHomeProductStudio} from './home-product-studio.ts';
import {homeInspectionDirection} from './home-inspection.ts';
import {disposeRoomTextures} from './scene-realism.ts';

function release(object){disposeRoomTextures(object);const materials=new Set();object.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});for(const material of materials)material.dispose();}

test('detailed home models cover the remaining product types with finite surfaces and explicit colour targets',()=>{
 const surfaces=createHomeProductMaterials();const kinds=[...new Set(HOME_ITEMS.map(i=>i.model))];let detailed=0;for(const kind of kinds){const item=HOME_ITEMS.find(i=>i.model===kind),model=homeProductModel(kind,item.key,surfaces);if(!model)continue;try{detailed++;let finishes=0;const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());assert.ok([size.x,size.y,size.z].every(n=>Number.isFinite(n)&&n>.001&&n<3),kind);model.traverse(o=>{if(o instanceof THREE.Mesh){assert.ok(Array.from(o.geometry.attributes.position.array).every(Number.isFinite),kind);assert.ok(Array.from(o.geometry.attributes.normal.array).every(Number.isFinite),kind);if(o.userData.finishRole==='main')finishes++;}});assert.ok(finishes>0,kind);}finally{release(model);}}assert.equal(detailed,27);
});
test('keyboard has individual labelled keycaps and fixed hardware is batched for the house',()=>{
 const surfaces=createHomeProductMaterials(),keyboard=homeProductModel('keyboard','study-keyboard',surfaces),stove=homeProductModel('stove','stove',surfaces);try{const keys=keyboard.children.filter(o=>o.userData.productLabel).map(o=>o.userData.productLabel.text);assert.ok(keys.includes('Q')&&keys.includes('A')&&keys.includes('1'));assert.equal(new Set(keys).size,44);assert.ok(stove.children.length<16,'Batch repeated burner jets and grates');}finally{release(keyboard);release(stove);}
});
test('house inspection frames fronts after room rotation and gives low products a clear top view',()=>{
 const home=buildHome();try{const tv=home.items.get('tv'),direction=homeInspectionDirection('tv',tv),front=new THREE.Vector3(0,0,1).applyQuaternion(tv.getWorldQuaternion(new THREE.Quaternion()));assert.ok(direction.dot(front)>.6);const chair=homeInspectionDirection('study-chair',home.items.get('study-chair'));assert.ok(chair.z<0);const keyboard=homeInspectionDirection('study-keyboard',home.items.get('study-keyboard'));assert.ok(keyboard.y>.6);for(const item of HOME_ITEMS){const d=homeInspectionDirection(item.key,home.items.get(item.key));assert.ok(Math.abs(d.length()-1)<1e-6);}}finally{release(home.scene);}
});
test('inspection stage follows the product and hides without moving or replacing its catalog group',()=>{
 const scene=new THREE.Scene(),studio=createHomeProductStudio(scene),product=new THREE.Group();product.userData.homeProduct='sofa';product.position.set(4,1,2);product.add(new THREE.Mesh(new THREE.BoxGeometry(2,1,.8),new THREE.MeshStandardMaterial()));scene.add(product);const before=product.position.clone();studio.show(product);const stage=scene.getObjectByName('Complete Home product studio');assert.equal(stage.visible,true);const shadow=stage.children.find(o=>o instanceof THREE.Mesh);assert.ok(Math.abs(shadow.position.y-(.5-.004))<1e-6);assert.equal(shadow.receiveShadow,true);assert.deepEqual(product.position,before);assert.equal(homeSelection(product.children[0]).product,'sofa');studio.hide();assert.equal(stage.visible,false);release(scene);
});
test('house finishes distinguish brushed steel, dark powder coating and glazed ceramics',()=>{
 const surfaces=createHomeProductMaterials(),steel=surfaces.material('#c8d1d6','metal'),dark=surfaces.material('#263749','metal'),ceramic=surfaces.material('#f3f3ed','ceramic');assert.ok(steel.roughnessMap&&steel.bumpMap);assert.ok(steel.anisotropy>0);assert.ok(dark.roughness>steel.roughness);assert.ok(ceramic.clearcoat>.3);const scene=new THREE.Scene();for(const m of [steel,dark,ceramic])scene.add(new THREE.Mesh(new THREE.BoxGeometry(),m));release(scene);
});
test('close-up product upgrades are consumed only by the Complete Home system',async()=>{
 const base=new URL('./',import.meta.url),consumers=[];for(const file of await readdir(base)){if(!file.endsWith('.ts')||file.startsWith('home-'))continue;const source=await readFile(new URL(file,base),'utf8');if(/from ['"]\.\/home-(product-models|product-studio|product-labels|product-materials|inspection)\.ts/.test(source))consumers.push(file);}assert.deepEqual(consumers.sort(),['home3d-model.ts','home3d-view.ts']);
});
