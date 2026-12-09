import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

export type SurfaceKind='wood'|'floor'|'fabric'|'plaster'|'stone'|'metal'|'ceramic'|'glass'|'matte'|'grass';
const woodColors=new Set(['ad906b','80694d','a78b65','987c5e','80694c','877052','bba17d','7c674e','b59d76','c8ae7e','bba481','ad8b5e','8b704d','a98a60','a48b56','8a7356','c3a770','b59965','9c7e57','b6916c','ad9673','ab9264','b4a68e']);
const metalColors=new Set(['7b8a96','c1c9ce','b6c7cf','c8d1d6','d9e0e4','ecf0ef','344760','3f506b']);
const fabricColors=new Set(['a0afc5','9cafcb','e9e3dc','dde5db','b6c8d6','71899d','657e93','8ba2b4','6682a3','5c7698','6682a3','6a86ab','c6bfa4','4c668b','526e94','c4bc9d','e3bd68','e6c27f','e4d9bb']);
export function surfaceKind(color:string):SurfaceKind{const c=color.replace('#','').toLowerCase();return woodColors.has(c)?'wood':metalColors.has(c)?'metal':fabricColors.has(c)?'fabric':['f3f3ed','f9f7ef','f6f6f0'].includes(c)?'ceramic':['91b3c9','a9c9e6'].includes(c)?'glass':'matte';}
/** A small deterministic height map; browser canvas, network assets and random runtime downloads are unnecessary. */
export function surfaceTexture(kind:SurfaceKind,size=128){
 const data=new Uint8Array(size*size*4);let seed=kind.split('').reduce((n,c)=>n+c.charCodeAt(0),719);
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const noise=random(),u=x/size,v=y/size;let value=230;
  if(kind==='wood'||kind==='floor'){const grain=Math.sin(u*120+Math.sin(v*17)*2+Math.sin(v*43)*.4);value=231+grain*12+(noise-.5)*9;if(kind==='floor'){const plank=Math.floor(v*6),offset=plank%2?.5:0;const joint=((u+offset)%1<.016)||v*6%1<.027;if(joint)value=158;}}
  else if(kind==='fabric')value=220+(x%3===0?14:0)+(y%3===0?9:0)+(noise-.5)*12;
  else if(kind==='stone'){const line=x%(size/4)<1||y%(size/4)<1;value=line?175:237+(noise-.5)*10;}
  else if(kind==='grass')value=205+(noise-.5)*60;
  else value=235+(noise-.5)*(kind==='plaster'?17:8);
  const i=(y*size+x)*4;data[i]=data[i+1]=data[i+2]=Math.max(0,Math.min(255,Math.round(value)));data[i+3]=255;
 }
 const texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.anisotropy=4;texture.needsUpdate=true;texture.userData.surfaceKind=kind;return texture;
}
export function createRoomMaterials(){
 const materials=new Map<string,THREE.MeshStandardMaterial>(),maps=new Map<SurfaceKind,THREE.DataTexture>();
 const map=(kind:SurfaceKind)=>{if(!maps.has(kind))maps.set(kind,surfaceTexture(kind));return maps.get(kind)!;};
 function material(color:string,kind:SurfaceKind=surfaceKind(color)){
  const key=color+':'+kind;if(materials.has(key))return materials.get(key)!;
  const roughness={wood:.45,floor:.58,fabric:.96,plaster:.93,stone:.37,metal:.23,ceramic:.19,glass:.08,matte:.65,grass:1}[kind];
  const m=new THREE.MeshPhysicalMaterial({color,roughness,metalness:kind==='metal'?.82:0,clearcoat:['wood','ceramic','stone'].includes(kind)?.16:0,clearcoatRoughness:.28,envMapIntensity:kind==='metal'?1.15:.7});
  if(['wood','floor','fabric','plaster','stone','grass'].includes(kind)){m.map=map(kind);m.bumpMap=map(kind);m.bumpScale=kind==='fabric'?.008:kind==='plaster'?.006:kind==='floor'?.018:.01;m.roughnessMap=map(kind);}
  if(kind==='glass'){m.transparent=true;m.opacity=.58;m.metalness=.18;m.depthWrite=false;}
  m.userData.surfaceKind=kind;materials.set(key,m);return m;
 }
 return {material};
}
export function softBox(width:number,height:number,depth:number){const radius=Math.min(.045,Math.min(width,height,depth)*.18);return new RoundedBoxGeometry(width,height,depth,2,radius);}

export function addOfficeChair(parent:THREE.Object3D,material:(color:string,kind?:SurfaceKind)=>THREE.MeshStandardMaterial){
 const chair=new THREE.Group();chair.name='Detailed office chair';parent.add(chair);
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:string,kind?:SurfaceKind)=>{const m=new THREE.Mesh(softBox(w,h,d),material(c,kind));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;chair.add(m);return m;};
 const cyl=(x:number,y:number,z:number,r:number,h:number,c:string)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,24),material(c,'metal'));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;chair.add(m);return m;};
 const seat=box(0,.57,0,.65,.12,.58,'#6682a3','fabric');seat.name='Seat cushion';const back=box(0,.94,.24,.62,.7,.105,'#5c7698','fabric');back.name='Padded back';back.rotation.x=-.09;
 for(const x of [-.34,.34]){box(x,.73,0,.065,.055,.43,'#263749');box(x,.63,.1,.035,.19,.04,'#7b8a96','metal');}
 cyl(0,.29,0,.035,.48,'#7b8a96').name='Seat support';cyl(0,.13,0,.055,.17,'#263749');
 for(let i=0;i<5;i++){const angle=i*Math.PI*2/5;const leg=box(Math.cos(angle)*.17,.09,Math.sin(angle)*.17,.35,.035,.045,'#7b8a96','metal');leg.rotation.y=-angle;const wheel=cyl(Math.cos(angle)*.33,.055,Math.sin(angle)*.33,.055,.045,'#263749');wheel.name='Caster wheel';wheel.rotation.set(0,-angle,Math.PI/2);}
 return chair;
}

