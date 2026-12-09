import * as THREE from 'three';

/** Subtle contact grounding under furniture, without an opaque rectangle or wire box. */
export function contactShadow(parent:THREE.Object3D){
 const bounds=new THREE.Box3().setFromObject(parent),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());if(bounds.isEmpty()||size.y<.08)return null;
 const resolution=64,data=new Uint8Array(resolution*resolution*4);for(let y=0;y<resolution;y++)for(let x=0;x<resolution;x++){const r=Math.hypot((x/63-.5)*2,(y/63-.5)*2),i=(y*resolution+x)*4;data[i]=data[i+1]=data[i+2]=0;data[i+3]=Math.round(70*Math.pow(Math.max(0,1-r),1.7));}
 const texture=new THREE.DataTexture(data,resolution,resolution);texture.needsUpdate=true;texture.magFilter=THREE.LinearFilter;
 const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});const shadow=new THREE.Mesh(new THREE.PlaneGeometry(size.x*1.15,size.z*1.15),material);shadow.name='Soft contact shadow';shadow.rotation.x=-Math.PI/2;shadow.position.set(center.x,bounds.min.y+.003,center.z);shadow.renderOrder=1;shadow.userData.styling=true;shadow.userData.contactShadow=true;shadow.raycast=()=>{};parent.add(shadow);return shadow;
}

export function selectionHalo(target:THREE.Object3D){
 target.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(target),size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());const ring=new THREE.Mesh(new THREE.RingGeometry(1,1.025,80),new THREE.MeshBasicMaterial({color:'#397de0',transparent:true,opacity:.65,depthWrite:false,side:THREE.DoubleSide}));ring.name='Selected product';ring.rotation.x=-Math.PI/2;ring.scale.set(Math.max(.07,size.x/2+.04),Math.max(.07,size.z/2+.04),1);ring.position.set(center.x,b.min.y+.009,center.z);ring.raycast=()=>{};return ring;
}
