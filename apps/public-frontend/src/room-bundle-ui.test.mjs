import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createRenderer,nextTick} from 'vue';
import {language} from '../../../packages/ui/src/language.ts';
// CSS is compiled by Vite; this test exercises the actual modal's cart/confirmation callbacks.
const hooks=registerHooks({load(url,context,next){if(url.endsWith('.css'))return {format:'module',source:'export default {}',shortCircuit:true};return next(url,context);}});
const {RoomBundle}=await import('./room-bundle.ts');
test('room purchase passes its name and quantities, and shows Added to cart inside the modal',async()=>{
 const previousDocument=globalThis.document,before=language.value;language.value='en';
 function node(tag,text=''){const result={tag,text,children:[],props:{},parent:null,className:'',hidden:false,textContent:'',setAttribute(key,value){this.props[key]=value;},append(child){child.parent=this;this.children.push(child);},remove(){if(this.parent){const i=this.parent.children.indexOf(this);if(i>=0)this.parent.children.splice(i,1);this.parent=null;}},focus(){},showModal(){this.open=true;},close(){this.open=false;},querySelector(){return null;}};return result;}
 globalThis.document={activeElement:{focus(){}},createElement:tag=>node(tag)};
 const renderer=createRenderer({createElement:tag=>node(tag),createText:text=>node('#text',text),createComment:text=>node('#comment',text),setText:(n,text)=>n.text=text,setElementText:(n,text)=>{n.text=text;n.children=[];},parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1],insert:(n,p,anchor)=>{n.remove();n.parent=p;const i=anchor?p.children.indexOf(anchor):-1;if(i<0)p.children.push(n);else p.children.splice(i,0,n);},remove:n=>n.remove(),patchProp:(n,key,_old,value)=>n.props[key]=value});
 let accept=true;const calls=[],root=node('root'),product={id:'lamp',name:'Reading lamp',price:1200,stock:4};
 const app=renderer.createApp(RoomBundle,{roomKey:'study',title:'Study room',products:[product],choices:[product],initialItems:[{productId:'lamp',quantity:2}],onAddRoom:(items,info)=>{calls.push({items,info});return accept;}});
 const all=()=>{const nodes=[];const walk=n=>{nodes.push(n);n.children.forEach(walk);};walk(root);return nodes;};
 try{app.mount(root);all().find(n=>n.tag==='button'&&n.text==='Buy entire room').props.onClick();await nextTick();await nextTick();
  const add=all().find(n=>n.tag==='button'&&n.text==='Add entire room to cart');assert.ok(add);assert.equal(add.props.disabled,false);add.props.onClick();await nextTick();
  assert.deepEqual(calls[0].info,{key:'study',name:'Study room'});assert.deepEqual(calls[0].items.map(p=>p.id),['lamp','lamp']);
  const dialog=all().find(n=>n.tag==='dialog'),toast=dialog.children.find(n=>n.className==='local-cart-toast');assert.ok(toast);assert.equal(toast.hidden,false);assert.match(toast.textContent,/Added to cart/);assert.equal(toast.props.role,'status');
  accept=false;add.props.onClick();await nextTick();assert.ok(!dialog.children.some(n=>n.className==='local-cart-toast'),'failed additions do not retain a success toast');
 }finally{app.unmount();globalThis.document=previousDocument;language.value=before;hooks.deregister();}
});
