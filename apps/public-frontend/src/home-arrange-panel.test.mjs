import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRenderer,nextTick,h,reactive} from 'vue';
import {HomeArrangePanel} from './home-arrange-panel.ts';
import {emptyArrangement} from './home-arrangement.ts';
import {arrangeText} from './home-arrange-labels.ts';
import {language} from '../../../packages/ui/src/language.ts';
function harness(){const node=(tag,text='')=>({tag,text,props:{},children:[],parent:null});const renderer=createRenderer({createElement:tag=>node(tag),createText:text=>node('#text',text),createComment:text=>node('#comment',text),setText:(n,text)=>n.text=text,setElementText:(n,text)=>{n.text=text;n.children=[];},parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1],insert:(n,p)=>{if(n.parent){const i=n.parent.children.indexOf(n);if(i>=0)n.parent.children.splice(i,1);}n.parent=p;p.children.push(n);},remove:n=>{if(n.parent)n.parent.children.splice(n.parent.children.indexOf(n),1);},patchProp:(n,k,_old,value)=>n.props[k]=value});return {renderer,node};}
test('Arrange controls dispatch selection, movement, rotation, history and Done actions',async()=>{
 const before=language.value;language.value='en';const {renderer,node}=harness(),root=node('root'),calls=[],state=reactive({...emptyArrangement(),key:'desk',movable:true,canUndo:true,canRedo:true});
 const app=renderer.createApp({setup:()=>()=>h(HomeArrangePanel,{items:[{key:'desk',name:'Study desk'}],state,onSelect:key=>calls.push(['select',key]),onMove:(x,z)=>calls.push(['move',x,z]),onRotate:angle=>calls.push(['rotate',angle]),onUndo:()=>calls.push('undo'),onRedo:()=>calls.push('redo'),onReset:()=>calls.push('reset'),onDone:()=>calls.push('done')})});
 const all=()=>{const result=[];const walk=n=>{result.push(n);n.children.forEach(walk);};walk(root);return result;};const button=label=>all().find(n=>n.tag==='button'&&(n.text===label||n.props['aria-label']===label));
 try{app.mount(root);await nextTick();all().find(n=>n.tag==='select').props.onChange({target:{value:'desk'}});button('Move right').props.onClick();button('Rotate left 15°').props.onClick();button('Undo').props.onClick();button('Redo').props.onClick();button('Reset layout').props.onClick();button('Done arranging').props.onClick();assert.deepEqual(calls,[['select','desk'],['move',.1,0],['rotate',-15],'undo','redo','reset','done']);
  state.movable=false;state.canUndo=false;await nextTick();assert.equal(button('Move right').props.disabled,true);assert.equal(button('Undo').props.disabled,true);button('Move right').props.onClick();assert.equal(calls.length,7);
 }finally{app.unmount();language.value=before;}
});
test('arrangement instructions, feedback and controls translate into all four site languages',()=>{
 const before=language.value;try{for(const locale of ['en','ja','ta','zh']){language.value=locale;for(const key of ['title','done','intro','choose','move','left','right','rotateLeft','rotateRight','undo','redo','reset','ready','overlap','bounds','fixed','saved','saveError','keys','note'])assert.notEqual(arrangeText(key),key);}}finally{language.value=before;}
});
