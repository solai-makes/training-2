import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {SurfaceKind} from './scene-realism.ts';

type Materials={material:(color:string,kind?:SurfaceKind)=>THREE.MeshStandardMaterial};

/** Hand-built furniture with upholstery seams, real joinery and soft cloth folds. */
export function detailedFurniture(kind:string,key:string,surfaces:Materials):THREE.Group|null{
 const group=new THREE.Group();group.name='Crafted '+kind;
 const material=surfaces.material;
 function mesh(geometry:THREE.BufferGeometry,x:number,y:number,z:number,color:string,surface:SurfaceKind){const object=new THREE.Mesh(geometry,material(color,surface));object.position.set(x,y,z);object.castShadow=object.receiveShadow=true;group.add(object);return object;}
 function box(x:number,y:number,z:number,w:number,h:number,d:number,color:string,surface:SurfaceKind='wood',radius=.012){return mesh(new RoundedBoxGeometry(w,h,d,4,Math.min(radius,Math.min(w,h,d)*.4)),x,y,z,color,surface);}
 function cylinder(x:number,y:number,z:number,r:number,h:number,color:string,surface:SurfaceKind='metal',bottom=r){return mesh(new THREE.CylinderGeometry(r,bottom,h,32),x,y,z,color,surface);}
 function pipe(x:number,y:number,z:number,w:number,d:number,color:string){const points:THREE.Vector3[]=[];const r=Math.min(.07,w*.12,d*.12);for(let corner=0;corner<4;corner++){const angle=corner*Math.PI/2;const cx=(corner===0||corner===3?1:-1)*(w/2-r),cz=(corner<2?1:-1)*(d/2-r);for(let i=0;i<=8;i++){const a=angle+i*Math.PI/16;points.push(new THREE.Vector3(cx+Math.cos(a)*r,0,cz+Math.sin(a)*r));}}const curve=new THREE.CatmullRomCurve3(points,true);return mesh(new THREE.TubeGeometry(curve,64,.0025,5,true),x,y,z,color,'fabric');}
 function cushion(x:number,y:number,z:number,w:number,h:number,d:number,color:string){const object=box(x,y,z,w,h,d,color,'fabric',.12);pipe(x,y+h*.32,z,w*.94,d*.94,color);return object;}
 function pillow(x:number,y:number,z:number,w:number,h:number,color:string,tilt:number,depth=.14){const object=cushion(x,y,z,w,h,depth,color);object.rotation.set(.12,0,tilt);return object;}
 if(kind==='sofa'){
  for(const x of [-.87,.87])for(const z of [-.28,.28])cylinder(x,.105,z,.034,.21,'#80694d','wood',.025);
  box(0,.27,0,2.13,.22,.85,'#71899d','fabric',.06);
  for(const x of [-.7,0,.7]){const back=cushion(x,.78,-.28,.69,.48,.2,'#657e93');back.rotation.x=.08;cushion(x,.49,.055,.67,.18,.68,'#8ba2b4');}
  for(const x of [-1.02,1.02])cushion(x,.53,0,.19,.5,.85,'#71899d');
  pillow(-.75,.73,.01,.38,.36,'#d5c7b2',-.18);pillow(.76,.73,-.01,.36,.39,'#6c7b6b',.21);
 }else if(kind==='mattress'){
  cushion(0,.1,0,1.43,.2,1.9,'#f3f3ed');pipe(0,.055,0,1.42,1.88,'#e4ded2');
 }else if(kind==='bedding'){
  const geometry=new THREE.PlaneGeometry(1.54,1.47,42,42);geometry.rotateX(-Math.PI/2);const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);const edge=Math.max(0,(Math.abs(x)-.64)/.13);const folds=Math.sin(x*23+z*4)*.005+Math.sin(z*31+x*8)*.003;const wrinkle=Math.exp(-Math.pow((z+.57)*13,2))*.035; p.setY(i,.055+folds+wrinkle-edge*edge*.11);}
  geometry.computeVertexNormals();const duvet=mesh(geometry,0,.025,.24,'#9cafcb','fabric');duvet.material=duvet.material.clone();duvet.material.side=THREE.DoubleSide;
  const folded=cushion(0,.084,.68,1.45,.055,.22,'#b2bdcb');folded.rotation.z=.006;
  for(const x of [-.35,.35])pillow(x,.115,-.64,.58,.12,'#e9e3dc',x>0?-.025:.018,.36);
 }else if(kind==='pillows'){
  for(const x of [-.25,.25])pillow(x,.07,0,.45,.14,'#f3f3ed',x>0?.02:-.015,.32);
 }else if(kind==='table'){
  const coffee=key==='coffee',width=coffee?1.1:.68,depth=coffee?.63:.55,height=coffee?.41:.47;
  box(0,height,0,width,.055,depth,'#ad906b','wood',.022);
  for(const x of [-1,1])for(const z of [-1,1]){const leg=box(x*(width*.4),height/2-.02,z*(depth*.38),.045,height-.04,.045,'#877052');leg.rotation.z=-x*.035;}
  if(!coffee){box(0,height*.58,0,width*.86,.15,depth*.87,'#ad906b');box(0,height*.59,depth*.46,width*.82,.13,.025,'#bba17d');cylinder(0,height*.59,depth*.49,.018,.025,'#7b8a96').rotation.x=Math.PI/2;}
 }else if(kind==='rug'){
  const geometry=new THREE.CylinderGeometry(1,1,.017,96);const rug=mesh(geometry,0,.011,0,'#c6bfa4','fabric');rug.scale.set(1.35,1,.82);
  for(const scale of [.94,.97]){const trim=new THREE.Mesh(new THREE.TorusGeometry(scale,.005,5,96),material('#b8af93','fabric'));trim.rotation.x=Math.PI/2;trim.scale.set(1.35,.82,1);trim.position.y=.022;trim.castShadow=false;group.add(trim);}
 }else if(kind==='cabinet'){
  const kitchen=key==='cabinets',w=kitchen?2.45:1.8;box(0,.075,-.025,w-.15,.15,.48,'#80694d');box(0,.46,0,w,.78,.59,'#ad906b');
  const count=kitchen?4:3;for(let i=0;i<count;i++){const x=(i-(count-1)/2)*(w/count);box(x,.47,.306,w/count-.012,.68,.035,'#ad906b');box(x+(w/count)*.31,.51,.337,.025,.19,.025,'#7b8a96','metal');}
  box(0,.88,0,w+.05,.06,.67,kitchen?'#dfdcd3':'#ad906b',kitchen?'stone':'wood',.015);
 }else if(kind==='basin'){
  box(0,.39,0,.7,.78,.5,'#ad906b');for(const x of [-.17,.17])box(x,.4,.26,.33,.71,.025,'#ad906b');box(0,.8,0,.75,.045,.55,'#e0dcd3','stone');
  const profile=[[0,.016],[.18,.016],[.3,.08],[.32,.17],[.30,.18],[.27,.09],[.16,.04],[0,.04]].map(([x,y])=>new THREE.Vector2(x,y));const bowl=mesh(new THREE.LatheGeometry(profile,48),0,.82,.02,'#f3f3ed','ceramic');bowl.scale.z=.73;
  cylinder(0,.95,-.21,.016,.27,'#7b8a96');box(0,1.08,-.14,.032,.032,.16,'#7b8a96','metal');cylinder(0,.865,.025,.025,.005,'#7b8a96');
 }else if(kind==='pot'||kind==='pan'){
  const pan=kind==='pan',r=pan?.22:.18,h=pan?.08:.25;const profile=[[0,.012],[r*.83,.012],[r,h],[r-.012,h],[r*.82,.025],[0,.025]].map(([x,y])=>new THREE.Vector2(x,y));mesh(new THREE.LatheGeometry(profile,48),0,0,0,pan?'#263749':'#7b8a96',pan?'matte':'metal');
  if(pan)box(.36,.065,0,.34,.042,.067,'#3b3935','matte');else{for(const x of [-.22,.22])box(x,.19,0,.1,.025,.07,'#263749','matte');const lid=cylinder(0,.265,0,.182,.02,'#b6c7cf');lid.material=material('#b6c7cf','metal');cylinder(0,.292,0,.03,.035,'#263749','matte');}
 }else return null;
 return group;
}
