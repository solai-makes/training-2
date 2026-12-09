import {selectionHalo} from './product-grounding.ts';
import {photographicRoom} from './scene-photography.ts';
import {styleFurniture} from './room-atmosphere.ts';
import {createRoomMaterials,softBox,addOfficeChair,addRoomLighting,configureRoomRendering,disposeRoomTextures} from './scene-realism.ts';
import {t,language} from '../../../packages/ui/src/language.ts';
import {watch} from 'vue';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
export const ROOM_PRODUCTS=['lamp','keyboard','headphones','pot','rug','clock','speaker','organizer'];
export function buildRoom(){
 const scene=new THREE.Scene();scene.background=new THREE.Color('#e7edf5');
 const targets:THREE.Group[]=[];const surfaces=createRoomMaterials();
 const material=(color:string)=>surfaces.material(color);
 function box(parent:THREE.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,color:string){const mesh=new THREE.Mesh(softBox(w,h,d),material(color));mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
 function cylinder(parent:THREE.Object3D,x:number,y:number,z:number,top:number,bottom:number,height:number,color:string){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(top,bottom,height,32),material(color));mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
 function product(key:string){const g=new THREE.Group();g.userData.product=key;scene.add(g);targets.push(g);return g;}
 box(scene,0,-.06,0,4.2,.12,3.2,'#bba481').material=surfaces.material('#bba481','floor');
 const back=box(scene,0,1.5,-1.58,4.2,3,.08,'#cbd6e5'),side=box(scene,-2.08,1.5,0,.08,3,3.2,'#dce4ee');
 back.material=surfaces.material('#cbd6e5','plaster');side.material=surfaces.material('#dce4ee','plaster');
 // Window and frame.
 box(scene,-1.23,1.95,-1.51,1.18,1.34,.04,'#a9c9e6');for(const x of [-1.83,-1.23,-.63])box(scene,x,1.95,-1.46,.045,1.4,.05,'#f9f7ef');for(const y of [1.27,1.95,2.63])box(scene,-1.23,y,-1.46,1.24,.045,.05,'#f9f7ef');
 box(scene,.2,.82,-.43,2.9,.12,1.05,'#ad8b5e');for(const x of [-1.1,1.5])for(const z of [-.8,-.06])box(scene,x,.38,z,.09,.76,.09,'#8b704d');
 box(scene,.23,1.41,-.67,1.02,.66,.07,'#202c40');box(scene,.23,1.41,-.626,.92,.55,.018,'#809db9');box(scene,.23,1.04,-.67,.07,.18,.07,'#25344d');box(scene,.23,.91,-.61,.42,.035,.25,'#25344d');
 const chair=addOfficeChair(scene,surfaces.material);chair.position.set(.25,0,.55);chair.scale.setScalar(.9);
 box(scene,.5,2.1,-1.35,1.8,.08,.38,'#a98a60');for(let i=0;i<3;i++)box(scene,.65+i*.16,2.32,-1.35,.12,.36-i*.03,.2,['#6888ae','#bd9e68','#9aafa6'][i]);
 const lamp=product('lamp');cylinder(lamp,-.87,1.23,-.38,.2,.2,.035,'#a48b56');cylinder(lamp,-.87,1.49,-.38,.025,.025,.5,'#a48b56');cylinder(lamp,-.87,1.81,-.38,.14,.32,.3,'#e3bd68').userData.practicalShade=true;
 const keyboard=product('keyboard');box(keyboard,.23,1.235,-.06,.92,.045,.28,'#d4deeb');for(let row=0;row<3;row++)for(let col=0;col<12;col++)box(keyboard,-.17+col*.072,1.264,-.14+row*.075,.057,.018,.055,'#f6f6f0');
 const headphones=product('headphones');cylinder(headphones,1.14,1.23,-.45,.15,.15,.025,'#3f506b');cylinder(headphones,1.14,1.43,-.45,.025,.025,.38,'#3f506b');const arch=new THREE.Mesh(new THREE.TorusGeometry(.17,.035,12,32,Math.PI),material('#23334c'));arch.position.set(1.14,1.62,-.45);headphones.add(arch);for(const dx of [-.17,.17])box(headphones,1.14+dx,1.59,-.45,.08,.19,.12,'#526e94');
 const pot=product('pot');cylinder(pot,1.67,.26,.5,.23,.16,.49,'#bd885f');cylinder(pot,1.67,.78,.5,.018,.018,.65,'#466b56');for(let i=0;i<5;i++){const leaf=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),material(i%2?'#75927d':'#5b7e6a'));leaf.scale.set(.22,.065,.10);leaf.position.set(1.67+(i%2?-.14:.14),.58+i*.12,.5);leaf.rotation.z=i%2?-.5:.5;pot.add(leaf);}
 const rug=product('rug');const mat=cylinder(rug,.38,.014,.45,.95,.95,.025,'#c4bc9d');mat.scale.set(1.5,1,.85);
 const clock=product('clock');const face=cylinder(clock,1.4,2.55,-1.49,.25,.25,.045,'#f2e9d6');face.rotation.x=Math.PI/2;box(clock,1.4,2.62,-1.45,.018,.15,.01,'#3e5871');const hand=box(clock,1.46,2.52,-1.445,.14,.018,.012,'#3e5871');hand.rotation.z=-.45;
 const speaker=product('speaker');box(speaker,-.18,2.32,-1.32,.3,.36,.22,'#8a7356');for(const y of [2.24,2.38]){const cone=cylinder(speaker,-.18,y,-1.19,.075,.075,.02,'#344962');cone.rotation.x=Math.PI/2;}
 const organizer=product('organizer');box(organizer,.78,1.25,-.07,.30,.10,.28,'#c3a770');for(const x of [.64,.78,.92])box(organizer,x,1.31,-.07,.018,.13,.27,'#b59965');
 for(const target of targets)if(['lamp','keyboard','headphones','organizer'].includes(target.userData.product))target.position.y=-.32;
 styleFurniture(scene as unknown as THREE.Group,'study-desk',surfaces).position.set(.2,-.053,-.43);
 addRoomLighting(scene);
 return {scene,targets,back,side};
}
export function roomProductKey(object:THREE.Object3D|null):string|null{while(object&&!object.userData.product)object=object.parent;return object&&ROOM_PRODUCTS.includes(object.userData.product)?object.userData.product:null;}
export function mountRoom3D(host:HTMLElement,onSelect:(key:string)=>void){
 const {scene,targets,back,side}=buildRoom();let renderer:THREE.WebGLRenderer;
 try{renderer=new THREE.WebGLRenderer({antialias:true});}catch(error){scene.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();});throw error;}
 const visuals=configureRoomRendering(renderer,scene);const photography=photographicRoom(scene,renderer);renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','3D room. Drag to rotate, pinch or scroll to zoom. Use the product buttons to select items.');host.append(renderer.domElement);
 const camera=new THREE.PerspectiveCamera(42,1,.1,50);camera.position.set(4,3.2,5);
 const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1,0);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=3.7;controls.maxDistance=9;controls.maxPolarAngle=Math.PI*.48;controls.minPolarAngle=.25;controls.autoRotateSpeed=.65;controls.minAzimuthAngle=-Infinity;controls.maxAzimuthAngle=Infinity;
 let active=true,visible=true;const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};const observer=new ResizeObserver(resize);observer.observe(host);resize();
 const visibility=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;});visibility.observe(host);
 const overlay=document.createElement('div');overlay.className='sr-3d-markers';overlay.setAttribute('aria-label','Select a product in the 3D room');host.append(overlay);
 const names=['Lamp','Keyboard','Headphones','Plant pot','Rug','Clock','Speaker','Organizer'];
 const anchors=[[-.87,1.66,-.38],[.23,1,-.06],[1.14,1.55,-.45],[1.67,.47,.5],[-.55,.05,.9],[1.4,2.55,-1.39],[-.18,2.35,-1.15],[.78,1.08,-.07]];
 let highlight:THREE.Mesh|undefined;
 const markers=targets.map((target,i)=>{const button=document.createElement('button');button.type='button';button.className='sr-3d-marker';button.textContent=String(i+1);button.title=t(names[i]);button.setAttribute('aria-label',t('Select '+names[i]));button.setAttribute('aria-pressed','false');button.onclick=()=>{setSelected(target.userData.product);onSelect(target.userData.product);};overlay.append(button);return {button,anchor:new THREE.Vector3(...anchors[i]),key:target.userData.product as string};});
 const stopLanguage=watch(language,()=>{markers.forEach((marker,i)=>{marker.button.title=t(names[i]);marker.button.setAttribute('aria-label',t('Select '+names[i]));});});
 function setSelected(key:string){const target=targets.find(t=>t.userData.product===key);if(!target)return;if(highlight){scene.remove(highlight);highlight.geometry.dispose();(highlight.material as THREE.Material).dispose();}highlight=selectionHalo(target);scene.add(highlight);for(const marker of markers)marker.button.setAttribute('aria-pressed',String(marker.key===key));}
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let down={x:0,y:0};const onDown=(e:PointerEvent)=>{down={x:e.clientX,y:e.clientY};};const onUp=(e:PointerEvent)=>{if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)return;const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,camera);const key=roomProductKey(ray.intersectObjects(targets.filter(target=>target.visible),true)[0]?.object??null);if(key){setSelected(key);onSelect(key);}};renderer.domElement.addEventListener('pointerdown',onDown);renderer.domElement.addEventListener('pointerup',onUp);
 const keydown=(e:KeyboardEvent)=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const offset=camera.position.clone().sub(controls.target);offset.applyAxisAngle(new THREE.Vector3(0,1,0),e.key==='ArrowLeft'?.15:-.15);camera.position.copy(controls.target).add(offset);}if(e.key==='Home')reset();};renderer.domElement.addEventListener('keydown',keydown);
 function turn(angle:number){const offset=camera.position.clone().sub(controls.target);offset.applyAxisAngle(new THREE.Vector3(0,1,0),angle);camera.position.copy(controls.target).add(offset);controls.update();}
 function reset(){camera.position.set(4,3.2,5);controls.target.set(0,1,0);controls.update();}
 for(const wall of [back,side]){const m=wall.material.clone();wall.material=m;m.transparent=true;}
 renderer.setAnimationLoop(()=>{if(!active||!visible||document.hidden)return;controls.update();photography.update(performance.now()/1000);(back.material as THREE.Material).opacity=camera.position.z<-.5?.08:1;(side.material as THREE.Material).opacity=camera.position.x<-2?.08:1;for(const marker of markers){const point=marker.anchor.clone().project(camera);marker.button.hidden=point.z< -1||point.z>1||Math.abs(point.x)>.97||Math.abs(point.y)>.95;marker.button.style.left=((point.x+1)*50)+'%';marker.button.style.top=((-point.y+1)*50)+'%';}renderer.render(scene,camera);});
 const sectorDecor=new THREE.Group();scene.add(sectorDecor);let sector='general';
 function decorate(mode:string){sector=mode;const materials=new Set<THREE.Material>();sectorDecor.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});for(const m of materials)m.dispose();sectorDecor.clear();
 const wallColor=mode==='gaming'?'#27304c':mode==='study'?'#e6dfce':'#cbd6e5';back.material.color.set(wallColor);side.material.color.set(mode==='gaming'?'#333753':mode==='study'?'#eee8dc':'#dce4ee');
 if(mode==='gaming'){for(const [x,color] of [[-.45,0x547aff],[.85,0xb76eff]] as const){const led=new THREE.Mesh(new THREE.BoxGeometry(.95,.025,.025),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:2}));led.position.set(x,.895,-.98);sectorDecor.add(led);}const glow=new THREE.PointLight(0x735dff,2,4);glow.position.set(.3,1.28,-1);sectorDecor.add(glow);}
 if(mode==='study'){for(let i=0;i<3;i++){const book=new THREE.Mesh(new THREE.BoxGeometry(.25,.035,.32),new THREE.MeshStandardMaterial({color:['#c6a56c','#9eb2a6','#e0d7bc'][i]}));book.position.set(-1.45,.05+i*.035,.7);sectorDecor.add(book);}}
 }
 const lampGlow=new THREE.PointLight(0xffcc88,0,3);lampGlow.position.set(-.87,1.35,-.38);lampGlow.userData.practical=true;scene.add(lampGlow);
 return {reset,turn,setSelected,setSector:decorate,capture:()=>{renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png');},setMood:(night:boolean)=>{scene.background=new THREE.Color(night?(sector==='gaming'?'#10152b':'#142036'):(sector==='study'?'#eee8dc':'#e7edf5'));visuals.setNight(night);},setIncluded:(keys:string[])=>{for(const target of targets)target.visible=keys.includes(target.userData.product);for(const marker of markers)marker.button.style.display=keys.includes(marker.key)?'':'none';if(highlight)highlight.visible=false;},setActive:(value:boolean)=>{active=value;if(value)resize();},setRotation:(value:boolean)=>{controls.autoRotate=value;},dispose:()=>{stopLanguage();renderer.setAnimationLoop(null);observer.disconnect();visibility.disconnect();controls.dispose();renderer.domElement.removeEventListener('pointerdown',onDown);renderer.domElement.removeEventListener('pointerup',onUp);renderer.domElement.removeEventListener('keydown',keydown);if(highlight){highlight.geometry.dispose();(highlight.material as THREE.Material).dispose();}const materials=new Set<THREE.Material>();scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});photography.dispose();disposeRoomTextures(scene);for(const m of materials)m.dispose();visuals.dispose();overlay.remove();renderer.dispose();renderer.domElement.remove();}};
}
