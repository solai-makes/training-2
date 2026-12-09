import * as THREE from 'three';
import {HOME_ITEMS,HOME_ROOMS,type HomeRoomId} from '../../../packages/api-contracts/src/home-catalog.ts';
import {buildHome} from './home3d-model.ts';
import {createHomeArrangement,type HomeLayouts} from './home-arrangement.ts';
import type {HomeStyles} from './home-style.ts';
import {createRoomMaterials} from './scene-realism.ts';
import type {WalkArea,WalkObstacle} from './home-walk-motion.ts';
export type WalkSceneOptions={styles?:HomeStyles;finishes?:Record<string,string>;layouts?:HomeLayouts;selections?:Partial<Record<HomeRoomId,string[]>>};
export function buildWalkScene(options:WalkSceneOptions={}){
  const home=buildHome();
  for(const [id,keys]of Object.entries(options.selections??{}))home.setRoomItems(id as HomeRoomId,keys!);
  home.show('overview');
  const layout=createHomeArrangement(home.rooms,{saved:options.layouts});
  for(const [id,room]of home.rooms){
    const colors=options.styles?.[id];
    for(const child of room.children){
      if(child.userData.surface==='wall'||child.userData.architecture)child.visible=false;
      if(child.userData.extraProduct||child.userData.extraFloor)child.visible=true;
    }
    room.traverse(object=>{
      if(!(object instanceof THREE.Mesh)||!(object.material instanceof THREE.MeshStandardMaterial))return;
      if(object.userData.surface==='floor'&&colors)object.material.color.set(colors.floor);
      if(object.userData.productFinish){let root:THREE.Object3D|null=object;while(root&&!root.userData.homeProduct)root=root.parent;const key=root?.userData.homeProduct;const item=HOME_ITEMS.find(i=>i.key===key);const finish=options.finishes?.[key];if(finish)object.material.color.set(finish);else if(colors&&item&&['sofa','bedding','pillows','rug','chair','lamp','bench'].includes(item.model))object.material.color.set(colors.accent);}
    });
  }
  const architecture=new THREE.Group();architecture.name='Walk-through walls and open doorways';home.scene.add(architecture);
  const surfaces=createRoomMaterials(),walls:THREE.Mesh[]=[];
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:string,collide=true){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),surfaces.material(color,'plaster'));mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;architecture.add(mesh);if(collide)walls.push(mesh);return mesh;}
  const areas:WalkArea[]=HOME_ROOMS.map(room=>({id:room.id,minX:room.x-2.1,maxX:room.x+2.1,minZ:room.z-2.1,maxZ:room.z+2.1}));
  const edges=new Set<string>();
  for(const room of HOME_ROOMS){
    for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=room.x+dx*2.1,z=room.z+dz*2.1,vertical=dx!==0;
      const signature=[vertical?'x':'z',x.toFixed(2),z.toFixed(2)].join(':');if(edges.has(signature))continue;edges.add(signature);
      const neighbor=HOME_ROOMS.find(other=>Math.abs(other.x-(room.x+dx*4.2))<.01&&Math.abs(other.z-(room.z+dz*4.2))<.01);
      const color=options.styles?.[room.id]?.wall??'#e6e2da';
      const segment=(offset:number,y:number,length:number,height:number,c=color,collide=true)=>box(x+(vertical?0:offset),y,z+(vertical?offset:0),vertical?.10:length,height,vertical?length:.10,c,collide);
      if(neighbor){
        // The entrance cabinet leaves its clear passage on the right, rather than at the centre.
        const pair=[room.id,neighbor.id].sort().join(':');
        const door=pair==='entrance:study'?.8:pair==='bathroom:kitchen'?1.1:pair==='living:study'?-1.1:0;
        for(const sign of [-1,1]){segment(door/2+sign*1.38,1.32,1.44-sign*door,2.64);segment(door+sign*.69,1.04,.055,2.08,'#b59a73');}
        segment(door,2.42,1.32,.44);segment(door,2.1,1.43,.07,'#b59a73',false);
      }else{
        for(const sign of [-1,1])segment(sign*1.43,1.32,1.34,2.64);
        segment(0,.45,1.52,.9);segment(0,2.35,1.52,.58);
        for(const sign of [-1,1])segment(sign*.76,1.48,.045,1.18,'#f4f1e9',false);
        segment(0,.91,1.58,.05,'#b59a73',false);segment(0,2.06,1.58,.05,'#f4f1e9',false);segment(0,1.48,.035,1.14,'#f4f1e9',false);
        const glass=segment(0,1.48,1.48,1.12,'#b2d2e1',false);glass.material=new THREE.MeshStandardMaterial({color:'#b2d2e1',transparent:true,opacity:.18,roughness:.1,side:THREE.DoubleSide});
      }
      segment(0,.055,4.2,.11,'#b5a18a',false);
    }
  }
  home.scene.updateMatrixWorld(true);
  function obstacles():WalkObstacle[]{
    home.scene.updateMatrixWorld(true);const boxes:WalkObstacle[]=[];
    const add=(object:THREE.Object3D)=>{const b=new THREE.Box3().setFromObject(object,true);if(b.isEmpty()||b.max.y<.18||b.min.y>1.65)return;boxes.push({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z});};
    for(const wall of walls)add(wall);
    for(const room of home.rooms.values())for(const item of room.children)if(item.visible&&item.userData.homeProduct)add(item);
    return boxes;
  }
  return {...home,architecture,areas,obstacles,disposeLayout:()=>layout.dispose()};
}
