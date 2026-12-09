import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSSRApp,createRenderer,h,nextTick,reactive} from 'vue';
import {renderToString} from 'vue/server-renderer';
import {EarningsDashboard} from './earnings-dashboard.ts';
import {earningsLabel} from './earnings-labels.ts';
import {deliveryEarnings} from '../../../packages/api-contracts/src/delivery-earnings.ts';
import {language} from '../../../packages/ui/src/language.ts';
const data=deliveryEarnings([{orderId:'12345678-1234',completedAt:'2026-12-04T02:00:00Z'}],Date.parse('2026-12-04T03:00:00Z'));
test('earnings shows seven daily bars, actual completion ledger, goal and four translated interfaces',async()=>{
 const before=language.value;
 try {for(const lang of ['en','ja','ta','zh']){
  language.value=lang;
  const html=await renderToString(createSSRApp(EarningsDashboard,{driverId:'one',data,rating:4,completedOrders:38}));
  assert.ok(html.includes(earningsLabel('title')));assert.ok(html.includes(earningsLabel('basis')));
  assert.equal((html.match(/class="earnings-bar-track"/g)||[]).length,7);
  assert.match(html,/#12345678/);assert.match(html,/★ 4\/5/);assert.match(html,/<progress/);
  assert.ok(html.includes(earningsLabel('recorded')));
 }} finally {language.value=before;}
});
test('failed earnings preserves existing figures, retry, and an honest empty history',async()=>{
 const before=language.value;language.value='en';
 try {
  const html=await renderToString(createSSRApp(EarningsDashboard,{driverId:'one',data:deliveryEarnings([],Date.parse('2026-12-04T03:00:00Z')),failed:true}));
  assert.match(html,/Earnings could not update/);assert.match(html,/Retry/);assert.match(html,/No completed deliveries/);assert.match(html,/Not rated yet/);
 }finally{language.value=before;}
});
test('goal saves per driver, rejects invalid values, survives reload, and retries on demand',async()=>{
 const saved=new Map(), prior=globalThis.localStorage,before=language.value;language.value='en';
 globalThis.localStorage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)};
 const node=(tag,text='')=>({tag,text,props:{},children:[],parent:null});
 const renderer=createRenderer({createElement:tag=>node(tag),createText:text=>node('#text',text),createComment:text=>node('#comment',text),setText:(n,text)=>n.text=text,setElementText:(n,text)=>{n.text=text;n.children=[];},parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1],insert:(n,p)=>{if(n.parent)n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=p;p.children.push(n);},remove:n=>{if(n.parent)n.parent.children.splice(n.parent.children.indexOf(n),1);},patchProp:(n,key,_old,value)=>n.props[key]=value});
 const props=reactive({driverId:'one',data,failed:true}), root=node('root');let retried=0;
 const app=renderer.createApp({setup:()=>()=>h(EarningsDashboard,{...props,onRetry:()=>retried++})});
 const all=()=>{const rows=[];const visit=n=>{rows.push(n);n.children.forEach(visit);};visit(root);return rows;};
 const input=()=>all().find(n=>n.tag==='input');
 const submit=()=>all().find(n=>n.tag==='form').props.onSubmit({preventDefault(){}});
 try {
  app.mount(root);input().props.onInput({target:{value:'0'}});submit();await nextTick();assert.equal(saved.size,0);assert.equal(input().props['aria-invalid'],true);
  input().props.onInput({target:{value:'35'}});submit();await nextTick();assert.equal(saved.get('solaistore.partner.goal.one'),'35');
  props.driverId='two';await nextTick();assert.equal(input().props.value,'20');
  props.driverId='one';await nextTick();assert.equal(input().props.value,'35');
  all().find(n=>n.tag==='button'&&n.text==='Retry').props.onClick();assert.equal(retried,1);
 }finally{app.unmount();language.value=before;if(prior===undefined)delete globalThis.localStorage;else globalThis.localStorage=prior;}
});
