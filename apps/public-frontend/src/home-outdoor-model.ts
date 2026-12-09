import * as THREE from 'three';
import {extraOutdoorProduct} from './home-outdoor-products.ts';
import {buildHomeParking} from './home-parking.ts';
import {softBox,type SurfaceKind} from './scene-realism.ts';
import {HOME_OUTDOOR_ITEMS,type OutdoorKey} from '../../../packages/api-contracts/src/home-outdoor.ts';
type Materials={material:(color:string,kind?:SurfaceKind)=>THREE.MeshStandardMaterial};

export function buildOutdoorGarden(exterior:THREE.Group,surfaces:Materials){
 const products=new Map<OutdoorKey,THREE.Group[]>();
 function model(key:OutdoorKey){const g=extraOutdoorProduct(key,surfaces)??new THREE.Group();g.userData.homeProduct=key;g.userData.outdoor=true;g.name=HOME_OUTDOOR_ITEMS.find(i=>i.key===key)!.name;
  const mesh=(geometry:THREE.BufferGeometry,x:number,y:number,z:number,color:string,kind:SurfaceKind='matte',finish=false)=>{const m=surfaces.material(color,kind).clone(),o=new THREE.Mesh(geometry,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;o.userData.productFinish=finish;g.add(o);return o;};
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:string,k:SurfaceKind='wood',f=false)=>mesh(softBox(w,h,d),x,y,z,c,k,f);
  const cylinder=(x:number,y:number,z:number,r:number,h:number,c:string,k:SurfaceKind='metal',f=false,b=r)=>mesh(new THREE.CylinderGeometry(r,b,h,32),x,y,z,c,k,f);
  function ball(x:number,y:number,z:number,sx:number,sy:number,sz:number,c:string,k:SurfaceKind='matte',f=false){const o=mesh(new THREE.SphereGeometry(1,18,12),x,y,z,c,k,f);o.scale.set(sx,sy,sz);return o;}
  function pipe(points:number[][],r:number,c:string){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p as [number,number,number]))),24,r,10,false),0,0,0,c,'metal');}
  if(key==='porch-light'){
   box(0,0,-.02,.13,.3,.12,'#344760','metal',true);const shade=box(0,0,.055,.075,.2,.025,'#f9f7ef','ceramic');shade.userData.practicalShade=true;
   for(const y of [-.118,.118])box(0,y,.04,.135,.025,.125,'#344760','metal',true);const light=new THREE.PointLight('#ffc995',.035,2,2);light.position.set(0,0,.23);light.userData.practical=light.userData.outdoorLight=true;g.add(light);
  }else if(key==='porch-planter'){
   g.userData.referencePlant=true;const pot=cylinder(0,.21,0,.24,.42,'#b6916c','ceramic',true,.17);cylinder(0,.423,0,.22,.01,'#665443','matte');for(let i=0;i<7;i++){const a=i*2.4;const leaf=ball(Math.cos(a)*.13,.55+i*.075,Math.sin(a)*.13,.2,.035,.095,i%2?'#6f8c64':'#597c53');leaf.rotation.y=-a;}cylinder(0,.64,0,.013,.65,'#557b59','wood');
  }else if(key==='garden-bench'){
   for(let i=0;i<5;i++)box(0,.44,-.22+i*.105,1.5,.035,.085,'#ad906b','wood',true);
   for(let i=0;i<4;i++)box(0,.61+i*.09,-.264,1.5,.069,.025,'#ad906b','wood',true);
   for(const x of [-.62,.62]){for(const z of [-.19,.19])box(x,.21,z,.055,.42,.055,'#344760','metal');box(x,.59,-.264,.044,.48,.044,'#344760','metal');box(x,.39,0,.045,.045,.44,'#344760','metal');box(x,.65,.02,.065,.032,.45,'#ad906b','wood',true);}
  }else if(key==='path-light'){
   cylinder(0,.22,0,.018,.44,'#344760','metal',true);cylinder(0,.405,0,.071,.035,'#344760','metal',true);const shade=cylinder(0,.46,0,.055,.08,'#f9f7ef','ceramic');shade.userData.practicalShade=true;cylinder(0,.51,0,.078,.024,'#344760','metal',true);box(0,.525,0,.095,.006,.095,'#253d57','glass');
   const light=new THREE.PointLight('#ffd19a',.035,1.5,2);light.position.set(0,.46,0);light.userData.practical=light.userData.outdoorLight=true;g.add(light);
  }else if(key==='flower-bed'){
   box(0,.18,0,1,.36,.44,'#ad906b','wood',true);box(0,.369,0,.95,.012,.385,'#5c4e3b','matte');for(const z of [-.227,.227])for(const y of [.08,.2,.32])box(0,y,z,1.02,.065,.025,'#bba17d','wood',true);
   for(let i=0;i<7;i++){const x=-.37+i*.125,z=i%2?.1:-.09,h=.49+(i%3)*.045;cylinder(x,(.37+h)/2,z,.004,h-.37,'#668455','wood');for(const side of [-1,1]){const leaf=ball(x+side*.035,h-.05,z,.045,.012,.021,'#6e8c59');leaf.rotation.z=side*.4;}const color=['#e0c87c','#bf8c93','#c0b0d6'][i%3];for(let p=0;p<6;p++){const a=p*Math.PI/3;ball(x+Math.cos(a)*.023,h,z+Math.sin(a)*.023,.022,.012,.022,color);}ball(x,h+.008,z,.012,.01,.012,'#b89a53');}
  }else if(key==='watering-can'){
   const profile=[[0,0],[.13,0],[.155,.03],[.14,.25],[.12,.28],[.102,.28],[.12,.24],[.135,.035],[0,.02]].map(p=>new THREE.Vector2(...p as [number,number]));mesh(new THREE.LatheGeometry(profile,40),0,0,0,'#7b9681','metal',true);
   pipe([[.105,.06,0],[.2,.15,0],[.31,.24,0],[.38,.25,0]],.017,'#7b8a96');const rose=cylinder(.385,.25,0,.036,.015,'#7b8a96');rose.rotation.z=-Math.PI/2;pipe([[-.12,.23,0],[-.22,.29,0],[-.24,.13,0],[-.13,.07,0]],.012,'#7b8a96');
  }
  return g;
 }
 const placements:Record<OutdoorKey,number[][]>={
  'porch-light':[[-.84,1.81,4.32],[.84,1.81,4.32]],'porch-planter':[[-1.65,-.19,4.75],[1.65,-.19,4.75]],
  'garden-bench':[[-4.35,-.105,5.35]],'path-light':[[-6.15,-.105,5.15],[-2.45,-.105,5.15],[-6.15,-.105,7.45],[-2.45,-.105,7.45]],'flower-bed':[[-5.75,-.105,6.25],[-2.85,-.105,6.85]],'watering-can':[[-4.75,-.105,6.32]],
  'garage-charger':[[6.9,-.085,5.3]],'garage-cabinet':[[2.7,-.085,5.05]],'car-care-kit':[[2.7,-.085,7.65]],'wheel-stop':[[4.21,-.085,8.98],[5.49,-.085,8.98]],
  'patio-chair':[[-1.05,-.06,-6.25],[1.05,-.06,-6.25]],'patio-table':[[0,-.06,-6.25]],'garden-grill':[[-2.85,-.085,-6.6]],'patio-rug':[[0,-.085,-6.25]],
  'hose-reel':[[7.3,-.085,1.3]],'recycling-bin':[[7.3,-.085,-1.8],[7.3,-.085,-.95]]};
 for(const item of HOME_OUTDOOR_ITEMS){const instances=placements[item.key].map((pose,index)=>{const product=model(item.key);product.position.set(...pose as [number,number,number]);product.userData.outdoorInstance=index;product.userData.outdoorZone=item.zone;if(item.key==='patio-chair')product.rotation.y=index===0?Math.PI/2:-Math.PI/2;if(item.zone==='side')product.rotation.y=Math.PI/2;exterior.add(product);return product;});products.set(item.key,instances);}
 const garden=new THREE.Group();garden.name='Small front garden';exterior.add(garden);const pad=new THREE.Mesh(softBox(4.5,.07,3.35),surfaces.material('#a0b195','grass'));pad.position.set(-4.3,-.14,6.25);pad.receiveShadow=true;garden.add(pad);
 for(const z of [4.58,7.92]){const edge=new THREE.Mesh(softBox(4.5,.08,.075),surfaces.material('#c5bda9','stone'));edge.position.set(-4.3,-.12,z);edge.castShadow=edge.receiveShadow=true;garden.add(edge);}
 for(const x of [-6.54,-2.06]){const edge=new THREE.Mesh(softBox(.075,.08,3.35),surfaces.material('#c5bda9','stone'));edge.position.set(x,-.12,6.25);edge.castShadow=edge.receiveShadow=true;garden.add(edge);}
 const {parking,car}=buildHomeParking(exterior,surfaces);
 const patio=new THREE.Group();patio.name='Backyard terrace and side passage';exterior.add(patio);
 const slab=(x:number,y:number,z:number,w:number,h:number,d:number,color:string)=>{const m=new THREE.Mesh(softBox(w,h,d),surfaces.material(color,'stone'));m.position.set(x,y,z);m.receiveShadow=m.castShadow=true;patio.add(m);return m;};
 slab(-.6,-.14,-6.2,8.4,.07,3.35,'#b7b3a7');
 for(let x=0;x<8;x++)for(let z=0;z<3;z++)slab(-4.25+x*1.04,-.098,-7.24+z*1.04,1.025,.013,1.025,(x+z)%2?'#c5c0b2':'#cec8ba');
 slab(7.3,-.14,0,1.55,.07,7.7,'#b7b3a7');
 for(let z=0;z<9;z++)slab(7.3,-.098,-3.4+z*.85,1.5,.013,.83,z%2?'#c5c0b2':'#cec8ba');
 // Rear patio doors and side windows make these elevations feel like part of the same home.
 function windowFrame(x:number,y:number,z:number,w:number,h:number,rotation:number){
  const frame=new THREE.Group();frame.position.set(x,y,z);frame.rotation.y=rotation;patio.add(frame);
  const part=(px:number,py:number,pz:number,bw:number,bh:number,bd:number,c:string,k:SurfaceKind='wood')=>{const o=new THREE.Mesh(softBox(bw,bh,bd),surfaces.material(c,k));o.position.set(px,py,pz);o.castShadow=o.receiveShadow=true;frame.add(o);};
  part(0,0,.015,w,h,.055,'#536c7a','glass');
  for(const px of [-w/2,0,w/2])part(px,0,.055,.045,h+.08,.07,'#e5e3d9');
  for(const py of [-h/2,h/2])part(0,py,.055,w+.09,.055,.07,'#e5e3d9');
  if(h>1.8)for(const px of [-.065,.065])part(px,0,.101,.018,.17,.028,'#657a84','metal');
 }
 windowFrame(0,1.08,-4.245,2.15,2.08,Math.PI);
 for(const x of [-3.6,3.6])windowFrame(x,1.5,-4.245,1.5,1.1,Math.PI);
 for(const z of [-2.5,1.1])windowFrame(6.49,1.55,z,1.3,1.05,Math.PI/2);
 slab(0,-.045,-4.48,2.4,.12,.48,'#c9c1b1');
 // Background planting and low fencing frame the terrace without blocking the tour.
 for(let x=0;x<14;x++)slab(-6.3+x*.94,.32,-7.84,.045,.85,.045,'#b4a58c');
 for(const y of [.21,.51])slab(-.19,y,-7.84,12.9,.055,.045,'#b4a58c');
 let included=new Set<string>(HOME_OUTDOOR_ITEMS.map(i=>i.key));
 function setIncluded(keys:string[]){included=new Set(keys);for(const [key,instances]of products)for(const instance of instances)instance.visible=included.has(key);}
 function showAll(){for(const child of exterior.children)child.visible=true;setIncluded([...included]);}
 function isolate(key:string,index=0){showAll();const target=products.get(key as OutdoorKey)?.[index];if(!target)return false;for(const child of exterior.children)child.visible=child===target;return true;}
 function setLights(value:boolean){exterior.traverse(o=>{if(o instanceof THREE.PointLight&&o.userData.outdoorLight)o.intensity=value?1.6:0;if(o instanceof THREE.Mesh&&o.userData.practicalShade){const m=o.material as THREE.MeshStandardMaterial;m.emissive.set(o.userData.lightColor??'#ffbe78');m.emissiveIntensity=value?.38:0;}});}
 return {products,garden,parking,car,patio,setIncluded,showAll,isolate,setLights};
}
