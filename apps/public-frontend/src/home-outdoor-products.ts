import * as THREE from 'three';
import {softBox,type SurfaceKind} from './scene-realism.ts';
type Surfaces={material:(color:string,kind?:SurfaceKind)=>THREE.MeshStandardMaterial};

export function extraOutdoorProduct(key:string,surfaces:Surfaces):THREE.Group|null {
  if(!['garage-charger','garage-cabinet','car-care-kit','wheel-stop','patio-chair','patio-table','garden-grill','hose-reel','recycling-bin','patio-rug'].includes(key))return null;
  const g=new THREE.Group(),dark='#344760',steel='#aeb9bf',wood='#ad906b';
  function mesh(geometry:THREE.BufferGeometry,x:number,y:number,z:number,c:string,k:SurfaceKind='matte',finish=false){const m=surfaces.material(c,k).clone(),o=new THREE.Mesh(geometry,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;o.userData.productFinish=finish;g.add(o);return o;}
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:string,k:SurfaceKind='metal',f=false)=>mesh(softBox(w,h,d),x,y,z,c,k,f);
  const cyl=(x:number,y:number,z:number,r:number,h:number,c:string,k:SurfaceKind='metal',f=false)=>mesh(new THREE.CylinderGeometry(r,r,h,32),x,y,z,c,k,f);
  const tube=(points:number[][],r:number,c:string,k:SurfaceKind='metal',f=false)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p as [number,number,number]))),32,r,8,false),0,0,0,c,k,f);
  if(key==='garage-charger'){
    box(0,.62,0,.11,1.24,.1,dark,'metal');box(0,1.12,.02,.3,.43,.16,'#d9e0e4','metal',true);
    box(0,1.2,.108,.18,.09,.012,'#263f54','glass');box(0,1.31,.11,.12,.009,.008,'#77c2a1','matte');
    tube([[.1,.98,.06],[.26,.73,.15],[.24,.43,.12],[-.14,.43,.14],[-.2,.68,.1],[.12,.99,.1]],.018,'#252d34');
    box(.19,1.04,.1,.05,.14,.06,dark);box(0,.03,0,.34,.06,.32,steel);
  }else if(key==='garage-cabinet'){
    box(0,.68,0,.85,1.25,.45,'#718497','metal',true);
    for(const side of [-1,1]){box(side*.208,.7,.237,.4,1.16,.026,'#718497','metal',true);box(side*.06,.74,.265,.018,.15,.018,steel);for(let i=0;i<5;i++)box(side*.21,.25+i*.027,.254,.23,.008,.007,dark);}
    for(const x of [-.33,.33])for(const z of [-.16,.16])cyl(x,.06,z,.025,.12,dark);
  }else if(key==='car-care-kit'){
    const profile=[[.12,.015],[.155,.02],[.18,.3],[.165,.32],[.15,.3],[.13,.04],[.12,.04]].map(p=>new THREE.Vector2(...p as [number,number]));
    mesh(new THREE.LatheGeometry(profile,40),0,0,0,'#698b9b','matte',true);
    tube([[-.17,.27,0],[-.18,.44,0],[.18,.44,0],[.17,.27,0]],.007,steel);
    box(-.06,.32,.03,.14,.045,.13,'#e0ce89','fabric');box(.05,.34,-.02,.055,.21,.055,'#e8e8dd','matte');box(.05,.46,-.02,.06,.025,.025,dark);
    box(.23,.025,.05,.23,.05,.2,'#9cb5c4','fabric');
  }else if(key==='wheel-stop'){
    const shape=new THREE.Shape();shape.moveTo(-.065,0);shape.lineTo(.065,0);shape.lineTo(.055,.08);shape.lineTo(-.055,.08);shape.closePath();
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:.58,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:2});geometry.translate(0,0,-.29);geometry.rotateY(Math.PI/2);
    mesh(geometry,0,0,0,'#4e5960','matte',true);for(const x of [-.19,.19])box(x,.08,0,.08,.005,.08,'#e2c66f','matte');
  }else if(key==='patio-chair'){
    for(const x of [-.27,.27])for(const z of [-.25,.25])box(x,.23,z,.035,.46,.035,dark);
    for(let i=0;i<6;i++)box(0,.47,-.25+i*.1,.6,.035,.08,wood,'wood',true);
    for(const x of [-.28,.28]){box(x,.76,-.28,.035,.64,.035,dark);box(x,.65,.02,.06,.035,.61,wood,'wood',true);box(x,.56,.2,.032,.18,.032,dark);}
    for(let i=0;i<4;i++)box(0,.67+i*.095,-.28,.6,.07,.03,wood,'wood',true);
    box(0,.51,.02,.49,.06,.44,'#e4dfd4','fabric');
  }else if(key==='patio-table'){
    cyl(0,.72,0,.53,.045,wood,'wood',true);cyl(0,.35,0,.037,.69,dark);
    for(let i=0;i<4;i++){const a=i*Math.PI/2;const foot=box(Math.cos(a)*.19,.032,Math.sin(a)*.19,.42,.034,.065,dark);foot.rotation.y=-a;}
    cyl(.16,.78,-.1,.045,.08,'#f4eee2','ceramic');cyl(-.12,.78,.04,.045,.08,'#f4eee2','ceramic');
  }else if(key==='garden-grill'){
    box(0,.63,0,.94,.12,.5,dark,'metal',true);box(0,.85,-.025,.76,.35,.47,'#516877','metal',true);
    box(0,.83,.224,.55,.045,.035,steel);cyl(0,1.02,.08,.035,.015,steel).rotation.x=Math.PI/2;
    for(const x of [-.36,.36])for(const z of [-.18,.18])box(x,.29,z,.04,.58,.04,dark);
    box(0,.12,0,.78,.035,.43,steel);for(const x of [-.59,.59])box(x,.67,0,.22,.025,.46,steel);
    for(const x of [-.25,0,.25])cyl(x,.61,.27,.03,.024,steel).rotation.x=Math.PI/2;
    for(const x of [-.36,.36])cyl(x,.08,-.18,.075,.044,dark).rotation.z=Math.PI/2;
  }else if(key==='hose-reel'){
    for(const x of [-.19,.19]){box(x,.28,0,.028,.56,.028,dark);cyl(x,.07,.02,.065,.04,dark).rotation.z=Math.PI/2;}
    box(0,.08,0,.43,.03,.32,dark);tube([[-.19,.38,0],[-.19,.72,0],[.19,.72,0],[.19,.38,0]],.015,dark);
    for(let i=0;i<9;i++){const coil=mesh(new THREE.TorusGeometry(.17,.015,8,36),-.135+i*.033,.38,0,'#728e7a','matte',true);coil.rotation.y=Math.PI/2;}
    for(const x of [-.18,.18])cyl(x,.38,0,.21,.025,steel).rotation.z=Math.PI/2;
    tube([[.13,.32,.12],[.26,.18,.17],[.26,.025,.33],[.08,.02,.42]],.014,'#728e7a','matte',true);box(.05,.035,.43,.11,.035,.035,'#aa9771');
  }else if(key==='recycling-bin'){
    box(0,.42,0,.39,.76,.43,'#78928b','matte',true);box(0,.82,0,.43,.065,.47,'#78928b','matte',true);
    box(0,.85,.08,.15,.025,.035,dark);box(0,.53,.223,.12,.12,.008,'#dce5d7','matte');
    for(const x of [-.15,.15])cyl(x,.06,-.16,.06,.034,dark).rotation.z=Math.PI/2;
    for(const x of [-.15,.15])box(x,.81,-.21,.05,.05,.05,dark);
  }else if(key==='patio-rug'){
    box(0,.01,0,2.8,.02,2.35,'#b5b1a0','fabric',true);
    for(const x of [-1.32,1.32])box(x,.022,0,.035,.004,2.18,'#e0dac9','fabric');
    for(const z of [-1.09,1.09])box(0,.022,z,2.64,.004,.035,'#e0dac9','fabric');
  }
  return g;
}
