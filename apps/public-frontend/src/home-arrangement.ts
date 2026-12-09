import * as THREE from 'three';
import {HOME_ITEMS,HOME_ROOMS,type HomeRoomId} from '../../../packages/api-contracts/src/home-catalog.ts';

export type HomePose={x:number;y:number;z:number;angle:number};
export type HomeLayouts=Partial<Record<HomeRoomId,Record<string,HomePose>>>;
export type ArrangementState={key:string;movable:boolean;angle:number;valid:boolean;reason:''|'overlap'|'bounds'|'fixed';conflicts:string[];canUndo:boolean;canRedo:boolean};
export const emptyArrangement=():ArrangementState=>({key:'',movable:false,angle:0,valid:true,reason:'',conflicts:[],canUndo:false,canRedo:false});
export const ARRANGE_STEP=.1;
const parents:Record<string,string>={stove:'cabinets',stockpot:'stove',pan:'stove',kettle:'cabinets',plates:'cabinets',knives:'cabinets',board:'cabinets',utensils:'cabinets',soap:'basin',towels:'bath-shelf',mattress:'bed',bedding:'bed','bed-lamp':'bedside','twin-mattress':'twin-bed',pillows:'twin-bed',tv:'tv-unit','study-lamp':'study-desk','study-keyboard':'study-desk','study-headphones':'study-desk','study-organizer':'study-desk'};
const flat=new Set<string>(HOME_ITEMS.filter(i=>i.model==='rug').map(i=>i.key));
const fixed=new Set<string>(HOME_ITEMS.filter(i=>i.model==='mirror').map(i=>i.key));
const round=(n:number)=>Math.round(n*10000)/10000;
const pose=(o:THREE.Object3D):HomePose=>({x:round(o.position.x),y:round(o.position.y),z:round(o.position.z),angle:round(Math.atan2(Math.sin(o.rotation.y),Math.cos(o.rotation.y)))});
const apply=(o:THREE.Object3D,p:HomePose)=>{o.position.set(p.x,p.y,p.z);o.rotation.y=p.angle;o.updateMatrixWorld(true);};
export function parseHomeLayouts(raw:string):HomeLayouts{
  try{const value=JSON.parse(raw);if(value?.version!==1)return {};const result:HomeLayouts={};
    for(const room of HOME_ROOMS){const entries=value.rooms?.[room.id];if(!entries||typeof entries!=='object')continue;const poses:Record<string,HomePose>={};
      for(const item of HOME_ITEMS){const p=entries[item.key];if(p&&['x','y','z','angle'].every(k=>typeof p[k]==='number'&&Number.isFinite(p[k]))&&Math.abs(p.x)<=30&&Math.abs(p.z)<=30&&p.y>=-1&&p.y<=5&&Math.abs(p.angle)<Math.PI*8)poses[item.key]={x:p.x,y:p.y,z:p.z,angle:p.angle};}
      if(Object.keys(poses).length)result[room.id]=poses;
    }return result;
  }catch{return {};}
}

