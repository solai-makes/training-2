import {reactive} from 'vue';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildHome} from './home3d-model.ts';
import {createHomeArrangement,parseHomeLayouts} from './home-arrangement.ts';
import {disposeRoomTextures} from './scene-realism.ts';
function release(scene){disposeRoomTextures(scene);const materials=new Set();scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});for(const m of materials)m.dispose();}
function sceneFor(id,keys,options={}){const home=buildHome();if(keys)home.setRoomItems(id,keys);home.show(id);const arrange=createHomeArrangement(home.rooms,options);return {home,arrange,close:()=>release(home.scene)};}
const near=(a,b)=>assert.ok(Math.abs(a-b)<.0003,a+' ≈ '+b);
const positionNear=(a,b)=>a.toArray().forEach((n,i)=>near(n,b.toArray()[i]));
function physicalBounds(root){root.updateWorldMatrix(true,true);const bounds=new THREE.Box3();root.traverse(o=>{if(o instanceof THREE.Mesh&&!o.userData.contactShadow){o.geometry.computeBoundingBox();bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));}});return bounds;}
test('desk accessories and its monitor travel and rotate together without altering the catalog',()=>{
 const keys=['study-desk','study-lamp','study-keyboard','study-headphones','study-organizer'],j=sceneFor('study',keys);try{
  const {home,arrange}=j,desk=home.items.get('study-desk');assert.equal(arrange.select('study','study-keyboard'),'study-desk');
  const before=new Map(keys.map(key=>[key,{p:home.items.get(key).position.clone(),a:home.items.get(key).rotation.y}]));
  const monitor=desk.children.find(o=>o instanceof THREE.Group&&o.children.length===3);assert.ok(monitor,'monitor is attached to desk');const monitorBefore=monitor.getWorldPosition(new THREE.Vector3());
  assert.equal(arrange.edit(.2,.2,15),true);const delta=desk.rotation.y-before.get('study-desk').a,origin=before.get('study-desk').p;
  for(const key of keys){const item=home.items.get(key),p=before.get(key).p,dx=p.x-origin.x,dz=p.z-origin.z;near(item.position.x-desk.position.x,Math.cos(delta)*dx+Math.sin(delta)*dz);near(item.position.z-desk.position.z,-Math.sin(delta)*dx+Math.cos(delta)*dz);near(item.rotation.y-before.get(key).a,delta);}
  assert.notDeepEqual(monitor.getWorldPosition(new THREE.Vector3()).toArray(),monitorBefore.toArray());
 }finally{j.close();}
});
test('overlapping drops are rejected and restore the entire transaction without saving',()=>{
 const saves=[],j=sceneFor('entrance',undefined,{onSave:value=>saves.push(value)});try{const {home,arrange}=j;arrange.select('entrance','entry-shoes');const before=home.items.get('entry-shoes').position.clone();arrange.begin();const state=arrange.preview(1.3,-1.45);assert.equal(state.valid,false);assert.equal(state.reason,'overlap');assert.ok(state.conflicts.includes('entry-coats'));assert.equal(arrange.commit(),false);assert.deepEqual(home.items.get('entry-shoes').position.toArray(),before.toArray());assert.equal(saves.length,0);}finally{j.close();}
});
test('movement snaps to the floor grid and clamps the whole product to room edges',()=>{
 const j=sceneFor('entrance',['entry-coats']);try{const {home,arrange}=j;arrange.select('entrance','entry-coats');arrange.begin();arrange.preview(.26,.38);near(home.items.get('entry-coats').position.x,.3);near(home.items.get('entry-coats').position.z,.4);assert.equal(arrange.commit(),true);
  arrange.begin();assert.equal(arrange.preview(100,100).valid,true);const bounds=physicalBounds(home.items.get('entry-coats'));const room=home.rooms.get('entrance');assert.ok(bounds.max.x-room.position.x<=2.021);assert.ok(bounds.max.z-room.position.z<=2.021);assert.equal(arrange.commit(),true);
 }finally{j.close();}
});
test('rugs can sit beneath furniture while wall-mounted mirrors cannot be dragged',()=>{
 const j=sceneFor('living',['living-rug','sofa']);try{const {home,arrange}=j;arrange.select('living','living-rug');arrange.begin();const sofa=home.items.get('sofa');assert.equal(arrange.preview(sofa.position.x,sofa.position.z).valid,true);assert.equal(arrange.commit(),true);arrange.select('entrance','entry-mirror');assert.equal(arrange.state().movable,false);assert.equal(arrange.begin(),false);assert.equal(arrange.state().reason,'fixed');}finally{j.close();}
});
test('Undo, Redo and Reset preserve independent room layouts and save committed positions',()=>{
 const saves=[],j=sceneFor('entrance',['entry-coats'],{onSave:value=>saves.push(value)});try{const {home,arrange}=j,root=home.items.get('entry-coats'),initial=root.position.clone();arrange.select('entrance','entry-coats');assert.equal(arrange.edit(-.2,.2),true);const moved=root.position.clone();assert.equal(arrange.state().canUndo,true);arrange.undo();assert.deepEqual(root.position.toArray(),initial.toArray());assert.equal(arrange.state().canRedo,true);arrange.redo();positionNear(root.position,moved);arrange.reset();near(root.position.x,initial.x);near(root.position.z,initial.z);arrange.undo();positionNear(root.position,moved);assert.ok(saves.length>=4);const before=root.position.clone();arrange.select('study','study-chair');arrange.edit(.2,0);positionNear(root.position,before);assert.ok(arrange.snapshot().entrance);}finally{j.close();}
});
test('saved positions reload and malformed storage cannot introduce unknown products or non-finite transforms',()=>{
 let saved;const first=sceneFor('entrance',['entry-coats'],{onSave:value=>saved=value});try{first.arrange.select('entrance','entry-coats');assert.equal(first.arrange.edit(-.3,.3),true);}finally{first.close();}
 const parsed=parseHomeLayouts(JSON.stringify({version:1,rooms:saved})),second=sceneFor('entrance',['entry-coats'],{saved:reactive(parsed)});try{near(second.home.items.get('entry-coats').position.x,saved.entrance['entry-coats'].x);near(second.home.items.get('entry-coats').position.z,saved.entrance['entry-coats'].z);}finally{second.close();}
 assert.deepEqual(parseHomeLayouts('broken'),{});assert.deepEqual(parseHomeLayouts(JSON.stringify({version:2,rooms:saved})),{});
 const bad=parseHomeLayouts(JSON.stringify({version:1,rooms:{invented:{sofa:{x:0,y:0,z:0,angle:0}},study:{unknown:{x:0,y:0,z:0,angle:0},'study-chair':{x:500,y:0,z:0,angle:0},'study-desk':{x:0,y:'0',z:0,angle:0}}}}));assert.deepEqual(bad,{});
});
test('rotated footprints distinguish real intersections from overlapping axis-aligned boxes',()=>{
 const room=new THREE.Group(),floor=new THREE.Mesh(new THREE.BoxGeometry(4.12,.06,4.12));floor.userData.surface='floor';room.add(floor);
 function object(key,x,z){const group=new THREE.Group();group.userData.homeProduct=key;group.position.set(x,.33,z);group.rotation.y=Math.PI/4;group.add(new THREE.Mesh(new THREE.BoxGeometry(2,.6,.25)));room.add(group);return group;}
 object('entry-bench',0,0);object('entry-shoes',.5,.5);room.updateMatrixWorld(true);const arrange=createHomeArrangement(new Map([['entrance',room]]));arrange.select('entrance','entry-bench');arrange.begin();assert.equal(arrange.preview(0,0).valid,true);assert.equal(arrange.commit(),true);arrange.begin();assert.equal(arrange.preview(.4,.4).reason,'overlap');assert.equal(arrange.commit(),false);release(room);
});

test('saved placements outside the current floor fall back to the original position',()=>{const j=sceneFor('entrance',['entry-coats'],{saved:{entrance:{'entry-coats':{x:25,y:0,z:25,angle:0}}}});try{near(j.home.items.get('entry-coats').position.x,1.45);near(j.home.items.get('entry-coats').position.z,-1.45);}finally{j.close();}});
