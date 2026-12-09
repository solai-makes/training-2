import * as THREE from 'three';
import {createRoomMaterials,type SurfaceKind} from './scene-realism.ts';

/** House-only close-up finishes: brushed hardware, glazed ceramics and dark powder coating. */
export function createHomeProductMaterials(){
 const base=createRoomMaterials(),prepared=new WeakSet<THREE.Material>();let grain:THREE.DataTexture|undefined;
 function brushedGrain(){if(grain)return grain;const size=128,data=new Uint8Array(size*size*4);let seed=751;for(let y=0;y<size;y++)for(let x=0;x<size;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const value=Math.round(235+Math.sin(y*2.1)*8+((seed/4294967296)-.5)*10),i=(y*size+x)*4;data[i]=data[i+1]=data[i+2]=value;data[i+3]=255;}grain=new THREE.DataTexture(data,size,size);grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.magFilter=THREE.LinearFilter;grain.needsUpdate=true;return grain;}
 return {material(color:string,kind?:SurfaceKind){const material=base.material(color,kind) as THREE.MeshPhysicalMaterial;if(prepared.has(material))return material;prepared.add(material);if(material.userData.surfaceKind==='metal'){material.roughnessMap=brushedGrain();material.bumpMap=brushedGrain();material.bumpScale=.00018;if(material.color.getHSL({h:0,s:0,l:0}).l<.24){material.roughness=.55;material.metalness=.4;}else{material.anisotropy=.28;material.anisotropyRotation=Math.PI/2;}}if(material.userData.surfaceKind==='ceramic'){material.clearcoat=.34;material.clearcoatRoughness=.22;}return material;}};
}