/** Scene-local layout transactions; catalog quantities and prices are never changed here. */
export function createHomeArrangement(rooms:Map<HomeRoomId,THREE.Group>,options:{saved?:HomeLayouts;onState?:(state:ArrangementState)=>void;onSave?:(layouts:HomeLayouts)=>void}={}){
  let saved:HomeLayouts=JSON.parse(JSON.stringify(options.saved??{})),cache=new WeakMap<THREE.Object3D,THREE.Box3>();
  const defaults=new Map<HomeRoomId,Record<string,HomePose>>(),past=new Map<HomeRoomId,Record<string,HomePose>[]>(),future=new Map<HomeRoomId,Record<string,HomePose>[]>();
  let roomId:HomeRoomId='study',selected='',transaction:{before:Record<string,HomePose>;origin:HomePose;members:THREE.Object3D[]}|null=null;
  let lastEmitted='';
  let feedback:Pick<ArrangementState,'valid'|'reason'|'conflicts'>={valid:true,reason:'',conflicts:[]};
  function groups(id=roomId,visible=true){return rooms.get(id)!.children.filter(o=>typeof o.userData.homeProduct==='string'&&(!visible||o.visible));}
  function get(key:string,id=roomId){return groups(id).find(o=>o.userData.homeProduct===key);}
  function owner(key:string):string{let current=key;for(let i=0;i<5;i++){const candidate=parents[current];if(!candidate||!get(candidate)||HOME_ITEMS.find(item=>item.key===current)?.room!==roomId)break;current=candidate;}return current;}
  function members(){return groups().filter(o=>owner(o.userData.homeProduct)===selected);}
  function snapshot(id=roomId){return Object.fromEntries(groups(id,false).map(o=>[o.userData.homeProduct,pose(o)]));}
  function restore(poses:Record<string,HomePose>,id=roomId){for(const o of groups(id,false)){const p=poses[o.userData.homeProduct];if(p)apply(o,p);}rooms.get(id)!.updateWorldMatrix(true,true);}
  function baseline(id:HomeRoomId){const known=defaults.get(id)??{};for(const o of groups(id,false))known[o.userData.homeProduct]??=pose(o);defaults.set(id,known);}
  function persist(){saved[roomId]=snapshot();options.onSave?.(structuredClone(saved));}
  function state():ArrangementState{const root=get(selected);return {key:selected,movable:!!root&&!fixed.has(selected),angle:root?Math.round(THREE.MathUtils.radToDeg(root.rotation.y)):0,...feedback,canUndo:!!past.get(roomId)?.length,canRedo:!!future.get(roomId)?.length};}
  function emit(){const value=state(),signature=JSON.stringify(value);if(signature===lastEmitted)return;lastEmitted=signature;options.onState?.(value);}
  function clearFeedback(){feedback={valid:true,reason:'',conflicts:[]};}
  function localBounds(object:THREE.Object3D){let bounds=cache.get(object);if(bounds)return bounds;
    object.updateWorldMatrix(true,true);const inverse=object.matrixWorld.clone().invert();bounds=new THREE.Box3();
    object.traverse(o=>{if(!(o instanceof THREE.Mesh)||o.userData.contactShadow)return;let ancestor:THREE.Object3D|null=o;while(ancestor&&ancestor!==object){if(!ancestor.visible)return;ancestor=ancestor.parent;}o.geometry.computeBoundingBox();if(o.geometry.boundingBox)bounds!.union(o.geometry.boundingBox.clone().applyMatrix4(inverse.clone().multiply(o.matrixWorld)));});
    cache.set(object,bounds);return bounds;
  }
  function shape(object:THREE.Object3D){const box=localBounds(object);object.updateWorldMatrix(true,true);const matrix=rooms.get(roomId)!.matrixWorld.clone().invert().multiply(object.matrixWorld);
    const points=[[box.min.x,box.min.z],[box.max.x,box.min.z],[box.max.x,box.max.z],[box.min.x,box.max.z]].map(([x,z])=>{const p=new THREE.Vector3(x,box.min.y,z).applyMatrix4(matrix);return new THREE.Vector2(p.x,p.z);});
    return {points,box:box.clone().applyMatrix4(matrix)};
  }
  function floorBounds(){const room=rooms.get(roomId)!,inverse=room.matrixWorld.clone().invert(),bounds=new THREE.Box3();for(const o of room.children){if(!(o instanceof THREE.Mesh)||o.userData.surface!=='floor')continue;o.updateWorldMatrix(true,false);o.geometry.computeBoundingBox();bounds.union(o.geometry.boundingBox!.clone().applyMatrix4(inverse.clone().multiply(o.matrixWorld)));}return bounds;}
  function intersects(a:ReturnType<typeof shape>,b:ReturnType<typeof shape>){
    if(Math.min(a.box.max.y,b.box.max.y)-Math.max(a.box.min.y,b.box.min.y)<.035)return false;
    for(const polygon of [a.points,b.points])for(let i=0;i<4;i++){const edge=polygon[(i+1)%4].clone().sub(polygon[i]),axis=new THREE.Vector2(-edge.y,edge.x).normalize(),pa=a.points.map(p=>p.dot(axis)),pb=b.points.map(p=>p.dot(axis));if(Math.min(Math.max(...pa),Math.max(...pb))-Math.max(Math.min(...pa),Math.min(...pb))<.025)return false;}return true;
  }
  function validate(){const moving=members(),floor=floorBounds(),combined=new THREE.Box3();for(const item of moving)combined.union(shape(item).box);
    if(combined.min.x<floor.min.x+.035||combined.max.x>floor.max.x-.035||combined.min.z<floor.min.z+.035||combined.max.z>floor.max.z-.035)return {valid:false,reason:'bounds' as const,conflicts:[]};
    const conflicts=new Set<string>();for(const a of moving){if(flat.has(a.userData.homeProduct))continue;const sa=shape(a);for(const b of groups()){if(moving.includes(b)||flat.has(b.userData.homeProduct))continue;if(intersects(sa,shape(b)))conflicts.add(b.userData.homeProduct);}}
    return {valid:conflicts.size===0,reason:conflicts.size?'overlap' as const:'' as const,conflicts:[...conflicts]};
  }
  function cancel(){if(!transaction)return;restore(transaction.before);transaction=null;clearFeedback();emit();}
  function select(id:HomeRoomId,key:string){cancel();roomId=id;selected=get(key,id)?owner(key):'';clearFeedback();if(fixed.has(selected))feedback={valid:false,reason:'fixed',conflicts:[]};emit();return selected;}
  function begin(){if(transaction)return true;const root=get(selected);if(!root||fixed.has(selected)){feedback={valid:false,reason:'fixed',conflicts:[]};emit();return false;}transaction={before:snapshot(),origin:pose(root),members:members()};clearFeedback();return true;}
  function preview(x:number,z:number,angle?:number){if(!transaction&&!begin())return state();const tx=transaction!,root=get(selected)!;restore(tx.before);
    const a=angle??tx.origin.angle,delta=a-tx.origin.angle,sin=Math.sin(delta),cos=Math.cos(delta),nx=Math.round(x/ARRANGE_STEP)*ARRANGE_STEP,nz=Math.round(z/ARRANGE_STEP)*ARRANGE_STEP;
    for(const object of tx.members){const p=tx.before[object.userData.homeProduct],dx=p.x-tx.origin.x,dz=p.z-tx.origin.z;apply(object,{x:nx+cos*dx+sin*dz,y:p.y,z:nz-sin*dx+cos*dz,angle:p.angle+delta});}
    const floor=floorBounds(),bound=new THREE.Box3();for(const item of tx.members)bound.union(shape(item).box);
    const shift=(lo:number,hi:number,min:number,max:number)=>hi-lo>max-min-.08?0:lo<min+.04?min+.04-lo:hi>max-.04?max-.04-hi:0;
    const dx=shift(bound.min.x,bound.max.x,floor.min.x,floor.max.x),dz=shift(bound.min.z,bound.max.z,floor.min.z,floor.max.z);
    // Ground the supporting root, retaining every tabletop/mattress offset in its assembly.
    const rootBottom=shape(root).box.min.y,dy=floor.max.y+.003-rootBottom;
    for(const object of tx.members){object.position.x+=dx;object.position.z+=dz;object.position.y+=dy;}rooms.get(roomId)!.updateWorldMatrix(true,true);
    feedback=validate();emit();return state();
  }
  function commit(){if(!transaction)return false;const before=transaction.before,valid=feedback.valid;transaction=null;
    if(!valid){restore(before);emit();return false;}
    if(JSON.stringify(before)!==JSON.stringify(snapshot())){const undo=past.get(roomId)??[];undo.push(before);if(undo.length>30)undo.shift();past.set(roomId,undo);future.set(roomId,[]);persist();}emit();return true;
  }
  function edit(dx:number,dz:number,degrees=0){if(!begin())return false;const p=transaction!.origin;preview(p.x+dx,p.z+dz,p.angle+THREE.MathUtils.degToRad(degrees));return commit();}
  function history(from:typeof past,to:typeof past){cancel();const source=from.get(roomId),target=source?.pop();if(!target)return;const destination=to.get(roomId)??[];destination.push(snapshot());to.set(roomId,destination);restore(target);persist();clearFeedback();emit();}
  function reset(){cancel();const before=snapshot();restore(defaults.get(roomId)??{});const undo=past.get(roomId)??[];undo.push(before);past.set(roomId,undo);future.set(roomId,[]);delete saved[roomId];options.onSave?.(structuredClone(saved));clearFeedback();emit();}
  function refresh(id:HomeRoomId){if(!rooms.has(id))return;cache=new WeakMap();baseline(id);if(saved[id]){
    restore(saved[id]!,id);const previous=roomId;roomId=id;const floor=floorBounds();
    // Discard stale or tampered placements that no longer have a floor beneath them.
    for(const object of groups(id,false)){const b=shape(object).box;if(b.min.x<floor.min.x-.01||b.max.x>floor.max.x+.01||b.min.z<floor.min.z-.01||b.max.z>floor.max.z+.01){const p=defaults.get(id)?.[object.userData.homeProduct];if(p)apply(object,p);}}
    roomId=previous;
  }if(id===roomId)emit();}
  for(const id of rooms.keys())refresh(id);
  return {select,begin,preview,commit,cancel,edit,reset,undo:()=>history(past,future),redo:()=>history(future,past),refresh,state,
    position:()=>{const root=get(selected);return root?root.position.clone():null;},
    floorHeight:()=>{rooms.get(roomId)!.updateWorldMatrix(true,false);return floorBounds().max.y+rooms.get(roomId)!.position.y;},
    snapshot:()=>structuredClone(saved),bounds:()=>floorBounds().clone(),invalidate:()=>{cache=new WeakMap();},dispose:cancel};
}
