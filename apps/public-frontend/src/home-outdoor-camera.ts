import * as THREE from 'three';
import {HOME_OUTDOOR_ITEMS} from '../../../packages/api-contracts/src/home-outdoor.ts';

/** Approach backyard and side products from outside the building, never through its walls. */
export function outdoorProductDirection(key:string){
  const zone=HOME_OUTDOOR_ITEMS.find(item=>item.key===key)?.zone;
  return (zone==='backyard'?new THREE.Vector3(1.1,.85,-2.2):zone==='side'?new THREE.Vector3(2.2,.85,1):new THREE.Vector3(1.1,.7,2)).normalize();
}
