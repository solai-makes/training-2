import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildWalkScene} from './home-walk-scene.ts';
import {canWalk,moveWalk,walkDisplacement,walkSpawn} from './home-walk-motion.ts';
import {HOME_ROOMS} from '../../../packages/api-contracts/src/home-catalog.ts';
const dispose=home=>{home.disposeLayout();home.scene.traverse(o=>{if(o.geometry)o.geometry.dispose();for(const material of Array.isArray(o.material)?o.material:o.material?[o.material]:[])material.dispose();});};
test('walking cannot leave floors, tunnel through furniture, or move faster diagonally',()=>{
 const areas=[{id:'one',minX:-3,maxX:3,minZ:-3,maxZ:3}],box=[{minX:.5,maxX:.7,minZ:-2,maxZ:2}];
 assert.equal(canWalk({x:2.9,z:0},areas,[]),false);
 assert.equal(canWalk({x:0,z:0},areas,box),true);
 assert.ok(moveWalk({x:0,z:0},2,0,areas,box).x<=.301);
 const slide=moveWalk({x:0,z:0},1,1,areas,box);assert.ok(slide.z>.9);assert.ok(slide.x<=.301);
 const straight=walkDisplacement(1,0,0,.05),diagonal=walkDisplacement(1,1,0,.05);
 assert.ok(Math.abs(Math.hypot(straight.x,straight.z)-Math.hypot(diagonal.x,diagonal.z))<1e-9);
 assert.deepEqual(walkDisplacement(1,0,0,99),straight);
 assert.deepEqual(moveWalk({x:0,z:0},NaN,0,areas,box),{x:0,z:0});
});
test('every furnished room has a safe eye-level starting point and is reachable through open doorways',()=>{
 const home=buildWalkScene();
 try{
  const obstacles=home.obstacles();assert.equal(home.areas.length,7);assert.ok([...home.rooms.values()].every(room=>room.visible));assert.equal(home.exterior.visible,false);
  for(const area of home.areas){const spawn=walkSpawn(area,home.areas,obstacles);assert.ok(spawn,'standing space in '+area.id);assert.ok(canWalk(spawn,home.areas,obstacles));}
  const start=walkSpawn(home.areas.find(a=>a.id==='entrance'),home.areas,obstacles),step=.1;
  const quantize=p=>({x:Math.round(p.x/step),z:Math.round(p.z/step)}),seed=quantize(start),queue=[seed],visited=new Set([seed.x+','+seed.z]),reached=new Set();
  for(let index=0;index<queue.length;index++){
   const p=queue[index],world={x:p.x*step,z:p.z*step};
   for(const area of home.areas)if(world.x>=area.minX+.25&&world.x<=area.maxX-.25&&world.z>=area.minZ+.25&&world.z<=area.maxZ-.25)reached.add(area.id);
   for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const next={x:p.x+dx,z:p.z+dz},key=next.x+','+next.z;if(visited.has(key))continue;visited.add(key);if(canWalk({x:next.x*step,z:next.z*step},home.areas,obstacles))queue.push(next);}
  }
  assert.deepEqual([...reached].sort(),HOME_ROOMS.map(r=>r.id).sort());
 }finally{dispose(home);}
});
test('walking is scene-local, respects deleted products, and preserves saved colours and layouts',()=>{
 const options={selections:{study:['study-desk']},styles:{study:{wall:'#aabbcc',floor:'#112233',accent:'#998877'}},finishes:{'study-desk':'#336699'},layouts:{study:{'study-desk':{x:.3,y:0,z:-1.2,angle:0}}}};
 const snapshot=JSON.stringify(options),home=buildWalkScene(options);
 try{
  assert.equal(home.items.get('study-chair').visible,false);assert.equal(home.items.get('study-desk').visible,true);
  assert.equal(home.items.get('study-desk').position.x,.3);
  assert.equal(home.floors.get('study').material.color.getHexString(),'112233');
  assert.equal(JSON.stringify(options),snapshot);
 }finally{dispose(home);}
});