export function addRoomLighting(scene:THREE.Scene,large=false){
 const sky=new THREE.HemisphereLight(0xfff8ee,0x71839a,.9);sky.name='realism-sky';scene.add(sky);
 const sun=new THREE.DirectionalLight(0xffe9c7,3.2);sun.name='realism-sun';sun.position.set(large?-5:-3,large?14:7,large?9:5);sun.castShadow=true;sun.shadow.mapSize.set(large?2048:1024,large?2048:1024);sun.shadow.normalBias=.015;sun.shadow.bias=-.00015;sun.shadow.radius=3;const extent=large?12:4;Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:.5,far:60});sun.shadow.camera.updateProjectionMatrix();scene.add(sun);
 const fill=new THREE.DirectionalLight(0xbad1ee,.65);fill.name='realism-fill';fill.position.set(-5,4,-6);scene.add(fill);
}

export function configureRoomRendering(renderer:THREE.WebGLRenderer,scene:THREE.Scene){
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 let environment:THREE.WebGLRenderTarget|undefined;
 const source=new RoomEnvironment();let generator:THREE.PMREMGenerator|undefined;try{generator=new THREE.PMREMGenerator(renderer);environment=generator.fromScene(source,.055);scene.environment=environment.texture;}catch{scene.environment=null;}finally{source.dispose();generator?.dispose();}
 scene.environmentIntensity=.6;
 function setNight(night:boolean){scene.environmentIntensity=night?.18:.6;renderer.toneMappingExposure=night?.95:1.05;const sky=scene.getObjectByName('realism-sky') as THREE.HemisphereLight,sun=scene.getObjectByName('realism-sun') as THREE.DirectionalLight,fill=scene.getObjectByName('realism-fill') as THREE.DirectionalLight;if(sky)sky.intensity=night?.3:.9;if(sun){sun.intensity=night?.28:3.2;sun.color.set(night?'#a9c5f1':'#ffe9c7');}if(fill)fill.intensity=night?.2:.65;
  scene.traverse(o=>{if(o instanceof THREE.PointLight&&o.userData.practical)o.intensity=night?1.6:.035;if(o instanceof THREE.Mesh&&o.userData.practicalShade&&o.material instanceof THREE.MeshStandardMaterial){o.material.emissive.set('#ffbe78');o.material.emissiveIntensity=night?.38:.025;}});
 }
 setNight(false);
 return {setNight,dispose:()=>{scene.environment=null;environment?.dispose();}};
}
export function disposeRoomTextures(scene:THREE.Scene){const textures=new Set<THREE.Texture>();scene.traverse(o=>{if(o instanceof THREE.Mesh){for(const m of Array.isArray(o.material)?o.material:[o.material])for(const value of Object.values(m))if(value instanceof THREE.Texture)textures.add(value);}});for(const texture of textures)texture.dispose();}

/** Full-height rear wall with a real window opening, plus low side walls for an unobstructed cutaway. */
export function dressHomeRoom(room:THREE.Group,id:string,materials:ReturnType<typeof createRoomMaterials>){
 const architecture=new THREE.Group();architecture.name='Window, trim and skirting';architecture.userData.surface='wall';architecture.userData.architecture=true;room.add(architecture);
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:string,kind:SurfaceKind='plaster')=>{const m=new THREE.Mesh(softBox(w,h,d),materials.material(color,kind));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;architecture.add(m);return m;};
 const center=id==='bathroom'?-.65:-.3,half=.65,left=center-half,right=center+half;
 for(const [x,width]of [[(-2.06+left)/2,left+2.06],[(right+2.06)/2,2.06-right]]){const m=box(x,1.21,-2.02,width,2.42,.10,'#e4e5df');m.userData.surface='wall';}
 for(const [y,height]of [[.48,.96],[2.265,.31]]){const m=box(center,y,-2.02,1.3,height,.10,'#e4e5df');m.userData.surface='wall';}
 for(const x of [left,right])box(x,1.53,-1.94,.055,1.14,.09,'#f9f7ef','wood');for(const y of [.98,2.08])box(center,y,-1.94,1.4,.055,.09,'#f9f7ef','wood');box(center,1.53,-1.91,.032,1.08,.035,'#f9f7ef','wood');box(center,.95,-1.89,1.48,.07,.25,'#ad906b','wood');
 const sky=new THREE.Mesh(new THREE.PlaneGeometry(1.29,1.08),new THREE.MeshBasicMaterial({color:'#c2d9e6'}));sky.position.set(center,1.53,-2.08);architecture.add(sky);
 const glass=new THREE.Mesh(new THREE.PlaneGeometry(1.28,1.07),materials.material('#91b3c9','glass'));glass.position.set(center,1.53,-1.935);architecture.add(glass);
 box(0,.09,-1.95,4.02,.12,.04,'#f9f7ef','wood');box(-1.95,.09,0,.04,.12,4.02,'#f9f7ef','wood');
 return architecture;
}
