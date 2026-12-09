import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createRenderer,nextTick,reactive,h} from 'vue';
import {HOME_OUTDOOR_ITEMS,isOutdoorKey} from '../../../packages/api-contracts/src/home-outdoor.ts';
import {HOME_ITEMS} from '../../../packages/api-contracts/src/home-catalog.ts';
import {buildHome,homeSelection} from './home3d-model.ts';
import {defaultOutdoorSelection,outdoorSelectionKeys} from './home-outdoor-data.ts';
import {bundleQuote} from './room-bundle-data.ts';
import {parseHomeProductColors} from './home-style.ts';
import {disposeRoomTextures} from './scene-realism.ts';
import {HomeOutdoorShop} from './home-outdoor-shop.ts';
import {outdoorText} from './home-outdoor-labels.ts';
import {language} from '../../../packages/ui/src/language.ts';

const catalog=HOME_OUTDOOR_ITEMS.map((i,n)=>({id:'outdoor-'+n,code:'G-'+n,name:i.name,price:i.price,stock:i.stock,description:'Outdoor catalog product'}));
function release(object){disposeRoomTextures(object);const materials=new Set();object.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});for(const m of materials)m.dispose();}

test('four outdoor areas have sixteen buyable products, twenty-five selectable instances and valid geometry',()=>{
 const home=buildHome();try{assert.equal(home.items.size,48);assert.equal(HOME_ITEMS.length,48);assert.equal(home.outdoor.products.size,16);assert.equal([...home.outdoor.products.values()].flat().length,25);home.show('exterior');for(const item of HOME_OUTDOOR_ITEMS){const instances=home.outdoor.products.get(item.key);assert.equal(instances.length,item.quantity);for(const [index,group]of instances.entries()){assert.equal(group.userData.outdoorInstance,index);assert.equal(homeSelection(group).product,item.key);assert.ok(group.visible);let finishes=0;group.traverse(o=>{if(o instanceof THREE.Mesh){assert.equal(homeSelection(o).product,item.key);o.geometry.computeBoundingBox();assert.ok(Number.isFinite(o.geometry.boundingBox.max.x));if(o.userData.productFinish)finishes++;}});assert.ok(finishes>0,item.key);}}assert.equal(home.outdoor.garden.parent,home.exterior);const bounds=new THREE.Box3().setFromObject(home.outdoor.garden);assert.ok(bounds.max.z<8.1&&bounds.min.x>-6.7);}finally{release(home.scene);}
});
test('outdoor inspection isolates the selected instance and exterior restoration respects bundle deletions',()=>{
 const home=buildHome();try{home.outdoor.setIncluded(['porch-light','garden-bench']);home.show('exterior');assert.ok(home.outdoor.products.get('porch-planter').every(g=>!g.visible));assert.equal(home.showProduct('porch-planter',1),true);assert.deepEqual(home.exterior.children.filter(o=>o.visible),[home.outdoor.products.get('porch-planter')[1]]);assert.ok([...home.rooms.values()].every(r=>!r.visible));home.show('exterior');assert.ok(home.outdoor.products.get('porch-planter').every(g=>!g.visible));assert.ok(home.outdoor.products.get('porch-light').every(g=>g.visible));home.outdoor.setIncluded([]);home.show('exterior');assert.ok([...home.outdoor.products.values()].flat().every(g=>!g.visible));home.outdoor.setIncluded(HOME_OUTDOOR_ITEMS.map(i=>i.key));home.show('exterior');assert.ok([...home.outdoor.products.values()].flat().every(g=>g.visible));home.show('living');assert.equal(home.exterior.visible,false);}finally{release(home.scene);}
});
test('porch and path lights turn fully off and on without changing indoor lights',()=>{
 const home=buildHome();try{const outside=[],inside=[];home.scene.traverse(o=>{if(o instanceof THREE.PointLight)(o.userData.outdoorLight?outside:inside).push(o);});assert.equal(outside.length,8);const before=inside.map(l=>l.intensity);home.outdoor.setLights(true);assert.ok(outside.every(l=>l.intensity===1.6));home.outdoor.setLights(false);assert.ok(outside.every(l=>l.intensity===0));assert.deepEqual(inside.map(l=>l.intensity),before);}finally{release(home.scene);}
});
test('outdoor bundle uses current catalog prices and stock and resolves missing references without mixing indoor products',()=>{
 const lines=defaultOutdoorSelection(catalog),quote=bundleQuote(catalog,lines);assert.equal(quote.available,true);assert.equal(quote.pieces,25);assert.equal(quote.total,366100);assert.equal(lines.length,16);assert.equal(outdoorSelectionKeys(lines,catalog).length,16);assert.equal(outdoorSelectionKeys(defaultOutdoorSelection([]),[]).length,16);assert.deepEqual(outdoorSelectionKeys([],catalog),[]);assert.equal(bundleQuote(catalog.map(p=>({...p,stock:0})),lines).available,false);const expensive=catalog.map(p=>({...p,price:p.price+100}));assert.equal(bundleQuote(expensive,lines).total,368600);assert.equal(isOutdoorKey('stove'),false);
});
test('outdoor finishes save independently and reject invalid or unknown product keys',()=>{
 const parsed=parseHomeProductColors(JSON.stringify({'porch-light':'#223344','porch-planter':'#bb9988',plant:'#556677','flower-bed':'bad',unknown:'#ffffff'}));assert.deepEqual(parsed,{'porch-light':'#223344','porch-planter':'#bb9988',plant:'#556677'});
});
test('outdoor shopping labels adapt to all four supported languages',()=>{
 const before=language.value;try{for(const locale of ['en','ja','ta','zh']){language.value=locale;for(const key of ['title','garden','review','lightsOn','lightsOff','enter','entering','skip','sevenRooms','areas','parking','backyard','side','carNote',...HOME_OUTDOOR_ITEMS.map(i=>i.key)])assert.notEqual(outdoorText(key),key);}}finally{language.value=before;}
});
test('outdoor product buttons call the real selection, inspection and cart callbacks',async()=>{
 const {node,renderer}=outdoorHarness();
 const before=language.value;language.value='en';const called=[],root=node('root'),app=renderer.createApp(HomeOutdoorShop,{products:catalog,selectedKey:'porch-light',color:'#344760',onSelect:key=>called.push(['select',key]),onInspect:key=>called.push(['inspect',key]),onReturn:()=>{},onEnter:()=>{},onZone:()=>{},onGarden:()=>called.push(['garden']),onLights:()=>called.push(['lights']),onAdd:p=>called.push(['add',p.id]),onView:()=>{},onColor:()=>{},onSave:()=>{},onReset:()=>{}});
 try{app.mount(root);await nextTick();const nodes=[];const walk=n=>{nodes.push(n);n.children.forEach(walk);};walk(root);const button=text=>nodes.find(n=>n.tag==='button'&&n.text===text);button('Add to cart').props.onClick();button('Inspect in 3D').props.onClick();button('Explore garden').props.onClick();button('Turn lights on').props.onClick();const bench=nodes.find(n=>n.tag==='button'&&n.children.some(c=>c.text==='Garden bench'));bench.props.onClick();assert.deepEqual(called,[['add','outdoor-0'],['inspect','porch-light'],['garden'],['lights'],['select','garden-bench']]);}finally{app.unmount();language.value=before;}
});

