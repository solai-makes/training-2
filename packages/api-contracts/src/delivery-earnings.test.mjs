import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deliveryEarnings, earningsWindow} from './delivery-earnings.ts';
const now=Date.parse('2026-12-04T03:00:00Z');
test('JST days and Monday weeks include exact boundaries and compare previous week',()=>{
 const result=deliveryEarnings([
  {orderId:'today',completedAt:'2026-12-03T15:00:00Z'},
  {orderId:'yesterday',completedAt:'2026-12-03T14:59:59Z'},
  {orderId:'monday',completedAt:'2026-11-29T15:00:00Z'},
  {orderId:'previous',completedAt:'2026-11-29T14:59:59Z'},
  {orderId:'previous-start',completedAt:'2026-11-22T15:00:00Z'},
  {orderId:'old',completedAt:'2026-11-22T14:59:59Z'},
 ],now);
 assert.deepEqual(result.today,{deliveries:1,amount:500});
 assert.deepEqual(result.week,{deliveries:3,amount:1500});
 assert.deepEqual(result.previousWeek,{deliveries:2,amount:1000});
 assert.equal(result.weekStart,'2026-11-30');assert.equal(result.weekEnd,'2026-12-06');
 assert.equal(result.days.length,7);assert.equal(result.days[0].deliveries,1);assert.equal(result.days[4].amount,500);
 assert.equal(result.days[5].amount,0);assert.equal(result.days[6].amount,0);
});
test('duplicates, future dates and malformed history never inflate earnings',()=>{
 const r=deliveryEarnings([
  {orderId:'one',completedAt:'2026-12-04T02:00:00Z'},
  {orderId:'one',completedAt:'2026-12-04T01:00:00Z'},
  {orderId:'future',completedAt:'2026-12-04T04:00:00Z'},
  {orderId:'invalid',completedAt:'bad'},
 ],now);
 assert.equal(r.week.deliveries,1);assert.equal(r.week.amount,500);
 assert.equal(r.recent.length,1);assert.equal(r.recent[0].completedAt,'2026-12-04T01:00:00Z');
 assert.deepEqual(deliveryEarnings([],now).week,{deliveries:0,amount:0});
});
test('weekly progress resets at Monday midnight in Japan and recent ledger is bounded',()=>{
 const monday=Date.parse('2026-12-06T15:00:00Z');
 assert.equal(earningsWindow(monday).weekStart,monday);
 const r=deliveryEarnings(Array.from({length:32},(_,i)=>({orderId:String(i),completedAt:new Date(now-i*60000).toISOString()})),now);
 assert.equal(r.recent.length,20);assert.equal(r.week.deliveries,32);assert.equal(r.recent[0].orderId,'0');
 assert.throws(()=>earningsWindow(NaN));
});
