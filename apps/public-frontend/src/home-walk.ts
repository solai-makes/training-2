import {defineComponent,ref,computed,onMounted,onBeforeUnmount,nextTick,h,type PropType} from 'vue';
import {HOME_ITEMS,HOME_ROOMS,type HomeRoomId} from '../../../packages/api-contracts/src/home-catalog.ts';
import {money,type Product} from '../../../packages/ui/src/storefront.ts';
import {localCartToast} from '../../../packages/ui/src/local-cart-toast.ts';
import {HomeProductPhoto} from './home-product-photo.ts';
import {walkText as t,walkRoom} from './home-walk-labels.ts';
import type {WalkSceneOptions} from './home-walk-scene.ts';
import type {WalkAction} from './home-walk-input.ts';
import './home-walk.css';
export const HomeWalk=defineComponent({
  props:{
    products:{type:Array as PropType<Product[]>,required:true},room:{type:String as PropType<HomeRoomId>,default:'entrance'},
    options:{type:Object as PropType<WalkSceneOptions>,required:true},night:Boolean,
    onAdd:{type:Function as PropType<(product:Product)=>boolean|void>,required:true},onClose:{type:Function as PropType<()=>void>,required:true},
  },
  setup(props){
    const dialog=ref<HTMLDialogElement|null>(null),host=ref<HTMLElement|null>(null),room=ref(props.room),selected=ref(''),night=ref(props.night),loading=ref(true),error=ref(false),blocked=ref(false);
    let view:ReturnType<typeof import('./home-walk-view.ts').mountHomeWalk>|undefined,toast:ReturnType<typeof localCartToast>|undefined,dead=false;
    const item=computed(()=>HOME_ITEMS.find(item=>item.key===selected.value));
    const product=computed(()=>props.products.find(p=>p.name===item.value?.name));
    const choices=computed(()=>{
      const keys=props.options.selections?.[room.value]??HOME_ITEMS.filter(i=>i.room===room.value).map(i=>i.key);
      return HOME_ITEMS.filter(i=>keys.includes(i.key)||i.key===selected.value);
    });
    const close=()=>{view?.clear();props.onClose();};
    function chooseRoom(id:HomeRoomId){blocked.value=false;view?.go(id);}
    function chooseProduct(key:string){selected.value=key;view?.select(key);}
    function add(){if(!product.value)return;if(props.onAdd(product.value)!==false)toast?.show();else{toast?.dispose();if(dialog.value)toast=localCartToast(dialog.value);}}
    const directions:Array<[WalkAction,string,string]>=[['forward','↑','forward'],['left','←','left'],['back','↓','back'],['right','→','right'],['turnLeft','↶','turnLeft'],['turnRight','↷','turnRight']];
    function hold(event:PointerEvent,action:WalkAction){event.preventDefault();const button=event.currentTarget as HTMLButtonElement;try{button.setPointerCapture(event.pointerId);}catch{}view?.hold(action,true);}
    onMounted(async()=>{
      try{dialog.value?.showModal();toast=localCartToast(dialog.value!);await nextTick();const {mountHomeWalk}=await import('./home-walk-view.ts');if(dead)return;
        view=mountHomeWalk(host.value!,{...props.options,room:room.value,night:night.value,onRoom:id=>{if(room.value!==id)selected.value='';room.value=id;blocked.value=false;},onPick:chooseProduct,onBlocked:()=>blocked.value=true,onError:()=>error.value=true});
      }catch{error.value=true;}finally{loading.value=false;}
    });
    onBeforeUnmount(()=>{dead=true;view?.dispose();toast?.dispose();try{dialog.value?.close();}catch{}});
    return()=>h('dialog',{class:'home-walk-dialog',ref:dialog,'aria-labelledby':'home-walk-title',onCancel:(event:Event)=>{event.preventDefault();close();},onClose:()=>{if(!dead)close();}},[
      h('header',{class:'home-walk-heading'},[
        h('div',[h('small','SOLAISTORE · 3D'),h('h2',{id:'home-walk-title'},t('title'))]),
        h('button',{type:'button',class:'home-button',onClick:close},t('close')+' ×'),
      ]),
      h('nav',{class:'home-walk-rooms','aria-label':t('rooms')},HOME_ROOMS.map(r=>h('button',{type:'button','aria-pressed':r.id===room.value,disabled:loading.value||error.value,onClick:()=>chooseRoom(r.id)},walkRoom(r.label)))),
      h('div',{class:'home-walk-layout'},[
        h('section',{class:'home-walk-stage','aria-label':t('open')},[
          h('div',{class:'home-walk-host',ref:host}),
          !loading.value&&!error.value?h('span',{class:'home-walk-crosshair','aria-hidden':'true'},'+'):null,
          loading.value||error.value?h('p',{class:'home-walk-status',role:'status'},t(error.value?'failed':'loading')):null,
          blocked.value?h('p',{class:'home-walk-status',role:'status'},t('blocked')):null,
          h('div',{class:'home-walk-location',role:'status','aria-live':'polite'},[t('changed')+' · '+walkRoom(HOME_ROOMS.find(r=>r.id===room.value)!.label)]),
          h('div',{class:'home-walk-dpad','aria-label':t('open')},directions.map(([action,symbol,label])=>h('button',{
            type:'button',class:'walk-'+action,'aria-label':t(label as 'forward'),title:t(label as 'forward'),disabled:loading.value||error.value,
            onPointerdown:(event:PointerEvent)=>hold(event,action),onPointerup:()=>view?.hold(action,false),onPointercancel:()=>view?.hold(action,false),onLostpointercapture:()=>view?.hold(action,false),onBlur:()=>view?.hold(action,false),
            onClick:(event:MouseEvent)=>{if(event.detail===0)view?.step(action);},
          },symbol))),
        ]),
        h('aside',{class:'home-walk-shop'},[
          h('p',{class:'home-walk-intro'},t('intro')),
          h('label',[h('span',t('choose')),h('select',{value:selected.value,onChange:(event:Event)=>chooseProduct((event.target as HTMLSelectElement).value)},[
            h('option',{value:''},t('choose')),...choices.value.map(i=>h('option',{value:i.key},i.name)),
          ])]),
          item.value?h('section',{class:'home-walk-product'},[
            h(HomeProductPhoto,{kind:item.value.model,name:product.value?.name??item.value.name,imageUrl:product.value?.imageUrl}),
            h('h3',product.value?.name??item.value.name),h('strong',product.value?money(product.value.price):'—'),
            h('button',{type:'button',class:'home-button home-walk-add',disabled:!product.value||product.value.stock<1,onClick:add},product.value&&product.value.stock>0?t('add'):t('unavailable')),
          ]):h('p',{class:'home-walk-empty'},t('empty')),
          h('div',{class:'home-walk-tools'},[
            h('button',{type:'button',class:'home-button',disabled:loading.value||error.value,onClick:()=>{night.value=!night.value;view?.night(night.value);}},t(night.value?'day':'night')),
            h('button',{type:'button',class:'home-button',disabled:loading.value||error.value,onClick:()=>chooseRoom(room.value)},t('reset')),
          ]),
        ]),
      ]),
      h('p',{id:'home-walk-help',class:'home-walk-help'},t('help')),
    ]);
  },
});
