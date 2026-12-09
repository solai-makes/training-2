import {test} from 'node:test';
import assert from 'node:assert/strict';
import {homeEntrance} from './home-entrance.ts';

function journey(reduced=false){
  let time=0,id=0;const pending=new Map(),calls=[];
  const tour=homeEntrance({reducedMotion:()=>reduced,phase:phase=>calls.push(phase),approach:()=>calls.push('approach-camera'),arrive:()=>calls.push('rooms'),finish:()=>calls.push('controls-restored'),
    setTimer:(callback,delay)=>{const key=++id;pending.set(key,{at:time+delay,callback});return key;},clearTimer:key=>pending.delete(key)});
  function advance(ms){const end=time+ms;for(;;){const next=[...pending].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;time=next[1].at;pending.delete(next[0]);next[1].callback();}time=end;}
  return {tour,calls,pending,advance};
}
test('entrance approaches the door, reveals rooms once and restores controls after the animation',()=>{
  const {tour,calls,advance,pending}=journey();tour.start();tour.start();assert.deepEqual(calls,['approach','approach-camera']);
  advance(849);assert.ok(!calls.includes('rooms'));advance(1);assert.deepEqual(calls.slice(-2),['reveal','rooms']);
  advance(750);assert.deepEqual(calls.slice(-2),['idle','controls-restored']);assert.equal(pending.size,0);assert.equal(calls.filter(c=>c==='rooms').length,1);
});
test('skip opens rooms once, while cancellation and unmount prevent stale navigation callbacks',()=>{
  for(const state of ['approach','reveal']){const j=journey();j.tour.start();if(state==='reveal')j.advance(850);j.tour.skip();j.advance(3000);assert.equal(j.calls.filter(c=>c==='rooms').length,1);assert.equal(j.pending.size,0);}
  for(const action of ['cancel','dispose']){const j=journey();j.tour.start();j.tour[action]();j.advance(3000);assert.ok(!j.calls.includes('rooms'));assert.equal(j.pending.size,0);assert.equal(j.calls.at(-1),'controls-restored');}
  const disposed=journey();disposed.tour.dispose();disposed.tour.start();assert.deepEqual(disposed.calls,[]);
});
test('reduced motion enters immediately without timers or a camera approach',()=>{
  const {tour,calls,pending}=journey(true);tour.start();assert.deepEqual(calls,['rooms','idle','controls-restored']);assert.equal(pending.size,0);
});
