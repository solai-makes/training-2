import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bindHomeArrangeInput} from './home-arrange-input.ts';
function harness(){
 const handlers=new Map(),capture=new Set(),calls=[],canvas={style:{},ownerDocument:{defaultView:new EventTarget()},addEventListener:(name,fn)=>handlers.set(name,fn),removeEventListener:name=>handlers.delete(name),focus:()=>calls.push('focus'),setPointerCapture:id=>capture.add(id),hasPointerCapture:id=>capture.has(id),releasePointerCapture:id=>capture.delete(id)};
 let enabled=true;const binding=bindHomeArrangeInput(canvas,{enabled:()=>enabled,pick:event=>event.hit===false?null:'desk',select:key=>calls.push(['select',key]),position:()=>({x:1,z:2}),plane:event=>({x:event.clientX/10,z:event.clientY/10}),begin:()=>{calls.push('begin');return true;},preview:(x,z)=>calls.push(['preview',x,z]),commit:()=>calls.push('commit'),cancel:()=>calls.push('cancel'),orbit:value=>calls.push(['orbit',value]),nudge:(x,z)=>calls.push(['nudge',x,z]),rotate:degrees=>calls.push(['rotate',degrees]),undo:()=>calls.push('undo'),redo:()=>calls.push('redo'),exit:()=>calls.push('exit')});
 function send(name,values={}){const event={button:0,pointerId:1,clientX:10,clientY:20,key:'',...values,preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;}};handlers.get(name)?.(event);return event;}
 return {binding,calls,send,capture,handlers,disable:()=>enabled=false};
}
test('captured furniture dragging preserves pickup offset, stops orbit and commits once',()=>{
 const j=harness();const down=j.send('pointerdown');assert.equal(down.stopped,true);assert.ok(j.capture.has(1));assert.ok(j.calls.some(c=>Array.isArray(c)&&c[0]==='orbit'&&c[1]===false));
 j.send('pointermove',{clientX:12,clientY:21});assert.ok(!j.calls.some(c=>Array.isArray(c)&&c[0]==='preview'),'small click jitter is ignored');j.send('pointermove',{clientX:30,clientY:40});assert.deepEqual(j.calls.find(c=>Array.isArray(c)&&c[0]==='preview'),['preview',3,4]);j.send('pointerup',{clientX:30,clientY:40});assert.equal(j.calls.filter(c=>c==='commit').length,1);assert.equal(j.capture.size,0);assert.deepEqual(j.calls.at(-1),['orbit',true]);j.binding.dispose();
});
test('empty-space gestures remain available; cancel, lost capture and unmount release every drag',()=>{
 const empty=harness();assert.equal(empty.send('pointerdown',{hit:false}).stopped,undefined);assert.deepEqual(empty.calls,[]);empty.binding.dispose();
 for(const event of ['pointercancel','lostpointercapture','blur','dispose']){const j=harness();j.send('pointerdown');j.send('pointermove',{clientX:30});if(event==='blur')j.binding.cancel();else if(event==='dispose')j.binding.dispose();else j.send(event);assert.ok(j.calls.includes('cancel'));assert.ok(!j.calls.includes('commit'));assert.equal(j.capture.size,0);assert.deepEqual(j.calls.at(-1),['orbit',true]);j.binding.dispose();assert.equal(j.handlers.size,0);}
 const disabled=harness();disabled.send('pointerdown');disabled.disable();disabled.send('pointermove',{clientX:40});assert.ok(disabled.calls.includes('cancel'));disabled.binding.dispose();
});
test('keyboard controls move, rotate and undo without hijacking unrelated shortcuts',()=>{
 const j=harness();j.send('keydown',{key:'ArrowRight'});j.send('keydown',{key:'ArrowUp',shiftKey:true});j.send('keydown',{key:'r'});j.send('keydown',{key:'R',shiftKey:true});j.send('keydown',{key:'z',ctrlKey:true});j.send('keydown',{key:'z',ctrlKey:true,shiftKey:true});j.send('keydown',{key:'Escape'});
 assert.deepEqual(j.calls,[['nudge',.1,0],['nudge',0,-.5],['rotate',15],['rotate',-15],'undo','redo','exit']);assert.equal(j.send('keydown',{key:'l',ctrlKey:true}).stopped,undefined);
 j.send('pointerdown');j.send('keydown',{key:'Escape'});assert.equal(j.calls.at(-1)[1],true);assert.equal(j.capture.size,0);j.binding.dispose();
});
