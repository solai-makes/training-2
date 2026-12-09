import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** Small readable markings on physical parts; no brand logos or external font service. */
export function addHomeProductLabels(scene:THREE.Scene){
 if(typeof document==='undefined')return;
 const rows:{mesh:THREE.Mesh;product:THREE.Object3D;data:{text:string;position:[number,number,number];size:[number,number];axis:string}}[]=[];
 scene.traverse(o=>{if(!(o instanceof THREE.Mesh)||!o.userData.productLabel)return;let p:THREE.Object3D|null=o;while(p&&!p.userData.homeProduct)p=p.parent;if(p)rows.push({mesh:o,product:p,data:o.userData.productLabel});});
 if(!rows.length)return;
 const texts=[...new Set(rows.map(r=>r.data.text))],columns=8,count=Math.ceil(texts.length/columns),tile=64,canvas=document.createElement('canvas');canvas.width=columns*tile;canvas.height=count*tile;const context=canvas.getContext('2d');if(!context)return;
 context.fillStyle='#ffffff';context.textAlign='center';context.textBaseline='middle';context.font='500 36px system-ui, sans-serif';texts.forEach((text,index)=>context.fillText(text,(index%columns+.5)*tile,(Math.floor(index/columns)+.5)*tile));
 const atlas=new THREE.CanvasTexture(canvas);atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=4;const groups=new Map<THREE.Object3D,Map<string,THREE.BufferGeometry[]>>();scene.updateMatrixWorld(true);
 for(const {mesh,product,data}of rows){const geometry=new THREE.PlaneGeometry(...data.size),index=texts.indexOf(data.text),uv=geometry.attributes.uv,col=index%columns,row=Math.floor(index/columns);for(let n=0;n<uv.count;n++)uv.setXY(n,(col+uv.getX(n))/columns,1-(row+1-uv.getY(n))/count);
  const helper=new THREE.Object3D();helper.position.set(...data.position);if(data.axis==='top')helper.rotation.x=-Math.PI/2;if(data.axis==='right')helper.rotation.y=Math.PI/2;if(data.axis==='left')helper.rotation.y=-Math.PI/2;helper.updateMatrix();const local=new THREE.Matrix4().copy(product.matrixWorld).invert().multiply(mesh.matrixWorld).multiply(helper.matrix);geometry.applyMatrix4(local);
  if(!groups.has(product))groups.set(product,new Map());const color=data.text==='4°'?'#b8dfd0':'#394b5d',batches=groups.get(product)!;if(!batches.has(color))batches.set(color,[]);batches.get(color)!.push(geometry);
 }
 for(const [product,batches]of groups)for(const [color,geometries]of batches){const merged=mergeGeometries(geometries);for(const geo of geometries)geo.dispose();if(!merged)continue;const material=new THREE.MeshBasicMaterial({map:atlas,color,transparent:true,alphaTest:.03,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});const markings=new THREE.Mesh(merged,material);markings.name='Product markings';markings.userData.styling=true;product.add(markings);}
}
