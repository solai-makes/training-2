import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSSRApp,h} from 'vue';
import {renderToString} from 'vue/server-renderer';
import {CartRoomSets} from './cart-room-sets.ts';
import {language} from '../../../packages/ui/src/language.ts';
const product={id:'lamp',name:'Reading lamp',stock:4,price:1200};
const sets=[{id:'room-one',key:'study',name:'Study room',lines:[{productId:'lamp',quantity:2}]}];
async function render(products=[product]){return renderToString(createSSRApp({render:()=>h(CartRoomSets,{sets,products,cart:[{productId:'lamp',quantity:2}],renderItem:(line,id)=>h('div',id+' · Reading lamp × '+line.quantity),onRemove:()=>{}})}));}
test('cart renders a named, keyboard-expandable room set containing its product rows and live subtotal',async()=>{
 const before=language.value;language.value='en';try{const html=await render();assert.match(html,/<details>/);assert.match(html,/<summary/);assert.match(html,/Room set/);assert.match(html,/Study room/);assert.match(html,/Reading lamp × 2/);assert.match(html,/2,400/);assert.match(html,/Remove room set/);const repriced=await render([{...product,price:1500}]);assert.match(repriced,/3,000/);}finally{language.value=before;}
});
test('room sets show stock problems and translate their heading while retaining the SKU contents',async()=>{
 const before=language.value;try{language.value='ja';const html=await render([{...product,stock:0}]);assert.match(html,/ルームセット/);assert.match(html,/書斎/);assert.match(html,/在庫/);assert.match(html,/Reading lamp/);}finally{language.value=before;}
});
