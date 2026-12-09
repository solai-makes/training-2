export type WalkPoint={x:number;z:number};
export type WalkObstacle={minX:number;maxX:number;minZ:number;maxZ:number};
export type WalkArea=WalkObstacle & {id:string};
export const WALK_RADIUS=.2;
export function canWalk(point:WalkPoint,areas:WalkArea[],obstacles:WalkObstacle[],radius=WALK_RADIUS){
  if(!Number.isFinite(point.x)||!Number.isFinite(point.z))return false;
  // The union of floor rectangles includes shared thresholds between rooms.
  for(const [dx,dz]of [[0,0],[radius,0],[-radius,0],[0,radius],[0,-radius]])
    if(!areas.some(a=>point.x+dx>=a.minX&&point.x+dx<=a.maxX&&point.z+dz>=a.minZ&&point.z+dz<=a.maxZ))return false;
  return !obstacles.some(b=>{
    const x=Math.max(b.minX,Math.min(point.x,b.maxX)),z=Math.max(b.minZ,Math.min(point.z,b.maxZ));
    return Math.hypot(point.x-x,point.z-z)<radius;
  });
}
/** Small swept steps prevent tunnelling; independent axes allow a natural slide along furniture. */
export function moveWalk(point:WalkPoint,dx:number,dz:number,areas:WalkArea[],obstacles:WalkObstacle[]){
  if(!Number.isFinite(dx)||!Number.isFinite(dz))return {...point};
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.06)),next={...point};
  if(steps>1000)return next;
  for(let i=0;i<steps;i++){
    const x={x:next.x+dx/steps,z:next.z};if(canWalk(x,areas,obstacles))next.x=x.x;
    const z={x:next.x,z:next.z+dz/steps};if(canWalk(z,areas,obstacles))next.z=z.z;
  }
  return next;
}
export function walkDisplacement(forward:number,right:number,yaw:number,seconds:number){
  const length=Math.max(1,Math.hypot(forward,right)),step=Math.max(0,Math.min(seconds,.05))*1.7;
  return {x:(right*Math.cos(yaw)-forward*Math.sin(yaw))/length*step,z:(-right*Math.sin(yaw)-forward*Math.cos(yaw))/length*step};
}
export function walkSpawn(area:WalkArea,areas:WalkArea[],obstacles:WalkObstacle[]):WalkPoint|null{
  const center={x:(area.minX+area.maxX)/2,z:(area.minZ+area.maxZ)/2};
  const candidates:WalkPoint[]=[];
  for(let z=area.minZ+.35;z<=area.maxZ-.35;z+=.25)for(let x=area.minX+.35;x<=area.maxX-.35;x+=.25)candidates.push({x,z});
  candidates.sort((a,b)=>Math.hypot(a.x-center.x,a.z-center.z)-Math.hypot(b.x-center.x,b.z-center.z));
  return candidates.find(p=>canWalk(p,areas,obstacles))??null;
}