test('parking car is detailed, batched and clear of the walkway; new goods stay in their outdoor areas',()=>{
 const home=buildHome();try{
  home.show('exterior');const car=home.outdoor.car,bounds=new THREE.Box3().setFromObject(car);
  assert.ok(bounds.min.x>3.6&&bounds.max.x<6.1);assert.ok(bounds.min.z>4.5&&bounds.max.z<9.5);
  assert.ok(bounds.max.y-bounds.min.y>1.4&&bounds.max.y-bounds.min.y<1.7);
  assert.equal(car.userData.homeParking,true);assert.equal(homeSelection(car).product,undefined);
  const meshes=[];car.traverse(o=>{if(o instanceof THREE.Mesh){meshes.push(o);for(const value of o.geometry.attributes.position.array)assert.ok(Number.isFinite(value));}});
  assert.ok(meshes.length<20,'car details are merged into material batches');assert.ok(meshes.some(m=>m.material.color.getHexString()==='244d68'&&m.geometry.attributes.position.count>1000),'painted body and roof survive geometry batching');assert.ok(meshes.some(m=>m.material.color.getHexString()==='b9c4c8'),'wheel rims and bright trim survive batching');
  const parking=new THREE.Box3().setFromObject(home.outdoor.parking);assert.ok(parking.min.x>1.8,'doorway and entrance path remain clear');
  for(const item of HOME_OUTDOOR_ITEMS){for(const group of home.outdoor.products.get(item.key)){const b=new THREE.Box3().setFromObject(group);assert.equal(group.userData.outdoorZone,item.zone);if(item.zone==='backyard')assert.ok(b.max.z< -4.3&&b.min.z> -7.9,item.key);if(item.zone==='side')assert.ok(b.min.x>6.5&&b.max.x<8.4,item.key);if(item.zone==='parking')assert.ok(b.min.x>1.8&&b.max.z<9.8,item.key);}}
  // Every new SKU can be selected, isolated, restored and quoted through the existing cart contract.
  for(const item of HOME_OUTDOOR_ITEMS.filter(i=>i.zone!=='front')){assert.equal(home.showProduct(item.key),true);assert.deepEqual(home.exterior.children.filter(o=>o.visible),[home.outdoor.products.get(item.key)[0]]);home.show('exterior');}
 }finally{release(home.scene);}
});

