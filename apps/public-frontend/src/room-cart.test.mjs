import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reactive} from 'vue';
import {addRoomSet,partitionRoomCart,changeRoomQuantity,removeRoomSet,parseRoomCart,reconcileRoomSets} from './room-cart.ts';
import {roomCartText,roomSetName} from './room-cart-labels.ts';
import {language} from '../../../packages/ui/src/language.ts';
const a={id:'a',name:'Lamp',stock:5,price:1200},b={id:'b',name:'Desk',stock:5,price:20000};
const study={key:'study',name:'Study room'},kitchen={key:'kitchen',name:'Kitchen'};
test('named room sets coexist with loose purchases and shared SKUs without duplicating checkout rows',()=>{
 const cart=[{productId:'a',quantity:2}],before=structuredClone(cart),first=addRoomSet(cart,[],[a,b,b],study,'room-one');assert.equal(first.ok,true);assert.deepEqual(cart,before);assert.deepEqual(first.cart,[{productId:'a',quantity:3},{productId:'b',quantity:2}]);assert.deepEqual(partitionRoomCart(first.cart,first.sets).loose,before);
 const second=addRoomSet(first.cart,reactive(first.sets),[a],kitchen,'room-two');assert.equal(second.ok,true);assert.equal(second.sets.length,2);assert.equal(second.sets[0].name,'Study room');assert.deepEqual(second.cart,[{productId:'a',quantity:4},{productId:'b',quantity:2}]);assert.deepEqual(partitionRoomCart(second.cart,second.sets).loose,before);assert.ok(second.sets.every(set=>!('price' in set)));
});
test('room additions fail atomically when stock, distinct-product or piece limits are exceeded',()=>{
 const cart=[{productId:'a',quantity:5}],sets=[];const original=structuredClone(cart);
 assert.equal(addRoomSet(cart,sets,[a,b],study,'one').reason,'stock');assert.deepEqual(cart,original);assert.deepEqual(sets,[]);
 assert.equal(addRoomSet(Array.from({length:50},(_,i)=>({productId:'sku-'+i,quantity:1})),[],[a],study,'one').reason,'limit');
 assert.equal(addRoomSet([],[],Array.from({length:1001},()=>({...a,stock:2000})),study,'one').ok,false);
 assert.equal(addRoomSet([],[],[],study,'one').ok,false);assert.equal(addRoomSet([],[],[a],{key:'study',name:''},'one').ok,false);
});
test('editing one room or loose line preserves allocations and enforces aggregate stock across sets',()=>{
 const first=addRoomSet([{productId:'a',quantity:2}],[],[a,b],study,'one'),second=addRoomSet(first.cart,first.sets,[a],kitchen,'two');
 const edit=changeRoomQuantity(second.cart,second.sets,'one','a',2,a.stock);assert.equal(edit.ok,true);assert.equal(edit.cart.find(i=>i.productId==='a').quantity,5);assert.equal(edit.sets.find(s=>s.id==='two').lines[0].quantity,1);
 const blocked=changeRoomQuantity(edit.cart,edit.sets,'two','a',2,a.stock);assert.equal(blocked.ok,false);assert.deepEqual(blocked.cart,edit.cart);
 const loose=changeRoomQuantity(edit.cart,edit.sets,null,'a',1,a.stock);assert.equal(loose.ok,true);assert.equal(loose.cart.find(i=>i.productId==='a').quantity,4);assert.deepEqual(loose.sets,edit.sets);
 const reduced=changeRoomQuantity(loose.cart,loose.sets,'one','a',1,1);assert.equal(reduced.ok,true,'decreases remain available after a stock reduction');
});
test('removing a room or one of its products keeps other room sets and loose quantities intact',()=>{
 const one=addRoomSet([{productId:'a',quantity:1}],[],[a,b,b],study,'one'),two=addRoomSet(one.cart,one.sets,[a],kitchen,'two');
 const remove=removeRoomSet(two.cart,two.sets,'one');assert.deepEqual(remove.cart,[{productId:'a',quantity:2}]);assert.equal(remove.sets.length,1);assert.equal(remove.sets[0].id,'two');assert.deepEqual(partitionRoomCart(remove.cart,remove.sets).loose,[{productId:'a',quantity:1}]);
 const empty=changeRoomQuantity(remove.cart,remove.sets,'two','a',0,0);assert.deepEqual(empty.sets,[]);assert.deepEqual(empty.cart,[{productId:'a',quantity:1}]);
});
test('session metadata reloads safely and stale allocations reconcile to the actual cart',()=>{
 const one=addRoomSet([],[],[a,a,b],study,'one'),two=addRoomSet(one.cart,one.sets,[a],kitchen,'two');
 assert.deepEqual(parseRoomCart(JSON.stringify({version:1,sets:two.sets}),two.cart),two.sets);
 const changed=[{productId:'a',quantity:1}];const groups=reconcileRoomSets(changed,two.sets);assert.equal(groups.length,1);assert.deepEqual(groups[0].lines,changed);assert.deepEqual(partitionRoomCart(changed,groups).loose,[]);
 assert.deepEqual(parseRoomCart('invalid',one.cart),[]);assert.deepEqual(parseRoomCart(JSON.stringify({version:2,sets:one.sets}),one.cart),[]);assert.deepEqual(reconcileRoomSets([],one.sets),[]);
 const malformed={version:1,sets:[null,{id:'bad id',key:'study',name:'Study',lines:[]},{id:'valid',key:'study',name:'Study',lines:[{productId:'a',quantity:-1}]}]};assert.deepEqual(parseRoomCart(JSON.stringify(malformed),one.cart),[]);
});
test('room names and cart controls remain understandable in all four languages',()=>{
 const before=language.value;try{for(const locale of ['en','ja','ta','zh']){language.value=locale;for(const key of ['set','view','remove','pieces','other','attention','limit'])assert.notEqual(roomCartText(key),key);assert.ok(roomSetName(study).length>0);assert.equal(roomSetName({key:'custom-room',name:'My room'}),'My room');}}finally{language.value=before;}
});
