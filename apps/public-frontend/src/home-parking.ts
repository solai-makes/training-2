import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {softBox, type SurfaceKind} from './scene-realism.ts';
type Surfaces = {material:(color:string,kind?:SurfaceKind)=>THREE.MeshStandardMaterial};

/** Unbranded display car. The accessories around it are the catalog products. */
export function buildHomeParking(exterior:THREE.Group, surfaces:Surfaces) {
  const parking = new THREE.Group();parking.name='Paved parking court';exterior.add(parking);
  function box(parent:THREE.Group,x:number,y:number,z:number,w:number,h:number,d:number,color:string,kind:SurfaceKind='stone') {
    const mesh=new THREE.Mesh(softBox(w,h,d),surfaces.material(color,kind));
    mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  box(parking,4.8,-.135,7.15,5.7,.07,5.4,'#b6b6ac');
  // Concrete slabs, inset drainage and a continuous curb leave the entrance clear.
  for(let x=0;x<5;x++)for(let z=0;z<5;z++)box(parking,2.55+x*1.12,-.096,5.02+z*1.06,1.105,.012,1.043,(x+z)%3?'#c5c2b7':'#cecbc0');
  for(const x of [1.94,7.66])box(parking,x,-.076,7.15,.08,.12,5.5,'#d8d4c8');
  for(let i=0;i<23;i++)box(parking,2.14+i*.24,-.083,9.56,.12,.016,.16,'#626d73','metal');
  for(const x of [3.58,6.1])box(parking,x,-.076,7.34,.038,.008,4.1,'#f3eee0','matte');

  const car=new THREE.Group();car.name='Midnight blue touring car';car.userData.homeParking=true;
  car.position.set(4.85,-.085,7.12);parking.add(car);
  const paint=new THREE.MeshPhysicalMaterial({color:'#244d68',metalness:.72,roughness:.24,clearcoat:1,clearcoatRoughness:.12});
  const glazing=new THREE.MeshPhysicalMaterial({color:'#263a46',metalness:.25,roughness:.1,clearcoat:1,side:THREE.DoubleSide});
  const trim=surfaces.material('#202b34','matte'),chrome=surfaces.material('#b9c4c8','metal');
  const batches=new Map<THREE.Material,THREE.BufferGeometry[]>();
  function part(geometry:THREE.BufferGeometry,material:THREE.Material,position:[number,number,number],rotation:[number,number,number]=[0,0,0]) {
    const matrix=new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),new THREE.Vector3(1,1,1));
    // Rounded, extruded and hand-built panes must share the same vertex attributes.
    if(geometry.index){const source=geometry;geometry=source.toNonIndexed();source.dispose();}
    if(!geometry.getAttribute('normal'))geometry.computeVertexNormals();
    if(!geometry.getAttribute('uv'))geometry.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(geometry.getAttribute('position').count*2),2));
    geometry.applyMatrix4(matrix);const list=batches.get(material)??[];list.push(geometry);batches.set(material,list);
  }
  const detail=(x:number,y:number,z:number,w:number,h:number,d:number,material:THREE.Material,rotation:[number,number,number]=[0,0,0])=>part(softBox(w,h,d),material,[x,y,z],rotation);
  // Sculpted side profile includes open wheel arches instead of tires buried in a box.
  const shape=new THREE.Shape();shape.moveTo(-2.1,.4);shape.quadraticCurveTo(-2.22,.65,-2.03,.82);
  shape.lineTo(-1.3,.94);shape.lineTo(.75,.94);shape.quadraticCurveTo(1.9,.91,2.15,.65);shape.lineTo(2.15,.4);
  shape.lineTo(1.78,.4);shape.absarc(1.35,.4,.43,0,Math.PI,false);
  shape.lineTo(-.92,.4);shape.absarc(-1.35,.4,.43,0,Math.PI,false);shape.closePath();
  const body=new THREE.ExtrudeGeometry(shape,{depth:1.76,bevelEnabled:true,bevelThickness:.045,bevelSize:.045,bevelSegments:3,curveSegments:20});
  body.translate(0,0,-.88);body.rotateY(-Math.PI/2);part(body,paint,[0,0,0]);
  // A roof and proper pillars leave clear window openings; solid paint never intersects the glazing.
  detail(0,1.475,-.155,1.49,.065,1.22,paint);
  detail(0,.975,-.12,1.65,.035,2.55,trim);
  function pillar(from:[number,number,number],to:[number,number,number],radius:number,material:THREE.Material){
    const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),geometry=new THREE.CylinderGeometry(radius,radius,a.distanceTo(b),12);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize()));
    part(geometry,material,a.add(b).multiplyScalar(.5).toArray());
  }
  for(const side of [-1,1]){
    pillar([side*.72,1.46,.43],[side*.82,.985,1.04],.029,paint);
    pillar([side*.72,1.455,-.76],[side*.82,.985,-1.32],.035,paint);
    pillar([side*.785,1.44,-.11],[side*.8,.99,-.11],.027,trim);
  }
  function pane(points:[number,number,number][]) {
    const geometry=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));
    geometry.setIndex([0,1,2,0,2,3]);geometry.computeVertexNormals();part(geometry,glazing,[0,0,0]);
  }
  pane([[-.72,1.44,.43],[.72,1.44,.43],[.8,1.005,1.02],[-.8,1.005,1.02]]);
  pane([[.72,1.43,-.76],[-.72,1.43,-.76],[-.8,1.01,-1.3],[.8,1.01,-1.3]]);
  for(const side of [-1,1]) {
    const x=side*.79;
    const front:[[number,number,number],[number,number,number],[number,number,number],[number,number,number]]=[[x,1.035,.9],[x,1.425,.36],[x,1.425,-.08],[x,1.035,-.08]];
    const rear:[[number,number,number],[number,number,number],[number,number,number],[number,number,number]]=[[x,1.035,-.14],[x,1.425,-.14],[x,1.425,-.7],[x,1.035,-1.21]];
    pane(side>0?front:[...front].reverse());pane(side>0?rear:[...rear].reverse());
    detail(side*.94,.55,0,.065,.065,1.75,trim);
    detail(side*.912,.99,-.1,.018,.016,2.45,chrome);
    detail(side*.918,.68,-.13,.009,.43,.012,trim);
    for(const z of [.57,-.82])detail(side*.928,.84,z,.027,.028,.16,chrome);
    detail(side*1.01,1.025,.73,.23,.105,.19,paint,[0,side*.18,0]);
    detail(side*1.025,1.034,.672,.18,.066,.013,glazing);
    for(const z of [-1.35,1.35]) {
      const rubber=surfaces.material('#202329','matte');
      part(new THREE.TorusGeometry(.29,.092,12,48),rubber,[side*.92,.385,z],[0,Math.PI/2,0]);
      part(new THREE.CylinderGeometry(.235,.235,.16,40),trim,[side*.92,.385,z],[0,0,Math.PI/2]);
      part(new THREE.CylinderGeometry(.2,.2,.012,40),chrome,[side*1.012,.385,z],[0,0,Math.PI/2]);
      part(new THREE.CylinderGeometry(.14,.14,.016,32),trim,[side*1.024,.385,z],[0,0,Math.PI/2]);
      for(let i=0;i<5;i++){const a=i*Math.PI*2/5;detail(side*1.036,.385+Math.cos(a)*.12,z+Math.sin(a)*.12,.021,.18,.039,chrome,[a,0,0]);}
      part(new THREE.CylinderGeometry(.047,.047,.024,24),chrome,[side*1.05,.385,z],[0,0,Math.PI/2]);
    }
  }
  detail(0,.5,2.12,1.48,.095,.045,trim);detail(0,.49,-2.12,1.5,.12,.045,trim);
  for(let i=0;i<8;i++)detail(-.42+i*.12,.62,2.145,.056,.05,.012,trim);
  detail(0,.56,2.158,.33,.065,.014,chrome);
  for(const side of [-1,1]) {
    for(const [z,color]of [[2.18,'#eaf3ff'],[-2.16,'#e4504e']] as const){
      const material=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.16,roughness:.18});
      const lamp=new THREE.Mesh(softBox(.47,.044,.04),material);lamp.position.set(side*.58,.71,z);lamp.userData.practicalShade=true;lamp.userData.lightColor=color;car.add(lamp);
    }
    const light=new THREE.PointLight('#eaf3ff',0,3,2);light.position.set(side*.6,.71,2.23);light.userData.outdoorLight=true;car.add(light);
  }
  detail(0,.97,.27,.015,.011,.36,trim,[-.78,0,0]);
  for(const [material,geometries]of batches){const geometry=mergeGeometries(geometries,false);for(const source of geometries)source.dispose();if(geometry){const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=mesh.receiveShadow=true;car.add(mesh);}}
  return {parking,car};
}