function outdoorHarness(){ const node=(tag,text='')=>({tag,text,children:[],props:{},parent:null});const renderer=createRenderer({createElement:tag=>node(tag),createText:text=>node('#text',text),createComment:text=>node('#comment',text),setText:(n,t)=>{n.text=t;},setElementText:(n,t)=>{n.text=t;n.children=[];},parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]??null,insert:(n,p,anchor)=>{if(n.parent){const i=n.parent.children.indexOf(n);if(i>=0)n.parent.children.splice(i,1);}n.parent=p;const i=anchor?p.children.indexOf(anchor):-1;if(i<0)p.children.push(n);else p.children.splice(i,0,n);},remove:n=>{if(n.parent)n.parent.children.splice(n.parent.children.indexOf(n),1);},patchProp:(n,k,_old,value)=>{n.props[k]=value;}});
 return {node,renderer};}

test('all ten new area products dispatch their catalog rows to cart, and the highlighted entrance remains accessible',async()=>{
 const before=language.value;language.value='en';const {node,renderer}=outdoorHarness(),root=node('root'),calls=[],state=reactive({zone:'front',selectedKey:'',entering:false});
 const app=renderer.createApp({setup:()=>()=>h(HomeOutdoorShop,{...state,products:catalog,onSelect:key=>state.selectedKey=key,onInspect:key=>calls.push(['inspect',key]),onReturn:()=>{},onEnter:()=>calls.push(['enter']),onGarden:()=>state.zone='front',onZone:zone=>{state.zone=zone;state.selectedKey='';},onLights:()=>{},onAdd:p=>calls.push(['add',p.id]),onView:()=>{},onColor:()=>{},onSave:()=>{},onReset:()=>{}})});
 const nodes=()=>{const all=[];const walk=n=>{all.push(n);n.children.forEach(walk);};walk(root);return all;};
 const text=n=>n.text+n.children.map(text).join('');const button=label=>nodes().find(n=>n.tag==='button'&&text(n)===label);
 try{app.mount(root);await nextTick();
  const enter=nodes().find(n=>n.props.class==='home-enter-cta');assert.equal(enter.props.type,'button');assert.ok(text(enter).includes('Enter home'));enter.props.onClick();assert.deepEqual(calls,[['enter']]);
  for(const zone of ['parking','backyard','side']){
   button(outdoorText(zone)).props.onClick();await nextTick();
   const grid=nodes().find(n=>n.props.class==='home-outdoor-grid');assert.equal(grid.children.length,HOME_OUTDOOR_ITEMS.filter(i=>i.zone===zone).length);
   for(const item of HOME_OUTDOOR_ITEMS.filter(i=>i.zone===zone)){
    button(item.icon+outdoorText(item.key)).props.onClick();await nextTick();
    assert.equal(button('Add to cart').props.disabled,false);button('Add to cart').props.onClick();button('Inspect in 3D').props.onClick();
    assert.deepEqual(calls.slice(-2),[['add',catalog.find(p=>p.name===item.name).id],['inspect',item.key]]);
   }
  }
  assert.equal(calls.filter(c=>c[0]==='add').length,10);
  state.entering=true;await nextTick();assert.equal(nodes().find(n=>n.props.class==='home-enter-cta').props.disabled,true);
 }finally{app.unmount();language.value=before;}
});
const {outdoorProductDirection}=await import('./home-outdoor-camera.ts');
test('backyard and side product close-ups approach from outside the house',()=>{
 for(const item of HOME_OUTDOOR_ITEMS){const direction=outdoorProductDirection(item.key);assert.ok(Math.abs(direction.length()-1)<1e-6);assert.ok(direction.y>0);if(item.zone==='backyard')assert.ok(direction.z<0);if(item.zone==='side')assert.ok(direction.x>.75);if(['front','parking'].includes(item.zone))assert.ok(direction.z>0);}
});
