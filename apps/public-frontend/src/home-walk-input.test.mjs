import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bindWalkInput} from './home-walk-input.ts';
class Surface extends EventTarget{captures=new Set();focus(){}setPointerCapture(id){this.captures.add(id);}releasePointerCapture(id){this.captures.delete(id);}}
const send=(target,type,fields={})=>{const event=new Event(type,{cancelable:true});Object.assign(event,fields);target.dispatchEvent(event);return event;};
test('movement keys stay scoped to the canvas and clear on blur, cancellation and hidden pages',()=>{
 const canvas=new Surface(),blur=new EventTarget(),visibility=new EventTarget(),calls=[];
 const input=bindWalkInput(canvas,{blurTarget:blur,visibilityTarget:visibility,look(){},pick:()=>calls.push('pick'),reset:()=>calls.push('reset')});
 try{
  assert.equal(send(canvas,'keydown',{code:'KeyW'}).defaultPrevented,true);assert.ok(input.held.has('forward'));
  send(blur,'keydown',{code:'KeyD'});assert.equal(input.held.size,1);
  send(canvas,'keyup',{code:'KeyW'});assert.equal(input.held.size,0);
  input.set('forward',true);send(blur,'blur');assert.equal(input.held.size,0);
  input.set('right',true);send(visibility,'visibilitychange');assert.equal(input.held.size,0);
  send(canvas,'keydown',{code:'KeyE'});send(canvas,'keydown',{code:'KeyE',repeat:true});send(canvas,'keydown',{code:'Home'});assert.deepEqual(calls,['pick','reset']);
 }finally{input.dispose();}
 send(canvas,'keydown',{code:'KeyW'});assert.equal(input.held.size,0);
});
test('a click selects a product, dragging only looks, and touch cancellation releases capture',()=>{
 const canvas=new Surface(),blur=new EventTarget(),visibility=new EventTarget(),picked=[],looked=[];
 const input=bindWalkInput(canvas,{blurTarget:blur,visibilityTarget:visibility,look:(x,y)=>looked.push([x,y]),pick:(x,y)=>picked.push([x,y]),reset(){}});
 const down=(id,x=10,y=20)=>send(canvas,'pointerdown',{pointerId:id,button:0,clientX:x,clientY:y});
 try{
  down(1);send(canvas,'pointerup',{pointerId:1,clientX:10,clientY:20});assert.deepEqual(picked,[[10,20]]);
  down(2);send(canvas,'pointermove',{pointerId:2,clientX:30,clientY:25});send(canvas,'pointerup',{pointerId:2,clientX:30,clientY:25});assert.equal(picked.length,1);assert.deepEqual(looked,[[20,5]]);
  down(3);send(canvas,'pointercancel',{pointerId:3});assert.equal(canvas.captures.size,0);send(canvas,'pointerup',{pointerId:3,clientX:20,clientY:20});assert.equal(picked.length,1);
 }finally{input.dispose();}
});
