import * as THREE from 'three';
import {HOME_ITEMS} from '../../../packages/api-contracts/src/home-catalog.ts';

/** Frame the useful side of each product, respecting how it is rotated inside its room. */
export function homeInspectionDirection(key:string,product:THREE.Object3D){
 const kind=HOME_ITEMS.find(i=>i.key===key)?.model;
 const topView=['patio-rug','wheel-stop'].includes(key)||['keyboard','board','rug','plates','mattress','bedding','pillows','towels'].includes(kind??'');
 const direction=kind==='chair'?new THREE.Vector3(1.1,.85,-1.8):topView?new THREE.Vector3(.8,1.65,1.6):new THREE.Vector3(1.15,.85,1.9);
 return direction.applyQuaternion(product.getWorldQuaternion(new THREE.Quaternion())).normalize();
}
