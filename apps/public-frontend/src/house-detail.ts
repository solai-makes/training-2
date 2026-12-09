import * as THREE from 'three';
import {softBox,type SurfaceKind} from './scene-realism.ts';
type Materials={material:(color:string,kind?:SurfaceKind)=>THREE.MeshStandardMaterial};

export function finishHouse(exterior:THREE.Group,surfaces:Materials){
 const details=new THREE.Group();details.name='Architectural exterior details';exterior.add(details);
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:string,kind:SurfaceKind='wood')=>{const o=new THREE.Mesh(softBox(w,h,d),surfaces.material(color,kind));o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;details.add(o);return o;};
 box(0,-.095,0,12.98,.19,8.48,'#c7c1b5','stone');
 // Individual slate courses are instanced: detailed roof edges without hundreds of draw calls.
 const geometry=softBox(.735,.025,.59),dummy=new THREE.Object3D();const colors=['#435263','#475769','#4b5a6b','#414f5f'];const batches=colors.map(color=>new THREE.InstancedMesh(geometry,surfaces.material(color,'stone'),80));const counts=[0,0,0,0];
 for(const side of [-1,1])for(let row=0;row<10;row++)for(let column=0;column<16;column++){const batch=(row+column+(side>0?1:0))%4;dummy.position.set(side*(6.85-(row+.5)*.685),2.626+(row+.5)*.215,-4.5+(column+.5)*.5625);dummy.rotation.set(0,0,-side*Math.atan2(2.15,6.85));dummy.updateMatrix();batches[batch].setMatrixAt(counts[batch]++,dummy.matrix);}
 for(const batch of batches){batch.castShadow=batch.receiveShadow=true;batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();details.add(batch);}
 for(const x of [-6.85,6.85]){box(x,2.59,0,.11,.13,9.2,'#48545d','metal');box(x,1.3,4.12,.065,2.55,.065,'#48545d','metal');}
 for(const x of [-4.5,-2.7,2.7,4.5]){box(x,.83,4.34,1.55,.07,.2,'#f8f5e8');box(x,2.13,4.33,1.55,.065,.11,'#f8f5e8');}
 box(0,.16,4.95,2.25,.08,.45,'#beb6a8','stone');box(0,.08,5.22,2.45,.08,.4,'#c9c1b1','stone');
 for(let i=0;i<7;i++)box(0,-.0825,5.7+i*.51,1.67,.055,.45,i%2?'#c4bba9':'#d0c7b6','stone');
 return details;
}
