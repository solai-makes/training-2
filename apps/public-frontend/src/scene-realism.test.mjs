import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {surfaceTexture,createRoomMaterials,addOfficeChair,addRoomLighting,configureRoomRendering,disposeRoomTextures} from './scene-realism.ts';
import {buildHome} from './home3d-model.ts';

test('procedural textures are repeatable, distinct and fully opaque without browser assets',()=>{
 const a=surfaceTexture('wood'),b=surfaceTexture('wood'),fabric=surfaceTexture('fabric');
 try{assert.deepEqual(a.image.data,b.image.data);assert.notDeepEqual(a.image.data,fabric.image.data);assert.equal(a.image.width,128);assert.equal(a.wrapS,THREE.RepeatWrapping);for(let i=3;i<a.image.data.length;i+=4)assert.equal(a.image.data[i],255);}finally{a.dispose();b.dispose();fabric.dispose();}
});
test('surface materials retain their physical finish after colour customization and dispose shared maps once',()=>{
 const factory=createRoomMaterials(),wood=factory.material('#ad906b','wood'),fabric=factory.material('#ad906b','fabric'),metal=factory.material('#7b8a96','metal'),glass=factory.material('#91b3c9','glass');
 assert.notEqual(wood,fabric);assert.ok(wood instanceof THREE.MeshPhysicalMaterial);assert.ok(fabric.roughness>wood.roughness);assert.ok(metal.metalness>.8);assert.equal(glass.transparent,true);assert.ok(wood.map&&wood.bumpMap&&wood.roughnessMap);
 const clone=wood.clone();clone.color.set('#ff4433');assert.notEqual(clone.color.getHexString(),wood.color.getHexString());assert.equal(clone.map,wood.map);
 const scene=new THREE.Scene();for(const m of [wood,clone,fabric,metal,glass])scene.add(new THREE.Mesh(new THREE.BoxGeometry(),m));let disposed=0;wood.map.addEventListener('dispose',()=>disposed++);disposeRoomTextures(scene);assert.equal(disposed,1);scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();o.material.dispose();}});
});
test('office chair has connected seat, back and support plus five grounded casters',()=>{
 const scene=new THREE.Scene(),chair=addOfficeChair(scene,createRoomMaterials().material);scene.updateMatrixWorld(true);
 const bounds=name=>new THREE.Box3().setFromObject(chair.getObjectByName(name));assert.ok(bounds('Seat cushion').intersectsBox(bounds('Padded back')));assert.ok(bounds('Seat cushion').intersectsBox(bounds('Seat support')));
 const wheels=chair.children.filter(o=>o.name==='Caster wheel');assert.equal(wheels.length,5);for(const wheel of wheels){const b=new THREE.Box3().setFromObject(wheel);assert.ok(Math.abs(b.min.y)<.001);}
 scene.traverse(o=>{if(o instanceof THREE.Mesh){assert.equal(o.castShadow,true);o.geometry.dispose();o.material.dispose();}});disposeRoomTextures(scene);
});
test('day and night adjust sunlight and practical lamps and still work without environment generation',()=>{
 const scene=new THREE.Scene();addRoomLighting(scene);const lamp=new THREE.PointLight();lamp.userData.practical=true;scene.add(lamp);const shade=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshPhysicalMaterial());shade.userData.practicalShade=true;scene.add(shade);
 const renderer={shadowMap:{},compile(){throw new Error('No GPU in unit tests');}};const visuals=configureRoomRendering(renderer,scene);const daySun=scene.getObjectByName('realism-sun').intensity;visuals.setNight(true);assert.ok(scene.getObjectByName('realism-sun').intensity<daySun);assert.equal(lamp.intensity,1.6);assert.ok(shade.material.emissiveIntensity>.3);visuals.setNight(false);assert.equal(lamp.intensity,.035);assert.equal(scene.getObjectByName('realism-sun').intensity,daySun);visuals.dispose();assert.equal(scene.environment,null);shade.geometry.dispose();shade.material.dispose();
});
test('full-height architecture appears only in the selected room and keeps the floor plan unobstructed',()=>{
 const home=buildHome();try{home.show('overview');for(const room of home.rooms.values()){const architecture=room.children.find(o=>o.userData.architecture);assert.ok(architecture);assert.equal(architecture.visible,false);}for(const [id,room]of home.rooms){home.show(id);assert.equal(room.children.find(o=>o.userData.architecture).visible,true);assert.equal([...home.rooms.values()].filter(o=>o.visible).length,1);}}finally{disposeRoomTextures(home.scene);home.scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
});
