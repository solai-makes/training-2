import {defineComponent,h,type PropType,type VNode} from 'vue';
import {money,type Product,type CartItem} from '../../../packages/ui/src/storefront.ts';
import type {CartRoomSet} from './room-cart.ts';
import {roomCartText as text,roomSetName} from './room-cart-labels.ts';
export const CartRoomSets=defineComponent({props:{
  sets:{type:Array as PropType<CartRoomSet[]>,required:true},products:{type:Array as PropType<Product[]>,required:true},cart:{type:Array as PropType<CartItem[]>,required:true},busy:Boolean,
  renderItem:{type:Function as PropType<(item:CartItem,setId:string)=>VNode>,required:true},onRemove:{type:Function as PropType<(id:string)=>void>,required:true},
},setup(props){return()=>h('div',{class:'cart-room-sets'},props.sets.map(set=>{
  const total=set.lines.reduce((sum,line)=>sum+(props.products.find(p=>p.id===line.productId)?.price??0)*line.quantity,0),pieces=set.lines.reduce((sum,line)=>sum+line.quantity,0);
  const unavailable=set.lines.some(line=>{const product=props.products.find(p=>p.id===line.productId);return !product||(props.cart.find(item=>item.productId===line.productId)?.quantity??line.quantity)>product.stock;});
  return h('article',{class:'cart-room-set',key:set.id},[
    h('details',[
      h('summary',{class:'cart-room-summary'},[
        h('span',{class:'cart-room-icon','aria-hidden':'true'},'⌂'),
        h('span',{class:'cart-room-title'},[h('small',text('set')),h('strong',roomSetName(set)),h('small',pieces+' '+text('pieces'))]),
        h('span',{class:'cart-room-total'},[h('strong',money(total)),h('small',text('view'))]),
        h('span',{class:'cart-room-chevron','aria-hidden':'true'},'⌄'),
      ]),
      h('div',{class:'cart-room-products'},[
        unavailable?h('p',{class:'cart-room-warning',role:'status'},text('attention')):null,
        ...set.lines.map(line=>props.renderItem(line,set.id)),
      ]),
    ]),
    h('div',{class:'cart-room-footer'},[h('button',{type:'button',class:'btn text',disabled:props.busy,onClick:()=>{if(!props.busy)props.onRemove(set.id);}},text('remove'))]),
  ]);
}));}});
