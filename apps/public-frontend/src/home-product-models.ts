import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {SurfaceKind} from './scene-realism.ts';

type Surfaces={material:(color:string,kind?:SurfaceKind)=>THREE.MeshStandardMaterial};

/** Close-up product geometry for Complete Home, independent of the other room planners. */
export function homeProductModel(kind:string,key:string,surfaces:Surfaces):THREE.Group|null{
 const g=new THREE.Group();g.name='Home product · '+kind;g.userData.detailModel=true;
 const wood='#ad906b',white='#f3f3ed',metal='#7b8a96',dark='#263749';
 const m=(c:string,k:SurfaceKind='matte')=>surfaces.material(c,k);
 function mesh(geometry:THREE.BufferGeometry,x:number,y:number,z:number,c:string,k:SurfaceKind='matte',main=false){const o=new THREE.Mesh(geometry,m(c,k));o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;o.userData.finishRole=main?'main':'detail';g.add(o);return o;}
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:string,k:SurfaceKind='matte',main=false,r=.012)=>mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(r,Math.min(w,h,d)*.35)),x,y,z,c,k,main);
 const cyl=(x:number,y:number,z:number,r:number,h:number,c:string,k:SurfaceKind='metal',main=false,rb=r)=>mesh(new THREE.CylinderGeometry(r,rb,h,40),x,y,z,c,k,main);
 function ball(x:number,y:number,z:number,sx:number,sy:number,sz:number,c:string,k:SurfaceKind='matte',main=false){const o=mesh(new THREE.SphereGeometry(1,28,20),x,y,z,c,k,main);o.scale.set(sx,sy,sz);return o;}
 function lathe(profile:number[][],x:number,y:number,z:number,c:string,k:SurfaceKind='ceramic',main=false,smooth=false){const points=profile.map(([r,h])=>new THREE.Vector2(r,h));const p=smooth?new THREE.SplineCurve(points).getPoints(64):points;return mesh(new THREE.LatheGeometry(p,64),x,y,z,c,k,main);}
 function tube(points:number[][],radius:number,c:string,k:SurfaceKind='metal',main=false){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p as [number,number,number])));return mesh(new THREE.TubeGeometry(curve,40,radius,10,false),0,0,0,c,k,main);}
 function ring(x:number,y:number,z:number,r:number,t:number,c:string,k:SurfaceKind='metal',main=false){const o=mesh(new THREE.TorusGeometry(r,t,10,64),x,y,z,c,k,main);o.rotation.x=Math.PI/2;return o;}
 function bolt(x:number,y:number,z:number,r=.005){const o=cyl(x,y,z,r,.003,metal);o.rotation.x=Math.PI/2;return o;}
 function label(parent:THREE.Mesh,text:string,position:[number,number,number],size:[number,number],axis='top'){parent.userData.productLabel={text,position,size,axis};}

 if(kind==='kettle'){
  lathe([[0,.012],[.105,.012],[.155,.04],[.174,.13],[.168,.23],[.134,.28],[.105,.289],[.1,.276],[.13,.267],[.157,.22],[.16,.13],[.143,.05],[0,.03]],0,0,0,'#b6c7cf','metal',true,true);
  lathe([[0,.299],[.035,.299],[.09,.285],[.11,.282],[.11,.29],[.08,.304],[0,.307]],0,0,0,'#c8d1d6','metal');
  ball(0,.327,0,.034,.026,.034,dark);
  tube([[-.135,.22,0],[-.14,.35,0],[-.09,.43,0],[.08,.43,0],[.14,.35,0],[.135,.22,0]],.023,dark);
  const spout=lathe([[.032,0],[.028,.045],[.022,.11],[.018,.14],[.012,.14],[.015,.11],[.02,.045],[.023,0]],0,0,0,metal,'metal');spout.rotation.z=-1.03;spout.position.set(.144,.16,0);ring(.278,.231,0,.014,.003,dark).rotation.x=0;
 }else if(kind==='stove'){
  box(0,.062,0,.88,.124,.54,'#b6c7cf','metal',true,.018);box(0,.129,-.015,.848,.012,.49,'#283038','matte');
  for(const x of [-.235,.235]){cyl(x,.146,-.035,.112,.025,'#41464b','metal');cyl(x,.163,-.035,.083,.018,dark);ring(x,.158,-.035,.104,.005,metal);
   for(let n=0;n<16;n++){const a=n*Math.PI/8;cyl(x+Math.cos(a)*.092,.16,-.035+Math.sin(a)*.092,.004,.006,'#0c131b');}
   for(const a of [0,Math.PI/2]){const grate=box(x,.191,-.035,.29,.018,.022,dark,'metal');grate.rotation.y=a;}
   const knob=cyl(x,.065,.283,.031,.028,dark);knob.rotation.x=Math.PI/2;box(x,.08,.302,.006,.024,.004,'#dfe4e4');
  }
  for(let n=0;n<9;n++)box(-.32+n*.08,.09,-.275,.045,.016,.004,'#1d2731');
  for(const x of [-.35,.35])for(const z of [-.18,.18])cyl(x,.008,z,.025,.016,'#263749');
 }else if(kind==='fridge'){
  box(0,.866,0,.73,1.7,.72,'#c8d1d6','metal',true,.028);box(0,.875,.361,.678,1.59,.012,'#31434e');
  for(const [y,h]of [[1.285,.756],[.466,.836]]){box(0,y,.383,.684,h,.048,'#ecf0ef','metal',true,.025);tube([[.25,y-.12,.418],[.25,y-.11,.452],[.25,y+.1,.452],[.25,y+.12,.418]],.012,'#b6c7cf');}
  for(const x of [-.27,.27])for(const z of [-.26,.26])cyl(x,.018,z,.025,.036,dark);
  for(let n=0;n<7;n++)box(-.24+n*.08,.075,-.366,.043,.024,.005,'#293843');
  const display=box(0,1.38,.411,.126,.045,.003,'#15202b');label(display,'4°',[0,.001,.003],[.05,.025],'front');
 }else if(kind==='plates'){
  for(let i=0;i<5;i++)lathe([[0,.003],[.09,.003],[.105,.008],[.155,.027],[.178,.031],[.182,.036],[.177,.041],[.15,.035],[.102,.015],[0,.013]],0,i*.021,0,white,'ceramic',true,true);
 }else if(kind==='knives'){
  const block=box(0,.124,0,.19,.248,.17,wood,'wood',true,.008);block.rotation.x=-.08;
  for(let n=0;n<3;n++){const x=-.058+n*.058;box(x,.252,-.012,.03,.006,.078,'#343029');const blade=box(x,.284,-.012,.024,.07,.005,'#c8d1d6','metal');blade.rotation.x=-.08;const handle=box(x,.363+n*.012,-.006,.032,.11,.022,dark,'matte',false,.008);handle.rotation.x=-.08;for(const y of [.337,.38])bolt(x,y+n*.012,.007,.003);}
 }else if(kind==='board'){
  const shape=new THREE.Shape();const w=.4,h=.28,r=.025;shape.moveTo(-w/2+r,-h/2);shape.lineTo(w/2-r,-h/2);shape.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);shape.lineTo(w/2,h/2-r);shape.quadraticCurveTo(w/2,h/2,w/2-r,h/2);shape.lineTo(-w/2+r,h/2);shape.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);shape.lineTo(-w/2,-h/2+r);shape.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);
  const hole=new THREE.Path();hole.absarc(.158,.098,.012,0,Math.PI*2,true);shape.holes.push(hole);const board=mesh(new THREE.ExtrudeGeometry(shape,{depth:.025,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.002,bevelThickness:.002}),0,.027,0,'#c8ae7e','wood',true);board.rotation.x=Math.PI/2;
  tube([[-.162,.031,-.102],[-.168,.031,.09],[-.14,.031,.107],[.135,.031,.107]],.0015,'#a78b65','wood');
 }else if(kind==='utensils'){
  lathe([[0,0],[.058,0],[.073,.015],[.083,.205],[.08,.22],[.071,.22],[.065,.027],[0,.022]],0,0,0,white,'ceramic',true,true);
  for(const [x,z,tilt]of [[-.038,0,-.12],[.018,.015,.08],[.04,-.02,.16]] as const){const stem=cyl(x,.294,z,.006,.24,wood,'wood');stem.rotation.z=tilt;const spoon=ball(x-tilt*.12,.424,z,.022,.041,.009,wood,'wood');spoon.rotation.z=tilt;}
  box(-.01,.31,-.035,.009,.22,.009,dark);const shape=new THREE.Shape();shape.moveTo(-.027,0);shape.lineTo(.027,0);shape.lineTo(.024,.065);shape.lineTo(-.024,.065);shape.closePath();for(const x of [-.014,0,.014]){const slot=new THREE.Path();slot.moveTo(x-.003,.015);slot.lineTo(x-.003,.052);slot.lineTo(x+.003,.052);slot.lineTo(x+.003,.015);slot.closePath();shape.holes.push(slot);}mesh(new THREE.ExtrudeGeometry(shape,{depth:.004,bevelEnabled:false}),-.01,.414,-.037,dark);
 }else if(kind==='soap'){
  lathe([[0,0],[.041,0],[.053,.015],[.053,.18],[.049,.2],[.024,.22],[.022,.245],[0,.245]],0,0,0,'#c7b79d','ceramic',true,true);
  cyl(0,.249,0,.027,.022,metal);cyl(0,.279,0,.011,.046,metal);tube([[0,.3,0],[.03,.304,0],[.068,.304,0],[.075,.292,0]],.007,metal);ring(0,.239,0,.025,.002,dark);
 }else if(kind==='mirror'){
  const backing=cyl(0,0,0,.34,.025,'#80694d','wood',true);backing.rotation.x=Math.PI/2;
  const face=mesh(new THREE.CircleGeometry(.318,80),0,0,.014,'#f1f1ec','metal');face.material=face.material.clone();face.material.metalness=1;face.material.roughness=.035;face.material.envMapIntensity=1.1;
  const frame=mesh(new THREE.TorusGeometry(.33,.012,12,80),0,0,.012,wood,'wood',true);frame.rotation.x=0;
  for(const x of [-.11,.11]){const bracket=box(x,.1,-.026,.035,.05,.01,metal,'metal');bolt(x,.1,-.033);}
 }else if(kind==='bath'){
  const body=lathe([[0,.015],[.36,.015],[.49,.06],[.59,.4],[.64,.575],[.635,.615],[.61,.635],[.584,.611],[.55,.49],[.46,.245],[.35,.175],[0,.175]],0,0,0,white,'ceramic',true,true);body.scale.z=1.44;
  cyl(0,.178,.21,.026,.004,metal);const overflow=mesh(new THREE.CircleGeometry(.019,24),0,.483,-.793,metal,'metal');overflow.rotation.x=-.4;
  tube([[.52,0,-.64],[.52,.52,-.64],[.49,.72,-.62],[.36,.735,-.55],[.28,.68,-.48]],.018,metal);cyl(.52,.025,-.64,.045,.05,metal);
 }else if(kind==='toilet'){
  const body=lathe([[0,.014],[.12,.014],[.15,.04],[.12,.15],[.14,.23],[.218,.32],[.23,.393],[.22,.42],[.188,.412],[.16,.35],[.13,.3],[0,.297]],0,0,.12,white,'ceramic',true,true);body.scale.z=1.3;
  box(0,.637,-.17,.416,.43,.19,white,'ceramic',true,.04);box(0,.858,-.17,.43,.025,.205,white,'ceramic',true,.01);cyl(.097,.875,-.17,.026,.007,metal);
  const seat=lathe([[.155,0],[.215,0],[.226,.012],[.218,.027],[.153,.027],[.146,.014],[.155,0]],0,.422,.12,white,'ceramic',true);seat.scale.z=1.36;
  const water=cyl(0,.31,.12,.12,.002,'#b8ced0','glass');water.scale.z=1.25;
 }else if(kind==='towels'){
  for(let n=0;n<3;n++){const color=['#dde5db','#b6c8d6','#e9e3dc'][n];box(0,.034+n*.065,0,.32,.06,.24,color,'fabric',true,.028);for(const x of [-.147,.147])tube([[x,.026+n*.065,-.09],[x,.013+n*.065,0],[x,.026+n*.065,.09]],.002,color,'fabric',true);box(0,.05+n*.065,.116,.28,.006,.003,'#d2d6ce','fabric');}
 }else if(kind==='bench'){
  box(0,.481,0,1.5,.15,.55,'#a0afc5','fabric',true,.055);box(0,.395,0,1.47,.04,.5,wood,'wood');
  for(const x of [-.64,.64]){for(const z of [-.2,.2]){const leg=box(x,.19,z,.064,.38,.064,wood,'wood');leg.rotation.z=-x*.025;}box(x,.16,0,.045,.035,.42,wood,'wood');}
  box(0,.16,-.19,1.28,.03,.03,wood,'wood');for(const z of [-.248,.248])tube([[-.67,.512,z],[0,.516,z],[.67,.512,z]],.0028,'#71899d','fabric');
 }else if(kind==='coatrack'){
  lathe([[0,0],[.065,0],[.055,.08],[.03,.12],[.025,1.62],[.033,1.7],[0,1.724]],0,0,0,wood,'wood',true,true);
  for(let n=0;n<3;n++){const angle=n*Math.PI*2/3,dx=Math.cos(angle),dz=Math.sin(angle);tube([[dx*.02,.21,dz*.02],[dx*.12,.11,dz*.12],[dx*.32,.025,dz*.32]],.022,wood,'wood',true);}
  for(let n=0;n<6;n++){const angle=n*Math.PI/3,y=n%2?1.55:1.31,dx=Math.cos(angle),dz=Math.sin(angle);tube([[dx*.02,y-.06,dz*.02],[dx*.18,y,dz*.18],[dx*.23,y+.13,dz*.23]],.015,wood,'wood',true);ball(dx*.23,y+.132,dz*.23,.019,.019,.019,wood,'wood',true);}
 }else if(kind==='umbrella'){
  cyl(0,.025,0,.192,.05,'#4a6077','metal',true);cyl(0,.052,0,.167,.012,dark);for(const y of [.08,.45])ring(0,y,0,.178,.008,'#7b8a96','metal',true);
  for(let n=0;n<16;n++){const a=n*Math.PI/8;cyl(Math.cos(a)*.178,.265,Math.sin(a)*.178,.004,.37,'#587595','metal',true);}
  for(const [x,z]of [[-.07,-.025],[.065,.045]]){cyl(x,.46,z,.008,.8,dark);lathe([[0,0],[.017,.03],[.035,.24],[.026,.43],[.01,.46],[0,.46]],x,.18,z,'#344760','fabric');tube([[x,.82,z],[x,.89,z],[x+.04,.92,z],[x+.075,.885,z],[x+.065,.85,z]],.012,wood,'wood');}
 }else if(kind==='wardrobe'||kind==='dresser'||kind==='shelf'){
  if(kind==='wardrobe'){
   box(0,.94,-.017,.85,1.78,.47,wood,'wood',true);box(0,.074,0,.79,.12,.44,'#80694d','wood');
   for(const x of [-.209,.209]){box(x,.956,.243,.412,1.694,.039,'#ad906b','wood',true,.008);box(x,.956,.265,.364,1.642,.009,'#bba17d','wood',true,.004);tube([[Math.sign(x)*.055,.86,.275],[Math.sign(x)*.055,.87,.302],[Math.sign(x)*.055,1.05,.302],[Math.sign(x)*.055,1.06,.275]],.009,metal);}
   for(const x of [-.35,.35])for(const y of [.2,1.64])bolt(x,y,.27,.004);
  }else if(kind==='dresser'){
   box(0,.5,0,.95,.95,.48,wood,'wood',true);box(0,.984,0,.98,.04,.51,'#bba17d','wood',true);
   for(const y of [.235,.514,.793]){box(0,y,.268,.88,.264,.035,'#bba17d','wood',true,.009);tube([[-.085,y,.29],[-.075,y,.318],[.075,y,.318],[.085,y,.29]],.007,metal);}
   for(const x of [-.37,.37])for(const z of [-.16,.16])cyl(x,.028,z,.025,.055,'#80694d','wood');
  }else{
   for(const x of [-.42,.42])box(x,.71,0,.047,1.42,.38,wood,'wood',true);box(0,.71,-.184,.83,1.42,.014,'#bba17d','wood',true);for(const y of [.06,.47,.9,1.385])box(0,y,0,.88,.034,.38,wood,'wood',true);
   for(const [base,count]of [[.49,7],[.92,5]])for(let n=0;n<count;n++){const height=.23+(n%3)*.035,x=-.31+n*.085,color=['#6c7b6b','#6d809b','#bfa981','#887b72'][n%4];const cover=box(x,base+height/2,-.012,.062,height,.245,color);box(x+.002,base+height/2,-.008,.047,height-.012,.23,'#e1dcd2');box(x,base+.05,.12,.045,.006,.002,'#c6baa1');if(n===count-1){cover.rotation.z=-.12;}}
  }
 }else if(kind==='desk'){
  box(0,.89,0,2.35,.08,.75,wood,'wood',true,.018);for(const x of [-1.04,1.04])for(const z of [-.275,.275]){const leg=box(x,.43,z,.065,.86,.065,'#80694d','wood');leg.rotation.z=x*.012;}
  for(const z of [-.27,.27])box(0,.81,z,2.09,.08,.032,wood,'wood');box(.67,.792,.02,.53,.12,.54,wood,'wood');box(.67,.79,.299,.5,.105,.024,'#bba17d','wood',true);box(.67,.79,.318,.14,.012,.015,metal,'metal');ring(-.86,.932,-.22,.028,.004,dark);cyl(-.86,.931,-.22,.023,.002,'#1c2731');
 }else if(kind==='bed'){
  for(const x of [-.7,.7])box(x,.26,0,.1,.2,2,wood,'wood',true);for(const z of [-.95,.95])box(0,.26,z,1.5,.2,.1,wood,'wood',true);
  for(const x of [-.65,.65])for(const z of [-.85,.85])box(x,.14,z,.085,.28,.085,'#80694d','wood');
  box(0,.64,-.98,1.5,.84,.065,wood,'wood',true);for(const y of [.4,.64,.88])box(0,y,-.938,1.37,.224,.025,'#bba17d','wood',true);
  for(let n=0;n<11;n++)box(0,.351,-.82+n*.164,1.31,.024,.075,'#c8ae7e','wood');
  for(const x of [-.706,.706])for(const y of [.22,.29])bolt(x,y,.998,.005);
 }else if(kind==='lamp'||kind==='floorlamp'){
  const tall=kind==='floorlamp',stem=tall?1.28:.39,shadeY=tall?1.49:.5,top=tall?.16:.1,bottom=tall?.3:.23,shadeH=tall?.28:.22;
  lathe([[0,0],[tall?.215:.125,0],[tall?.22:.13,.012],[tall?.2:.115,.04],[0,.045]],0,0,0,tall?dark:wood,tall?'metal':'wood',true,true);
  cyl(0,stem/2+.04,0,tall?.015:.012,stem,tall?metal:wood,tall?'metal':'wood',true);
  const shade=lathe([[bottom,-shadeH/2],[top,shadeH/2],[top-.003,shadeH/2],[bottom-.003,-shadeH/2]],0,shadeY,0,tall?'#e4d9bb':'#e6c27f','fabric',true);shade.material=shade.material.clone();shade.material.side=THREE.DoubleSide;shade.userData.practicalShade=true;
  for(const [y,r]of [[shadeY-shadeH/2,bottom],[shadeY+shadeH/2,top]])ring(0,y,0,r,.003,'#c6bfa4','fabric');
  for(const angle of [0,Math.PI*2/3,Math.PI*4/3])tube([[0,shadeY-.03,0],[Math.cos(angle)*bottom,shadeY-shadeH/2,Math.sin(angle)*bottom]],.0025,metal);
  cyl(0,shadeY-.09,0,.022,.055,'#f6f6f0','ceramic');const bulb=ball(0,shadeY-.027,0,.033,.044,.033,'#fff8e5','ceramic');bulb.material=bulb.material.clone();bulb.material.emissive.set('#ffd8a4');bulb.material.emissiveIntensity=.14;
 }else if(kind==='headphones'){
  const band=mesh(new THREE.TorusGeometry(.177,.019,16,72,Math.PI),0,.235,0,dark,'matte',true);band.rotation.z=0;
  const padding=mesh(new THREE.TorusGeometry(.153,.009,12,64,Math.PI),0,.235,.001,'#52616b','fabric');padding.rotation.z=0;
  for(const side of [-1,1]){const cup=box(side*.17,.176,0,.055,.168,.118,'#6a86ab','matte',true,.032);cup.rotation.z=-side*.07;const pad=mesh(new THREE.TorusGeometry(.048,.013,12,48),side*.142,.176,0,'#1f2a35','fabric');pad.rotation.y=Math.PI/2;pad.scale.y=1.37;
   const inner=box(side*.14,.176,0,.008,.12,.071,'#1a2735','fabric');tube([[side*.167,.255,0],[side*.181,.267,0],[side*.18,.293,0]],.006,metal);label(cup,side>0?'R':'L',[side*.03,0,.005],[.022,.023],side>0?'right':'left');
  }
  for(const side of [-1,1])cyl(side*.177,.12,.054,.006,.004,dark).rotation.x=Math.PI/2;
 }else if(kind==='keyboard'){
  const chassis=box(0,.026,0,.62,.052,.21,'#bfcbd7','metal',true,.012);box(0,.052,0,.6,.012,.192,'#263749');
  const rows=['1234567890-=','QWERTYUIOP[]','ASDFGHJKL;','ZXCVBNM,./'];for(let row=0;row<rows.length;row++){const y=.066+(3-row)*.0015,z=-.072+row*.041;for(let column=0;column<rows[row].length;column++){const x=-.267+column*.0435+(row>1?.012:0),keycap=box(x,y,z,.038,.021,.035,white,'matte',false,.004);label(keycap,rows[row][column],[0,.011,0],[.025,.023]);}}
  for(const x of [-.26,.26])for(const z of [-.07,.07])box(x,.003,z,.027,.006,.022,dark);
  const space=box(0,.066,.091,.235,.02,.019,white);for(const x of [-.268,-.222,.222,.268])box(x,.066,.091,.036,.02,.019,white);
  const indicator=ball(.278,.066,-.073,.0025,.0025,.0025,'#96cfa7');indicator.material=indicator.material.clone();indicator.material.emissive.set('#6a9d79');indicator.material.emissiveIntensity=.4;
 }else if(kind==='organizer'){
  box(0,.009,0,.4,.018,.25,'#b59d76','wood',true,.006);for(const x of [-.192,.192])box(x,.066,0,.016,.13,.25,wood,'wood',true,.004);for(const z of [-.117,.117])box(0,.066,z,.37,.13,.016,wood,'wood',true,.004);box(.035,.062,0,.012,.12,.224,wood,'wood',true,.003);
  box(-.083,.075,0,.14,.045,.178,'#e5dfd0');for(let n=0;n<4;n++)box(-.083,.059+n*.01,.005,.132,.003,.164,'#f3f3ed');for(const [x,z]of [[.085,0],[.12,.045],[.16,-.04]]){const pencil=cyl(x,.16,z,.003,.22,wood,'wood');pencil.rotation.z=x*.4;}
 }else if(kind==='tv'){
  box(0,.44,0,1.45,.86,.052,dark,'matte',true,.012);const screen=box(0,.449,.029,1.407,.797,.004,'#0b1621','glass');screen.material=screen.material.clone();screen.material.opacity=1;screen.material.transparent=false;screen.material.roughness=.16;screen.material.metalness=.15;
  box(0,.012,.03,1.31,.016,.01,'#344760','metal');for(const side of [-1,1]){const foot=box(side*.455,-.047,.035,.065,.025,.28,dark,'metal');foot.rotation.y=-side*.25;tube([[side*.43,.02,0],[side*.455,-.035,.035]],.012,dark,'metal');}
  for(let n=0;n<12;n++)box(-.45+n*.08,.63,-.03,.048,.004,.004,'#162434');const led=ball(.61,.018,.036,.002,.002,.002,'#83b797');
 }else if(kind==='chair'){
  const seat=box(0,.557,0,.61,.125,.56,'#6682a3','fabric',true,.052);
  const back=box(0,.946,.228,.56,.66,.095,'#5c7698','fabric',true,.04);back.rotation.x=-.095;
  const frame=box(0,.946,.282,.59,.68,.034,dark,'matte',false,.025);frame.rotation.x=-.095;
  tube([[0,.54,.16],[0,.63,.22],[0,.82,.31],[0,1.05,.3]],.027,dark,'metal');box(0,.86,.174,.45,.07,.036,'#526e94','fabric',true,.025);
  for(const side of [-1,1]){box(side*.325,.739,.005,.061,.052,.37,dark,'matte',false,.018);tube([[side*.28,.53,.14],[side*.318,.6,.14],[side*.325,.714,.08]],.013,metal);cyl(side*.32,.67,.15,.015,.021,dark).rotation.x=Math.PI/2;}
  cyl(0,.318,0,.027,.446,metal);cyl(0,.176,0,.049,.23,dark);cyl(0,.517,0,.085,.045,dark);box(.2,.501,.07,.14,.018,.024,dark);
  for(let n=0;n<5;n++){const a=n*Math.PI*2/5,dx=Math.cos(a),dz=Math.sin(a);tube([[0,.14,0],[dx*.17,.114,dz*.17],[dx*.326,.075,dz*.326]],.017,metal);for(const sign of [-1,1]){const wheel=cyl(dx*.33,.046,dz*.33+sign*.021,.046,.02,dark);wheel.rotation.z=Math.PI/2;}ball(dx*.33,.086,dz*.33,.025,.016,.025,dark);}
 }
 else return null;
 // Batch repeated fixed parts by material while preserving colour targets and label anchors.
 const batches=new Map<string,THREE.Mesh[]>();for(const child of g.children){if(!(child instanceof THREE.Mesh)||child.userData.productLabel)continue;const token=(child.material as THREE.Material).uuid+':'+child.userData.finishRole;if(!batches.has(token))batches.set(token,[]);batches.get(token)!.push(child);}
 for(const parts of batches.values()){if(parts.length<3)continue;const geometries=parts.map(part=>{part.updateMatrix();const cloned=part.geometry.clone();const geometry=cloned.index?cloned.toNonIndexed():cloned;if(geometry!==cloned)cloned.dispose();return geometry.applyMatrix4(part.matrix);});const merged=mergeGeometries(geometries);for(const geometry of geometries)geometry.dispose();if(!merged)continue;const result=new THREE.Mesh(merged,parts[0].material);result.userData.finishRole=parts[0].userData.finishRole;result.castShadow=result.receiveShadow=true;g.add(result);for(const part of parts){g.remove(part);part.geometry.dispose();}}
 return g;
}
