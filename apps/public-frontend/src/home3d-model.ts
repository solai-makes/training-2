import {buildOutdoorGarden} from './home-outdoor-model.ts';
import {createHomeProductMaterials} from './home-product-materials.ts';
import {homeProductModel} from './home-product-models.ts';
import {finishHouse} from './house-detail.ts';
import {contactShadow} from './product-grounding.ts';
import {detailedFurniture} from './room-furniture.ts';
import {styleFurniture,addCurtains} from './room-atmosphere.ts';
import {softBox,addOfficeChair,addRoomLighting,dressHomeRoom} from './scene-realism.ts';
import * as THREE from 'three';import {HOME_ITEMS,HOME_ROOMS,type HomeRoomId} from '../../../packages/api-contracts/src/home-catalog.ts';
export function buildHome(){const scene=new THREE.Scene();scene.background=new THREE.Color('#e8e5df');const surfaces=createHomeProductMaterials(),rooms=new Map<HomeRoomId,THREE.Group>(),items=new Map<string,THREE.Group>(),floors=new Map<HomeRoomId,THREE.Mesh>();
 const mat=(c:string)=>surfaces.material(c);
 const box=(g:THREE.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,c:string)=>{const m=new THREE.Mesh(softBox(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;};
 const cyl=(g:THREE.Object3D,x:number,y:number,z:number,rt:number,rb:number,h:number,c:string)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,24),mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;};
 const ball=(g:THREE.Object3D,x:number,y:number,z:number,sx:number,sy:number,sz:number,c:string)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=m.receiveShadow=true;g.add(m);return m;};
 function model(kind:string,key:string){const g=new THREE.Group();const wood='#ad906b',white='#f3f3ed',metal='#7b8a96',dark='#263749';
 const crafted=homeProductModel(kind,key,surfaces)??detailedFurniture(kind,key,surfaces);if(crafted)g.add(crafted);else switch(kind){
 case 'cabinet':box(g,0,.43,0,key==='cabinets'?2.45:1.8,.86,.6,wood);box(g,0,.88,0,key==='cabinets'?2.5:1.85,.06,.67,'#d9d8cc');for(const x of [-.5,.5]){box(g,x,.43,.31,.018,.7,.02,'#80694d');box(g,x+.22,.55,.33,.12,.025,.025,metal);}break;
 case 'bench':box(g,0,.48,0,1.5,.15,.55,'#a0afc5');for(const x of [-.64,.64])for(const z of [-.2,.2])box(g,x,.22,z,.07,.44,.07,wood);break;
 case 'coatrack':cyl(g,0,.025,0,.32,.32,.05,wood);cyl(g,0,.85,0,.035,.035,1.7,wood);for(const y of [1.3,1.6])for(const sign of [-1,1]){const arm=box(g,sign*.16,y,0,.35,.035,.035,wood);arm.rotation.z=sign*.4;}break;
 case 'umbrella':cyl(g,0,.24,0,.2,.17,.48,'#587595');cyl(g,0,.49,0,.17,.17,.01,'#22364d');for(const x of [-.07,.07]){cyl(g,x,.62,0,.012,.012,.56,dark);const hook=new THREE.Mesh(new THREE.TorusGeometry(.055,.012,8,14,Math.PI),mat(wood));hook.position.set(x+.05,.9,0);g.add(hook);}break;
 case 'stove':box(g,0,.07,0,.88,.14,.54,'#c1c9ce');for(const x of [-.23,.23]){cyl(g,x,.15,0,.15,.15,.025,dark);const ring=new THREE.Mesh(new THREE.TorusGeometry(.12,.015,8,24),mat(metal));ring.rotation.x=Math.PI/2;ring.position.set(x,.175,0);g.add(ring);cyl(g,x,.07,.27,.04,.04,.025,dark).rotation.x=Math.PI/2;}break;
 case 'pot':cyl(g,0,.14,0,.18,.15,.25,metal);cyl(g,0,.28,0,.185,.185,.025,'#c8d1d6');ball(g,0,.31,0,.04,.025,.04,dark);for(const x of [-.23,.23])box(g,x,.19,0,.1,.035,.07,dark);break;
 case 'pan':cyl(g,0,.045,0,.22,.18,.08,dark);box(g,.36,.06,0,.35,.045,.07,'#5a5146');break;
 case 'kettle':ball(g,0,.17,0,.17,.18,.17,'#b6c7cf');cyl(g,0,.31,0,.1,.1,.025,dark);box(g,.19,.2,0,.18,.05,.07,metal).rotation.z=.35;const handle=new THREE.Mesh(new THREE.TorusGeometry(.13,.025,8,20,Math.PI),mat(dark));handle.position.set(0,.34,0);g.add(handle);break;
 case 'fridge':box(g,0,.86,0,.73,1.72,.72,'#d9e0e4');box(g,0,1.28,.37,.67,.75,.04,'#ecf0ef');box(g,0,.44,.37,.67,.8,.04,'#ecf0ef');box(g,.24,1.2,.41,.025,.3,.025,metal);box(g,.24,.48,.41,.025,.3,.025,metal);break;
 case 'plates':for(let i=0;i<5;i++)cyl(g,0,.025+i*.02,0,.18,.17,.025,white);break;
 case 'knives':box(g,0,.13,0,.19,.26,.17,wood);for(let i=0;i<3;i++)box(g,-.05+i*.05,.33,0,.025,.18,.035,dark).rotation.z=-.16;break;
 case 'board':box(g,0,.015,0,.4,.03,.28,'#c8ae7e');break;
 case 'utensils':cyl(g,0,.11,0,.08,.07,.22,white);for(let i=0;i<4;i++){box(g,-.05+i*.035,.32,0,.018,.25,.018,wood);ball(g,-.05+i*.035,.45,0,.025,.045,.02,wood);}break;
 case 'bath':{const profile=[new THREE.Vector2(.36,.02),new THREE.Vector2(.49,.06),new THREE.Vector2(.6,.43),new THREE.Vector2(.65,.59),new THREE.Vector2(.62,.64),new THREE.Vector2(.56,.59),new THREE.Vector2(.48,.25),new THREE.Vector2(.38,.17),new THREE.Vector2(0,.17)];const tub=new THREE.Mesh(new THREE.LatheGeometry(profile,48),surfaces.material(white,'ceramic'));tub.scale.z=1.42;tub.castShadow=tub.receiveShadow=true;g.add(tub);cyl(g,0,.175,.2,.035,.035,.005,metal);break;}
 case 'basin':box(g,0,.4,0,.7,.8,.5,'#b7bbb2');ball(g,0,.86,0,.4,.1,.28,white);ball(g,0,.91,.02,.27,.025,.17,'#aac4ce');box(g,0,1,-.2,.025,.2,.025,metal);box(g,0,1.1,-.12,.025,.025,.18,metal);break;
 case 'toilet':box(g,0,.43,-.15,.43,.85,.2,white);cyl(g,0,.19,.1,.19,.13,.35,white);ball(g,0,.42,.17,.26,.065,.31,white);ball(g,0,.47,.18,.18,.012,.23,'#b9cbd4');break;
 case 'mirror':const mirror=cyl(g,0,0,0,.34,.34,.035,'#91b3c9');mirror.rotation.x=Math.PI/2;break;
 case 'towels':for(let i=0;i<3;i++)box(g,0,.035+i*.065,0,.32,.06,.24,['#dde5db','#b6c8d6',white][i]);break;
 case 'soap':box(g,0,.11,0,.08,.22,.08,'#c7b79d');box(g,0,.25,0,.025,.07,.025,metal);box(g,.025,.28,0,.08,.02,.025,metal);break;
 case 'shelf':for(const x of [-.42,.42])box(g,x,.7,0,.05,1.4,.38,wood);for(const y of [.08,.48,.9,1.35])box(g,0,y,0,.88,.05,.38,wood);for(let i=0;i<4;i++)box(g,-.3+i*.15,.67,0,.1,.29,.22,['#8099b6','#ccb483','#a4b5a2','#a99eb6'][i]);break;
 case 'bed':for(const x of [-.7,.7])box(g,x,.26,0,.1,.2,2,wood);for(const z of [-.95,.95])box(g,0,.26,z,1.5,.2,.1,wood);box(g,0,.63,-.98,1.5,.85,.1,'#987c5e');for(const x of [-.65,.65])for(const z of [-.85,.85])box(g,x,.14,z,.09,.28,.09,'#80694c');for(let n=0;n<9;n++)box(g,0,.34,-.8+n*.2,1.3,.025,.08,'#c8ae7e');break;
 case 'mattress':box(g,0,.1,0,1.43,.2,1.9,white);break;
 case 'bedding':box(g,0,.04,.23,1.42,.08,1.38,'#9cafcb');for(const x of [-.35,.35])box(g,x,.1,-.65,.57,.12,.36,'#e9e3dc');break;
 case 'pillows':for(const x of [-.25,.25])box(g,x,.07,0,.43,.14,.3,white);break;
 case 'wardrobe':box(g,0,.92,0,.85,1.84,.5,wood);box(g,0,.92,.26,.018,1.75,.015,'#7c674e');for(const x of [-.07,.07])box(g,x,.95,.28,.025,.2,.025,metal);break;
 case 'dresser':box(g,0,.49,0,.95,.98,.48,wood);for(const y of [.2,.5,.8]){box(g,0,y,.25,.86,.27,.025,'#bba17d');box(g,0,y,.28,.18,.025,.025,metal);}break;
 case 'table':box(g,0,.47,0,.68,.07,.55,wood);for(const x of [-.28,.28])for(const z of [-.21,.21])box(g,x,.23,z,.045,.46,.045,'#877052');break;
 case 'lamp':cyl(g,0,.025,0,.13,.13,.05,'#ab9264');cyl(g,0,.24,0,.016,.016,.42,metal);cyl(g,0,.5,0,.1,.23,.22,'#e6c27f').userData.practicalShade=true;break;
 case 'sofa':for(const x of [-.85,.85])for(const z of [-.28,.28])cyl(g,x,.08,z,.035,.025,.16,wood);for(const x of [-.68,.68]){const pillow=box(g,x,.79,-.17,.34,.3,.13,'#e9e3dc');pillow.rotation.z=x>0?-.16:.16;}box(g,0,.33,0,2.15,.35,.86,'#71899d');box(g,0,.69,-.35,2.15,.65,.18,'#657e93');for(const x of [-1,1])box(g,x,.56,0,.18,.5,.85,'#657e93');for(const x of [-.5,.5])box(g,x,.54,.04,.86,.1,.66,'#8ba2b4');break;
 case 'tv':box(g,0,.44,0,1.45,.86,.07,dark);box(g,0,.44,.04,1.34,.75,.015,'#557b9c');box(g,0,-.02,0,.06,.12,.08,dark);box(g,0,-.09,0,.55,.025,.2,dark);break;
 case 'floorlamp':cyl(g,0,.025,0,.22,.22,.05,dark);cyl(g,0,.72,0,.025,.025,1.4,metal);cyl(g,0,1.49,0,.16,.3,.28,'#e4d9bb').userData.practicalShade=true;break;
 case 'rug':const rug=cyl(g,0,.015,0,1,1,.025,'#c6bfa4');rug.scale.set(1.35,1,.82);break;
 case 'plant':{const pot=cyl(g,0,.22,0,.23,.17,.42,'#bd936f');pot.material=surfaces.material('#bd936f','ceramic');cyl(g,0,.71,0,.015,.015,.7,'#557b59');for(let i=0;i<8;i++){const angle=i*2.4,leaf=ball(g,Math.cos(angle)*.14,.5+i*.09,Math.sin(angle)*.14,.23,.038,.095,i%2?'#819e7c':'#668a67');leaf.rotation.set(.1,angle,i%2?.32:-.32);}break;}
 case 'desk':box(g,0,.89,0,2.35,.08,.75,wood);for(const x of [-1.05,1.05])for(const z of [-.28,.28])box(g,x,.43,z,.07,.86,.07,'#7f6f58');break;
 case 'chair':addOfficeChair(g,surfaces.material);break;
 case 'keyboard':box(g,0,.025,0,.62,.05,.21,'#dbe4eb');for(let i=0;i<9;i++)box(g,-.25+i*.06,.057,0,.045,.01,.15,white);break;
 case 'headphones':const band=new THREE.Mesh(new THREE.TorusGeometry(.17,.025,10,24,Math.PI),mat(dark));band.position.y=.2;g.add(band);for(const x of [-.17,.17])box(g,x,.16,0,.07,.16,.1,'#6a86ab');break;
 case 'organizer':box(g,0,.06,0,.4,.12,.25,'#b59d76');for(const x of [-.17,0,.17])box(g,x,.14,0,.02,.16,.25,wood);break;
 }
 styleFurniture(g,key,surfaces);
 // Mark the main finish of each product; keep glass, handles and other details intact.
 const areaByColor=new Map<string,number>();g.traverse(o=>{if(o instanceof THREE.Mesh&&!o.userData.styling){o.geometry.computeBoundingBox();const b=o.geometry.boundingBox!,v=b.getSize(new THREE.Vector3()).multiply(o.scale);const color=(o.material as THREE.MeshStandardMaterial).color.getHexString();areaByColor.set(color,(areaByColor.get(color)??0)+2*(v.x*v.y+v.x*v.z+v.y*v.z));}});
 let explicitFinish=false;g.traverse(o=>{if(o.userData.finishRole==='main')explicitFinish=true;});
 const preferred:Record<string,string>={plant:'bd936f',headphones:'6a86ab',tv:'263749'};const finish=preferred[kind]??[...areaByColor].sort((a,b)=>b[1]-a[1])[0]?.[0];g.traverse(o=>{if(o instanceof THREE.Mesh){o.userData.productFinish=!o.userData.styling&&(explicitFinish?o.userData.finishRole==='main':(o.material as THREE.MeshStandardMaterial).color.getHexString()===finish);o.material=(o.material as THREE.MeshStandardMaterial).clone();}});
 if(kind==='lamp'||kind==='floorlamp'){const glow=new THREE.PointLight(0xffc185,.035,3.2,2);glow.position.set(0,kind==='lamp'?.48:1.45,0);glow.userData.practical=true;g.add(glow);}
 if(!['mirror','tv','bedding','pillows','towels'].includes(kind))contactShadow(g);
 g.userData.homeProduct=key;return g;}
 const poses:Record<string,number[]>={'entry-shoes':[-.65,0,-1.5],'entry-bench':[-1.4,0,.35],'entry-coats':[1.45,0,-1.45],'entry-umbrella':[1.4,0,1.35],'entry-mat':[.35,.01,1.1],'entry-mirror':[-.65,1.4,-1.94],stove:[.25,.91,-1.24],stockpot:[.02,1.08,-1.24],pan:[.53,1.08,-1.24],kettle:[-.58,.92,-1.3],fridge:[-1.49,0,-1.25],plates:[1.08,.92,-1.15],knives:[-.72,.92,-1.49],board:[-.52,.93,-.95],utensils:[1.4,.93,-1.5],cabinets:[.26,0,-1.31],bath:[-1.05,0,-.6],basin:[.95,0,-1.4],toilet:[1.25,0,.8],mirror:[.95,1.47,-1.92],towels:[.42,1.38,1.3],'bath-shelf':[.42,0,1.3],soap:[1.36,.88,-1.3],bed:[0,0,-.25],mattress:[0,.36,-.25],wardrobe:[1.45,0,-1.25],bedside:[-1.2,0,-1.04],bedding:[0,.56,-.25],'bed-lamp':[-1.2,.51,-1.04],'twin-bed':[.4,0,-.3],'twin-mattress':[.4,.36,-.3],dresser:[-1.2,0,-1.3],pillows:[.4,.6,-.92],'twin-table':[-.7,0,.65],sofa:[-.45,0,-1.1],coffee:[-.25,0,.24],tv:[1.57,.97,.05],'tv-unit':[1.53,0,.05],'floor-lamp':[-1.5,0,.75],'living-rug':[-.25,.01,.2],plant:[1.4,0,1.4],'study-desk':[0,0,-1.2],'study-chair':[0,0,.13],bookcase:[-1.5,0,1.1],'study-lamp':[-.88,.94,-1.22],'study-keyboard':[.12,.94,-.95],'study-headphones':[.93,.94,-1.25],'study-organizer':[.65,.94,-1.43]};
 const foundation=box(scene,0,-.12,2.1,13,.16,12.7,'#ad9673');for(const room of HOME_ROOMS){const group=new THREE.Group();group.position.set(room.x,0,room.z);group.userData.homeRoom=room.id;scene.add(group);rooms.set(room.id,group);const floor=box(group,0,-.015,0,4.12,.1,4.12,room.color);floor.material=surfaces.material(room.color,['bathroom','kitchen','entrance'].includes(room.id)?'stone':'floor');floors.set(room.id,floor);floor.userData.surface="floor";box(group,-2.02,.56,-1.1,.10,1.12,1.85,'#e4e5df');box(group,-2.02,.56,1.35,.10,1.12,1.35,'#e4e5df');for(const wall of group.children){if(wall instanceof THREE.Mesh&&wall!==floor){wall.userData.surface='wall';wall.material=surfaces.material('#e4e5df','plaster');}}const architecture=dressHomeRoom(group,room.id,surfaces);addCurtains(architecture,room.id==='bathroom'?-.65:-.3,surfaces);for(const item of HOME_ITEMS.filter(i=>i.room===room.id)){const product=model(item.model,item.key);product.userData.homeRoom=room.id;product.position.set(...poses[item.key] as [number,number,number]);if(item.key==='tv'||item.key==='tv-unit')product.rotation.y=-Math.PI/2;if(item.key==='entry-bench')product.rotation.y=Math.PI/2;if(item.key==='entry-mat')product.scale.set(.65,1,.55);if(item.key.startsWith('twin-')&&item.model!=='table')product.scale.x=.75;group.add(product);items.set(item.key,product);}}
 for(const id of ['bedroom','bedroom2'] as const){const wall=box(rooms.get(id)!,2.02,.56,0,.1,1.12,4.12,'#e4e5df');wall.userData.surface='wall';}
 const studyScreen=new THREE.Group();items.get('study-desk')!.add(studyScreen);box(studyScreen,.05,1.35,-.22,.88,.55,.06,'#344b64');box(studyScreen,.05,1.35,-.18,.8,.47,.01,'#86a5bf');box(studyScreen,.05,1.03,-.22,.05,.13,.07,'#344b64');
 const exterior=new THREE.Group();scene.add(exterior);
 box(exterior,0,-.25,1,17,.12,18,'#a0b195').material=surfaces.material('#a0b195','grass');box(exterior,0,-.15,6.6,2.2,.08,6,'#c5b79e');
 box(exterior,0,1.3,0,12.9,2.6,8.4,'#e5e3d9');
 const roofShape=new THREE.Shape();roofShape.moveTo(-6.85,0);roofShape.lineTo(0,2.15);roofShape.lineTo(6.85,0);roofShape.closePath();const roof=new THREE.Mesh(new THREE.ExtrudeGeometry(roofShape,{depth:9,bevelEnabled:false}),surfaces.material('#3e536d','stone'));roof.position.set(0,2.6,-4.5);roof.castShadow=true;exterior.add(roof);
 for(const x of [-4.5,-2.7,2.7,4.5]){box(exterior,x,1.48,4.24,1.4,1.22,.08,'#f8f5e8');box(exterior,x,1.48,4.3,1.22,1.04,.03,'#9db9cf');box(exterior,x,1.48,4.33,.055,1.06,.025,'#f8f5e8');box(exterior,x,1.48,4.33,1.24,.055,.025,'#f8f5e8');}
 box(exterior,0,1.03,4.28,1.18,2.06,.12,'#9c7e57');ball(exterior,.4,1,4.37,.035,.035,.035,'#e9ca80');box(exterior,0,.04,4.7,2.2,.15,1,'#b4a68e');box(exterior,0,2.45,4.7,2.5,.12,1.2,'#3e536d');for(const x of [-1.1,1.1])box(exterior,x,1.2,5.15,.065,2.4,.065,'#e5e3d9');
 finishHouse(exterior,surfaces);const outdoor=buildOutdoorGarden(exterior,surfaces);
 const layouts=new Map<HomeRoomId,string[]>();
 function setRoomItems(id:HomeRoomId,keys:string[]){const room=rooms.get(id)!;const selected=[...new Set(keys.filter(key=>items.has(key)))];layouts.set(id,selected);
  for(const child of [...room.children])if(child.userData.extraProduct||child.userData.extraFloor){room.remove(child);if(child instanceof THREE.Mesh&&child.userData.extraFloor){child.geometry.dispose();(child.material as THREE.Material).dispose();}}
  const extra=selected.filter(key=>items.get(key)!.parent!==room),columns=Math.min(3,extra.length);
  for(const [index,key]of extra.entries()){const clone=items.get(key)!.clone(true);clone.visible=true;clone.userData.extraProduct=true;clone.userData.homeRoom=id;clone.position.set(0,0,0);room.add(clone);clone.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(clone),c=b.getCenter(new THREE.Vector3());clone.position.set(room.position.x+(index%columns-(columns-1)/2)*3.8-c.x,.08-b.min.y,room.position.z+4.15+Math.floor(index/columns)*3.8-c.z);}
  if(extra.length){const rows=Math.ceil(extra.length/columns),floor=box(room,0,-.015,2.1+rows*3.8/2,columns*3.8,.1,rows*3.8,'#dbe3ed');floor.userData.extraFloor=true;floor.userData.surface='floor';}
  scene.updateMatrixWorld(true);
 }
 function show(mode:'exterior'|'overview'|HomeRoomId){exterior.visible=mode==='exterior';if(mode==='exterior')outdoor.showAll();foundation.visible=mode==='overview';for(const [id,room]of rooms){room.visible=mode==='overview'||mode===id;for(const child of room.children){const key=child.userData.homeProduct;child.visible=child.userData.architecture?mode===id:(child.userData.extraProduct||child.userData.extraFloor)?mode===id:(!key||!layouts.has(id)||layouts.get(id)!.includes(key));}}}
 function showProduct(key:string,index=0){if(outdoor.products.has(key as never)){for(const room of rooms.values())room.visible=false;foundation.visible=false;exterior.visible=true;return outdoor.isolate(key,index);}const item=items.get(key);if(!item)return false;exterior.visible=false;foundation.visible=false;for(const room of rooms.values()){room.visible=room===item.parent;for(const child of room.children)child.visible=child===item;}return true;}
 show('exterior');
 addRoomLighting(scene,true);scene.updateMatrixWorld(true);return {scene,rooms,items,floors,exterior,foundation,outdoor,show,showProduct,setRoomItems};}
export function homeSelection(object:THREE.Object3D|null){let room:HomeRoomId|undefined,product:string|undefined;while(object){room??=object.userData.homeRoom;product??=object.userData.homeProduct;object=object.parent;}return {room,product};}

export function frameHomeProduct(object:THREE.Object3D){object.updateWorldMatrix(true,true);const bounds=new THREE.Box3().setFromObject(object);if(bounds.isEmpty())return null;const sphere=bounds.getBoundingSphere(new THREE.Sphere());return {bounds,center:sphere.center,radius:Math.max(.1,sphere.radius)};}
