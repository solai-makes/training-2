import {defineComponent,h,computed,type PropType} from 'vue';
import {HOME_OUTDOOR_ITEMS,type OutdoorZone} from '../../../packages/api-contracts/src/home-outdoor.ts';
import {money,type Product} from '../../../packages/ui/src/storefront.ts';
import {outdoorText as text} from './home-outdoor-labels.ts';

export const HomeOutdoorShop=defineComponent({props:{
  products:{type:Array as PropType<Product[]>,required:true},selectedKey:String,inspecting:Boolean,lights:Boolean,color:String,entering:Boolean,
  zone:{type:String as PropType<OutdoorZone>,default:'front'},message:String,
  onSelect:{type:Function as PropType<(key:string)=>void>,required:true},onInspect:{type:Function as PropType<(key:string)=>void>,required:true},
  onReturn:{type:Function as PropType<()=>void>,required:true},onEnter:{type:Function as PropType<()=>void>,required:true},onGarden:{type:Function as PropType<()=>void>,required:true},
  onZone:{type:Function as PropType<(zone:OutdoorZone)=>void>,required:true},onLights:{type:Function as PropType<()=>void>,required:true},
  onAdd:{type:Function as PropType<(p:Product)=>void>,required:true},onView:{type:Function as PropType<(p:Product)=>void>,required:true},
  onColor:{type:Function as PropType<(color:string)=>void>,required:true},onSave:{type:Function as PropType<()=>void>,required:true},onReset:{type:Function as PropType<()=>void>,required:true}
},setup(props){
  const selected=computed(()=>HOME_OUTDOOR_ITEMS.find(i=>i.key===props.selectedKey));
  const product=computed(()=>props.products.find(p=>p.name===selected.value?.name));
  const button=(key:string,action:()=>void,disabled=false)=>h('button',{type:'button',class:'home-button',disabled,onClick:action},text(key));
  return()=>h('section',{class:'home-outdoor-shop'},[
    h('button',{type:'button',class:'home-enter-cta',disabled:props.entering,onClick:props.onEnter},[
      h('svg',{viewBox:'0 0 32 32',fill:'none','aria-hidden':'true'},[
        h('path',{d:'M5 27V5h17v22M2 27h25M11 6l9 3v18l-9-3V6',stroke:'currentColor','stroke-width':1.7,'stroke-linejoin':'round'}),
        h('path',{d:'M22 16h8m-3-3 3 3-3 3',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round'}),
      ]),
      h('span',[h('strong',text(props.entering?'entering':'enter')),h('small',text('sevenRooms'))]),
    ]),
    h('span',{class:'home-eyebrow'},text('title')),
    h('nav',{class:'home-outdoor-zones','aria-label':text('areas')},(['front','parking','backyard','side'] as const).map(zone=>h('button',{
      type:'button','aria-pressed':props.zone===zone,onClick:()=>zone==='front'?props.onGarden():props.onZone(zone),
    },text(zone==='front'?'garden':zone)))),
    h('div',{class:'home-outdoor-zone-heading'},[h('h2',text(props.zone==='front'?'front':props.zone)),button(props.lights?'lightsOff':'lightsOn',props.onLights)]),
    h('p',text(props.zone==='parking'?'carNote':'intro')),
    h('div',{class:'home-outdoor-grid','aria-label':text('choose')},HOME_OUTDOOR_ITEMS.filter(i=>i.zone===props.zone).map(item=>h('button',{
      type:'button','aria-pressed':item.key===props.selectedKey,onClick:()=>props.onSelect(item.key),
    },[h('span',{'aria-hidden':'true'},item.icon),h('strong',text(item.key))]))),
    selected.value?h('section',{class:'home-outdoor-product'},[
      h('h2',text(selected.value.key)),h('small',{translate:'no'},product.value?.name??selected.value.name),
      h('strong',{class:'home-price'},product.value?money(product.value.price):'—'),h('small',product.value?product.value.stock+' '+text('stock'):text('unavailable')),
      button('add',()=>{if(product.value)props.onAdd(product.value);},!product.value||product.value.stock<1),
      h('div',{class:'home-outdoor-actions'},[
        button(props.inspecting?'return':'inspect',()=>{if(props.inspecting)props.onReturn();else props.onInspect(selected.value!.key);}),
        button('details',()=>{if(product.value)props.onView(product.value);},!product.value),
      ]),
      h('label',{class:'home-custom-color'},[h('span',text('color')),h('input',{type:'color',value:props.color??'#344760','aria-label':text('color'),onInput:(e:Event)=>props.onColor((e.target as HTMLInputElement).value)})]),
      h('div',{class:'home-outdoor-actions'},[button('save',props.onSave),button('reset',props.onReset)]),
    ]):null,
    props.message?h('p',{role:'status',class:'home-color-status'},props.message):null,
  ]);
}});
