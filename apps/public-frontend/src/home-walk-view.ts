import * as THREE from 'three';
import {HOME_ROOMS,type HomeRoomId} from '../../../packages/api-contracts/src/home-catalog.ts';
import {homeSelection} from './home3d-model.ts';
import {buildWalkScene,type WalkSceneOptions} from './home-walk-scene.ts';
import {bindWalkInput,type WalkAction} from './home-walk-input.ts';
import {moveWalk,walkDisplacement,walkSpawn,type WalkObstacle} from './home-walk-motion.ts';
import {configureRoomRendering,disposeRoomTextures} from './scene-realism.ts';
import {photographicRoom} from './scene-photography.ts';
import {selectionHalo} from './product-grounding.ts';

export function mountHomeWalk(host:HTMLElement,options:WalkSceneOptions & {room:HomeRoomId;night:boolean;onRoom:(id:HomeRoomId)=>void;onPick:(key:string)=>void;onBlocked:()=>void;onError:()=>void}){
  const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const home=buildWalkScene(options),{scene}=home,canvas=renderer.domElement;
  canvas.tabIndex=0;canvas.className='home-walk-canvas';canvas.setAttribute('aria-describedby','home-walk-help');host.append(canvas);
  const visuals=configureRoomRendering(renderer,scene),camera=new THREE.PerspectiveCamera(65,1,.06,80);
  let yaw=0,pitch=-.08,room=options.room,obstacles:WalkObstacle[]=home.obstacles(),last=performance.now(),dead=false,halo:THREE.Mesh|undefined;
  const ray=new THREE.Raycaster(),point=new THREE.Vector2();
  function visible(object:THREE.Object3D){for(let node:THREE.Object3D|null=object;node;node=node.parent)if(!node.visible)return false;return true;}
  function look(){camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld(true);}
  function clearHalo(){if(!halo)return;scene.remove(halo);halo.geometry.dispose();for(const material of Array.isArray(halo.material)?halo.material:[halo.material])material.dispose();halo=undefined;}
  function select(key:string){clearHalo();const candidates=[...(home.rooms.get(room)?.children??[]),...[...home.rooms.values()].flatMap(group=>group.children)];const item=candidates.find(child=>child.visible&&child.userData.homeProduct===key);if(item){halo=selectionHalo(item);halo.raycast=()=>{};scene.add(halo);}}
  function pick(x?:number,y?:number){const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;point.set(x===undefined?0:(x-rect.left)/rect.width*2-1,y===undefined?0:-(y-rect.top)/rect.height*2+1);ray.setFromCamera(point,camera);
    const hit=ray.intersectObjects([home.architecture,...home.rooms.values()],true).find(hit=>visible(hit.object));if(!hit||hit.distance>5)return;
    const selected=homeSelection(hit.object);if(selected.product){select(selected.product);options.onPick(selected.product);}
  }
  const input=bindWalkInput(canvas,{look:(x,y)=>{yaw-=x*.004;pitch=THREE.MathUtils.clamp(pitch-y*.003,-1.05,1.05);look();},pick,reset:()=>go(room)});
  function go(id:HomeRoomId){input.clear();obstacles=home.obstacles();const area=home.areas.find(a=>a.id===id);if(!area)return false;const spawn=walkSpawn(area,home.areas,obstacles);if(!spawn){options.onBlocked();return false;}room=id;camera.position.set(spawn.x,1.6,spawn.z);yaw=0;pitch=-.08;look();options.onRoom(room);canvas.focus({preventScroll:true});return true;}
  function step(action:WalkAction,seconds=.15){
    if(action==='turnLeft'||action==='turnRight'){yaw+=(action==='turnLeft'?1:-1)*seconds*1.6;look();return;}
    const vector=walkDisplacement(action==='forward'?1:action==='back'?-1:0,action==='right'?1:action==='left'?-1:0,yaw,Math.min(seconds,.05));
    advance(vector.x,vector.z);
  }
  function advance(dx:number,dz:number){const next=moveWalk(camera.position,dx,dz,home.areas,obstacles);camera.position.x=next.x;camera.position.z=next.z;const area=home.areas.find(a=>next.x>=a.minX&&next.x<=a.maxX&&next.z>=a.minZ&&next.z<=a.maxZ);if(area&&room!==area.id){room=area.id as HomeRoomId;options.onRoom(room);}}
  const photography=photographicRoom(scene,renderer,model=>{
    const parents:THREE.Object3D[]=[];scene.traverse(node=>{if(node.userData.homeProduct==='plant')parents.push(node);});
    for(const parent of parents){for(const child of parent.children)child.visible=false;const clone=model.clone(true);parent.add(clone);const finish=options.finishes?.plant;clone.traverse(node=>{if(node instanceof THREE.Mesh&&node.userData.productFinish&&finish){node.material=(node.material as THREE.MeshStandardMaterial).clone();node.material.color.set(finish);}});}
    obstacles=home.obstacles();
  });
  function night(value:boolean){scene.background=new THREE.Color(value?'#151e2a':'#d6e4eb');visuals.setNight(value);}
  night(options.night);
  const resize=()=>{const width=host.clientWidth,height=host.clientHeight;if(!width||!height)return;renderer.setSize(width,height);camera.aspect=width/height;camera.updateProjectionMatrix();};
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  const contextLost=(event:Event)=>{event.preventDefault();input.clear();options.onError();};canvas.addEventListener('webglcontextlost',contextLost);
  if(!go(options.room))for(const candidate of HOME_ROOMS)if(go(candidate.id))break;
  renderer.setAnimationLoop(()=>{
    const now=performance.now(),seconds=Math.min((now-last)/1000,.05);last=now;if(dead||document.hidden)return;
    const held=input.held;
    if(held.has('turnLeft')||held.has('turnRight')){yaw+=(Number(held.has('turnLeft'))-Number(held.has('turnRight')))*seconds*1.6;look();}
    const vector=walkDisplacement(Number(held.has('forward'))-Number(held.has('back')),Number(held.has('right'))-Number(held.has('left')),yaw,seconds);advance(vector.x,vector.z);
    photography.update(now/1000);renderer.render(scene,camera);
  });
  return {go,select,night,hold:input.set,step,focus:()=>canvas.focus({preventScroll:true}),clear:input.clear,dispose:()=>{
    dead=true;renderer.setAnimationLoop(null);observer.disconnect();input.dispose();clearHalo();home.disposeLayout();canvas.removeEventListener('webglcontextlost',contextLost);
    photography.dispose();visuals.dispose();disposeRoomTextures(scene);const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
    scene.traverse(node=>{if(node instanceof THREE.Mesh||node instanceof THREE.LineSegments){geometries.add(node.geometry);for(const material of Array.isArray(node.material)?node.material:[node.material])materials.add(material);}});
    for(const geometry of geometries)geometry.dispose();for(const material of materials)material.dispose();renderer.dispose();canvas.remove();
  }};
}
