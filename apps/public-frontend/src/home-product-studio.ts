import * as THREE from 'three';

/** A house-only inspection stage. Products keep the same catalog group and transformations. */
export function createHomeProductStudio(scene:THREE.Scene){
 const stage=new THREE.Group();stage.name='Complete Home product studio';stage.visible=false;scene.add(stage);
 const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShadowMaterial({opacity:.18,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.receiveShadow=true;stage.add(shadow);
 const key=new THREE.DirectionalLight('#fff4e4',1.25),fill=new THREE.DirectionalLight('#d5e4fa',.8),rim=new THREE.DirectionalLight('#ffffff',.7);for(const light of [key,fill,rim]){stage.add(light,light.target);}
 function show(target:THREE.Object3D){target.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(target),size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3()),extent=Math.max(size.x,size.y,size.z,.2);stage.visible=true;shadow.position.set(center.x,b.min.y-.004,center.z);shadow.scale.set(extent*5,extent*5,1);for(const [light,offset]of [[key,[-2,3,4]],[fill,[3,1,2]],[rim,[-1,2,-3]]] as [THREE.DirectionalLight,number[]][]){light.position.copy(center).add(new THREE.Vector3(...offset as [number,number,number]).multiplyScalar(extent));light.target.position.copy(center);}return b;}
 return {show,hide:()=>{stage.visible=false;}};
}
