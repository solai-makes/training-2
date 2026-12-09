import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createRenderer,nextTick,createSSRApp} from 'vue';
import {renderToString} from 'vue/server-renderer';
import {language} from '../../../packages/ui/src/language.ts';
import {walkText} from './home-walk-labels.ts';
const hooks=registerHooks({load(url,context,next){
 if(url.endsWith('.css'))return {format:'module',source:'export default {}',shortCircuit:true};
 if(url.endsWith('/home-walk-view.ts'))return {format:'module',shortCircuit:true,source:`export function mountHomeWalk(host,options){
 const state=globalThis.__walkTest;state.mounted++;if(state.fail)throw Error('No WebGL');state.options=options;
 return {go:id=>{state.rooms.push(id);options.onRoom(id);return true;},select:key=>state.selected.push(key),night(){},hold:(action,on)=>state.held.push([action,on]),step:action=>state.steps.push(action),clear(){},dispose:()=>state.disposed++};
 }`};
 return next(url,context);
}});
const {HomeWalk}=await import('./home-walk.ts');
test('walking offers a separate accessible dialog and translates all four interfaces',async()=>{
 const before=language.value;
 try{for(const lang of ['en','ja','ta','zh']){language.value=lang;const html=await renderToString(createSSRApp(HomeWalk,{products:[],options:{},onAdd(){},onClose(){}}));
  assert.match(html,/<dialog/);assert.ok(html.includes(walkText('title')));assert.ok(html.includes(walkText('help')));assert.ok(html.includes(walkText('close')));
 }}finally{language.value=before;}
});
test('walk product picking buys through existing cart callback, shows in-modal confirmation, and exits cleanly',async()=>{
 const prior=globalThis.document,before=language.value;language.value='en';
 function node(tag,text=''){return {tag,text,children:[],props:{},parent:null,className:'',hidden:false,textContent:'',setAttribute(key,value){this.props[key]=value;},append(child){child.parent=this;this.children.push(child);},remove(){if(this.parent){this.parent.children.splice(this.parent.children.indexOf(this),1);this.parent=null;}},focus(){},showModal(){this.open=true;},close(){this.open=false;}};}
 globalThis.document={createElement:tag=>node(tag)};
 const renderer=createRenderer({createElement:tag=>node(tag),createText:text=>node('#text',text),createComment:text=>node('#comment',text),setText:(n,text)=>n.text=text,setElementText:(n,text)=>{n.text=text;n.children=[];},parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1],insert:(n,p,anchor)=>{n.remove();n.parent=p;const i=anchor?p.children.indexOf(anchor):-1;if(i<0)p.children.push(n);else p.children.splice(i,0,n);},remove:n=>n.remove(),patchProp:(n,key,_old,value)=>n.props[key]=value});
 const state=globalThis.__walkTest={mounted:0,disposed:0,rooms:[],selected:[],held:[],steps:[]},root=node('root'),calls=[];let accept=true,closed=0;
 const product={id:'lamp',name:'Warm Oak Bedside Lamp',price:5400,stock:4};
 // Use the catalog's actual room model name so selection follows the same product lookup as the live site.
 const {HOME_ITEMS}=await import('../../../packages/api-contracts/src/home-catalog.ts');product.name=HOME_ITEMS.find(i=>i.key==='study-lamp').name;
 const app=renderer.createApp(HomeWalk,{products:[product],options:{},room:'study',onAdd:p=>{calls.push(p.id);return accept;},onClose:()=>closed++});
 const all=()=>{const rows=[];const visit=n=>{rows.push(n);n.children.forEach(visit);};visit(root);return rows;};
 try{
  app.mount(root);for(let i=0;i<30&&!state.options;i++){await new Promise(r=>setTimeout(r,5));await nextTick();}assert.equal(state.mounted,1);
  state.options.onPick('study-lamp');await nextTick();const add=all().find(n=>n.tag==='button'&&n.text==='Add to cart');assert.ok(add);add.props.onClick();await nextTick();assert.deepEqual(calls,['lamp']);
  const dialog=all().find(n=>n.tag==='dialog');let toast=dialog.children.find(n=>n.className==='local-cart-toast');assert.equal(toast.hidden,false);assert.match(toast.textContent,/Added to cart/);
  accept=false;add.props.onClick();await nextTick();toast=dialog.children.find(n=>n.className==='local-cart-toast');assert.equal(toast.hidden,true,'rejected cart additions cannot retain a success toast');
  all().find(n=>n.tag==='button'&&n.props['aria-label']==='Walk forward').props.onClick({detail:0});assert.deepEqual(state.steps,['forward']);
  all().find(n=>n.tag==='button'&&n.text==='Kitchen').props.onClick();assert.deepEqual(state.rooms,['kitchen']);
  dialog.props.onCancel({preventDefault(){}});assert.equal(closed,1);
 }finally{app.unmount();assert.equal(state.disposed,1);globalThis.document=prior;language.value=before;delete globalThis.__walkTest;}
});
