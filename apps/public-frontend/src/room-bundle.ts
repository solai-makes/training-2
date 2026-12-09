import type {RoomSetInfo} from './room-cart.ts';
import {defineComponent,ref,computed,watch,nextTick,onBeforeUnmount,type PropType} from 'vue';
import {h} from '../../../packages/ui/src/language.ts';
import {money,type Product} from '../../../packages/ui/src/storefront.ts';
import {bundleQuote,type RoomBundleLine} from './room-bundle-data.ts';
import './room-bundle.css';
import {localCartToast} from '../../../packages/ui/src/local-cart-toast.ts';
import '../../../packages/ui/src/local-cart-toast.css';
let sequence=0;
export const RoomBundle=defineComponent({props:{
 roomKey:{type:String,required:true},title:{type:String,required:true},products:{type:Array as PropType<Product[]>,required:true},
 choices:{type:Array as PropType<Product[]>,required:true},initialItems:{type:Array as PropType<RoomBundleLine[]>,required:true},
 ready:{type:Boolean,default:true},canBuy:{type:Boolean,default:true},onAddRoom:{type:Function as PropType<(items:Product[], room?:RoomSetInfo)=>boolean>,required:true},
 onOpen:{type:Function as PropType<()=>void>,required:false},
 onChange:{type:Function as PropType<(lines:RoomBundleLine[])=>void>,required:false}
},setup(props,{expose}){
 const id='room-bundle-'+(++sequence),dialog=ref<HTMLDialogElement|null>(null),opened=ref(false),query=ref(''),message=ref(''),drafts=ref<Record<string,RoomBundleLine[]>>({});
 const sources=new Map<string,string>(),outgoing=new Map<string,string>(),baselines=new Map<string,RoomBundleLine[]>();let previous:HTMLElement|null=null,lastKey='',toast:ReturnType<typeof localCartToast>|undefined;
 const lines=computed(()=>drafts.value[props.roomKey]??[]),quote=computed(()=>bundleQuote(props.products,lines.value));
 const choices=computed(()=>props.choices.filter(p=>p.stock>0&&!p.variantParentId&&!p.variants?.length&&p.name.toLowerCase().includes(query.value.trim().toLowerCase())).slice(0,30));
 function update(next:RoomBundleLine[]){outgoing.set(props.roomKey,JSON.stringify(next));drafts.value={...drafts.value,[props.roomKey]:next};message.value='';props.onChange?.(next.map(l=>({...l})));}
 watch(()=>[props.roomKey,props.ready,JSON.stringify(props.initialItems)],()=>{if(!props.ready)return;const source=JSON.stringify(props.initialItems),changedKey=lastKey!==props.roomKey;lastKey=props.roomKey;if(sources.get(props.roomKey)!==source){sources.set(props.roomKey,source);if(!baselines.has(props.roomKey)||outgoing.get(props.roomKey)!==source)baselines.set(props.roomKey,props.initialItems.map(l=>({...l})));update(props.initialItems.map(l=>({...l})));}else if(changedKey)props.onChange?.(lines.value.map(l=>({...l})));},{immediate:true});
 async function open(){if(!props.ready)return;props.onOpen?.();previous=document.activeElement as HTMLElement|null;opened.value=true;query.value='';message.value='';await nextTick();dialog.value?.showModal();dialog.value?.querySelector<HTMLButtonElement>('[data-close]')?.focus();}
 function restore(){update((baselines.get(props.roomKey)??props.initialItems).map(l=>({...l})));message.value='Room restored.';}
 expose({replace:update,open,restore});
 function close(){dialog.value?.close();opened.value=false;previous?.focus();}
 function quantity(productId:string,value:number){if(!Number.isSafeInteger(value)||value<1||value>1000)return;update(lines.value.map(l=>l.productId===productId?{...l,quantity:value}:l));}
 function remove(productId:string){update(lines.value.filter(l=>l.productId!==productId));}
 function add(product:Product){const row=lines.value.find(l=>l.productId===product.id);if(row){if(row.quantity>=Math.min(product.stock,1000)){message.value='Not enough stock for this quantity.';return;}quantity(product.id,row.quantity+1);return;}if(lines.value.length>=50){message.value='You can choose up to 50 different products.';return;}update([...lines.value,{productId:product.id,quantity:1}]);}
 function buy(){if(!quote.value.available||!props.canBuy)return;const products=quote.value.rows.flatMap(r=>Array.from({length:r.quantity},()=>r.product!));const success=props.onAddRoom(products,{key:props.roomKey,name:props.title});if(success&&dialog.value){toast??=localCartToast(dialog.value);toast.show();}else if(!success){toast?.dispose();toast=undefined;}message.value=success?'Your selected setup was added to the cart.':'Cart was not changed. Check available quantities and try again.';}
 const button=(label:string,action:()=>void,disabled=false)=>h('button',{type:'button',disabled,onClick:action},label);
 onBeforeUnmount(()=>{toast?.dispose();dialog.value?.close();});
 return()=>h('div',{class:'room-bundle-entry'},[
  h('button',{type:'button',class:'room-bundle-open',disabled:!props.ready,onClick:()=>{void open();}},'Buy entire room'),
  h('button',{type:'button',class:'room-bundle-clear',disabled:!props.ready||!lines.value.length,onClick:()=>update([])},'Clear room'),
  h('button',{type:'button',class:'room-bundle-restore',disabled:!props.ready,onClick:restore},'Restore room'),
  h('small','Customise the pieces before adding to cart.'),
  h('dialog',{ref:dialog,class:'room-bundle-dialog','aria-labelledby':id,onCancel:()=>{opened.value=false;},onClose:()=>{opened.value=false;}},opened.value?[
   h('header',[h('div',[h('span','YOUR CUSTOM ROOM'),h('h2',{id},props.title)]),h('button',{type:'button','data-close':'','aria-label':'Close',onClick:close},'×')]),
   h('div',{class:'room-bundle-body'},[
    h('p','Remove anything you do not need, change quantities, or add more products.'),
    h('section',{'aria-label':'Selected room products'},quote.value.rows.map(row=>h('article',{class:'room-bundle-line'},[
     h('div',[h('strong',{translate:'no'},row.product?.name??'Product unavailable'),h('small',row.product?money(row.product.price):'Product unavailable'),row.product?h('small',row.product.stock+' in stock'):null,!row.available?h('small',{class:'room-bundle-error'},'Unavailable · remove or reduce quantity'):null]),
     h('label',[h('span','Quantity'),h('input',{type:'number',min:1,max:Math.min(row.product?.stock??1000,1000),value:row.quantity,onChange:(e:Event)=>{const input=e.target as HTMLInputElement;quantity(row.productId,Number(input.value));input.value=String(lines.value.find(l=>l.productId===row.productId)?.quantity??row.quantity);}})]),
     h('b',row.product?money(row.product.price*row.quantity):'—'),button('Delete from room',()=>remove(row.productId))
    ]))),
    !lines.value.length?h('div',{class:'room-bundle-empty'},[h('p','Your room selection is empty. Add products below.'),button('Restore room',restore)]):null,
    h('section',{class:'room-bundle-add'},[h('h3','Add products to this room'),h('input',{type:'search',value:query.value,placeholder:'Search products…','aria-label':'Search products',onInput:(e:Event)=>query.value=(e.target as HTMLInputElement).value}),
     h('div',{class:'room-bundle-options'},choices.value.map(p=>h('div',[h('span',[h('strong',{translate:'no'},p.name),h('small',money(p.price))]),button('Add to room',()=>add(p))]))),
     !choices.value.length?h('p','No matching products.'):null
    ])
   ]),
   h('footer',[h('div',[h('strong',money(quote.value.total)),h('small',quote.value.pieces+' pieces selected'),h('small','Subtotal excludes tax/delivery. Checkout confirms the final price.')]),
    h('p',{role:'status','aria-live':'polite'},message.value||(!props.canBuy?'This setup is over your budget. Remove products or increase the budget.':!quote.value.available?'Check stock and select 1–1,000 pieces across up to 50 products.':'')),h('div',{class:'room-bundle-actions'},[button('Continue customising',close),button('Add entire room to cart',buy,!quote.value.available||!props.canBuy)])])
  ]:[])
 ]);
}});
