import * as THREE from 'three';
import {softBox,type SurfaceKind} from './scene-realism.ts';
type Surfaces={material:(color:string,kind?:SurfaceKind)=>THREE.MeshStandardMaterial};

/** Small details belong to their product, so removing a product also removes its styling. */
export function styleFurniture(parent:THREE.Group,key:string,surfaces:Surfaces){
 const decor=new THREE.Group();decor.name='Interior styling';parent.add(decor);
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:string,kind:SurfaceKind='matte')=>{const o=new THREE.Mesh(softBox(w,h,d),surfaces.material(c,kind));o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;decor.add(o);return o;};
 const cylinder=(x:number,y:number,z:number,r:number,h:number,c:string)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,28),surfaces.material(c,'ceramic'));o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;decor.add(o);return o;};
 const book=(x:number,y:number,z:number,w:number,d:number,c:string,a=0)=>{const cover=box(x,y,z,w,.024,d,c);cover.rotation.y=a;box(x,y+.002,z,w-.012,.016,d-.012,'#e4dfd3');};
 if(key==='coffee'){book(-.16,.458,.04,.25,.32,'#6c7b6b',.08);book(-.15,.486,.045,.23,.3,'#b69c7b',-.04);cylinder(.28,.452,-.09,.075,.035,'#ddd5c7');cylinder(.28,.497,-.09,.052,.075,'#c7baa2');cylinder(.28,.536,-.09,.044,.003,'#3e2d23');}
 if(key==='study-desk'){box(-.42,.938,.01,.4,.012,.28,'#46595b');for(let i=0;i<3;i++)box(-.39+i*.045,.947,.02,.02,.003,.17,'#d9d5ca');cylinder(-.87,.985,.1,.052,.1,'#e0d7c8');cylinder(-.87,1.036,.1,.044,.004,'#3e2d23');}
 if(key==='bedside'){book(.05,.526,.025,.22,.26,'#526969',.08);}
 if(key==='cabinets'){box(.81,.918,.03,.33,.013,.24,'#c8ae7e','wood');for(const [x,z]of [[.78,.03],[.88,.06],[.81,-.02]]){const fruit=new THREE.Mesh(new THREE.SphereGeometry(.042,20,12),surfaces.material('#bf8150','matte'));fruit.position.set(x,.961,z);fruit.castShadow=true;decor.add(fruit);}}
 if(key==='entry-bench'){box(-.43,.567,.03,.29,.026,.29,'#e1d8c8','fabric');box(-.44,.589,.02,.27,.019,.25,'#d4ccbb','fabric');}
 if(!decor.children.length)parent.remove(decor);else decor.traverse(o=>{o.userData.styling=true;});
 return decor;
}

export function addCurtains(architecture:THREE.Group,center:number,surfaces:Surfaces){
 for(const sign of [-1,1]){const geometry=new THREE.PlaneGeometry(.29,1.28,20,20);const p=geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,Math.sin((x+.145)*Math.PI*8/.29)*.022+.01*Math.cos(y*4));}geometry.computeVertexNormals();const material=surfaces.material('#e6e0d4','fabric').clone();material.side=THREE.DoubleSide;material.roughness=1;const curtain=new THREE.Mesh(geometry,material);curtain.name='Linen curtain';curtain.userData.breeze=true;curtain.userData.restPositions=Float32Array.from(p.array);curtain.position.set(center+sign*.71,1.53,-1.82);curtain.castShadow=curtain.receiveShadow=true;architecture.add(curtain);}
 const rail=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,1.85,20),surfaces.material('#877052','wood'));rail.rotation.z=Math.PI/2;rail.position.set(center,2.21,-1.81);architecture.add(rail);
}
