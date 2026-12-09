import {HomeWalk} from './home-walk.ts';
import {walkText} from './home-walk-labels.ts';
import type {RoomSetInfo} from './room-cart.ts';
import {HomeArrangePanel} from './home-arrange-panel.ts';
import {arrangeText} from './home-arrange-labels.ts';
import {parseHomeLayouts,emptyArrangement,type HomeLayouts} from './home-arrangement.ts';
import './home-arrange.css';
import {homeEntrance} from './home-entrance.ts';
import {HOME_OUTDOOR_ITEMS,isOutdoorKey,type OutdoorZone} from '../../../packages/api-contracts/src/home-outdoor.ts';
import {HomeOutdoorShop} from './home-outdoor-shop.ts';
import {defaultOutdoorSelection,outdoorSelectionKeys} from './home-outdoor-data.ts';
import {outdoorText} from './home-outdoor-labels.ts';
import {bundleQuote} from './room-bundle-data.ts';
import {defaultHomeSelection,homeSelectionKeys} from './home-selection.ts';
import {RoomBundle} from './room-bundle.ts';
import type {RoomBundleLine} from './room-bundle-data.ts';
import {defineComponent,ref,computed,onMounted,onBeforeUnmount,watch,nextTick,type PropType} from 'vue';
import {h} from '../../../packages/ui/src/language.ts';
import {money,type Product} from '../../../packages/ui/src/storefront.ts';
import {HOME_ITEMS,HOME_ROOMS,type HomeRoomId} from '../../../packages/api-contracts/src/home-catalog.ts';
import {localCartToast} from '../../../packages/ui/src/local-cart-toast.ts';
import '../../../packages/ui/src/local-cart-toast.css';
import {roomFullscreen} from './room-fullscreen.ts';
import {defaultHomeColors,parseHomeStyles,parseHomeProductColors,type HomeStyles,type HomeColors} from './home-style.ts';
import {HomeProductPhoto} from './home-product-photo.ts';
import './home3d.css';

export const CompleteHome=defineComponent({props:{
 products:{type:Array as PropType<Product[]>,required:true},
 onAdd:{type:Function as PropType<(p:Product)=>boolean|void>,required:true},
 onAddRoom:{type:Function as PropType<(items:Product[], room?:RoomSetInfo)=>boolean>,required:true},
 onView:{type:Function as PropType<(p:Product)=>void>,required:true},
 onBack:{type:Function as PropType<()=>void>,required:true},
 onCart:{type:Function as PropType<()=>void>,required:false},
 onStudy:{type:Function as PropType<()=>void>,required:true}
},setup(props){
 const root=ref<HTMLElement|null>(null),host=ref<HTMLElement|null>(null),fullscreenButton=ref<HTMLButtonElement|null>(null);
 const walkOpen=ref(false),walkButton=ref<HTMLButtonElement|null>(null);
 const stage=ref<'exterior'|'overview'|'room'>('exterior'),selectedRoom=ref<HomeRoomId>('entrance'),selectedKey=ref('entry-shoes');
 const bundleEditor=ref<{replace:(lines:RoomBundleLine[])=>void;open:()=>Promise<void>}|null>(null),wallsVisible=ref(true);
 const bundles=ref<Partial<Record<HomeRoomId,RoomBundleLine[]>>>({});
 const outdoorZone=ref<OutdoorZone>('front'),entrancePhase=ref<'idle'|'approach'|'reveal'>('idle');
 const outdoorDraft=ref<RoomBundleLine[]|null>(null),outdoorIndex=ref(0),outdoorLights=ref(false),outdoorEditor=ref<{open:()=>Promise<void>}|null>(null);
 const outdoorSource=computed(()=>defaultOutdoorSelection(props.products)),outdoorQuote=computed(()=>bundleQuote(props.products,outdoorDraft.value??outdoorSource.value)),outdoorChoices=computed(()=>props.products.filter(p=>HOME_OUTDOOR_ITEMS.some(i=>i.name===p.name)));
 function updateOutdoorBundle(lines:RoomBundleLine[]){outdoorDraft.value=lines;view?.setOutdoorIncluded(outdoorSelectionKeys(lines,props.products));}
 const sideTab=ref<'product'|'colours'|'contents'>('product');
 const inspecting=ref(false),arranging=ref(false),arrangement=ref(emptyArrangement()),savedLayouts=ref<HomeLayouts>({}),layoutSaveError=ref(false);
 const colorTarget=ref<'product'|keyof HomeColors>('product');
 const night=ref(false),rotating=ref(false),loading=ref(true),error=ref(''),message=ref(''),styles=ref<HomeStyles>({}),productStyles=ref<Record<string,string>>({});
 let view:ReturnType<typeof import('./home3d-view.ts').mountHome>|undefined,toast:ReturnType<typeof localCartToast>|undefined,fullscreen:ReturnType<typeof roomFullscreen>|undefined,disposed=false;
 const room=computed(()=>HOME_ROOMS.find(r=>r.id===selectedRoom.value)!);
 const colors=computed(()=>styles.value[selectedRoom.value]??defaultHomeColors(selectedRoom.value));
 const roomItems=computed(()=>HOME_ITEMS.filter(i=>i.room===selectedRoom.value));
 const homeChoices=computed(()=>props.products.filter(p=>HOME_ITEMS.some(i=>i.name===p.name)));
 const initialRoomLines=computed(()=>defaultHomeSelection(selectedRoom.value,props.products));
 const previewItems=computed(()=>{const keys=homeSelectionKeys(bundles.value[selectedRoom.value]??initialRoomLines.value,props.products);return keys.flatMap(key=>{const i=HOME_ITEMS.find(i=>i.key===key);return i?[i]:[];});});
 const currentQuote=computed(()=>bundleQuote(props.products,bundles.value[selectedRoom.value]??initialRoomLines.value));
 const selectedIncluded=computed(()=>previewItems.value.some(i=>i.key===selectedKey.value));
 function updateRoomBundle(lines:RoomBundleLine[]){bundles.value={...bundles.value,[selectedRoom.value]:lines};const keys:string[]=previewItems.value.map(i=>i.key);const lostSelection=!keys.includes(selectedKey.value);if(lostSelection){selectedKey.value=keys[0]??'';if(!keys.length&&colorTarget.value==='product')colorTarget.value='wall';if(inspecting.value){inspecting.value=false;view?.focus(selectedRoom.value);}}view?.setRoomProducts(selectedRoom.value,keys);if(lostSelection&&selectedKey.value)view?.select(selectedKey.value);}
 function replaceRoom(lines:RoomBundleLine[]){if(bundleEditor.value)bundleEditor.value.replace(lines);else updateRoomBundle(lines);}
 function removeRoomProduct(productId:string){replaceRoom((bundles.value[selectedRoom.value]??initialRoomLines.value).filter(line=>line.productId!==productId));message.value='Product deleted from this room.';}
 function deleteSelected(){if(!selectedIncluded.value)return;const selected=HOME_ITEMS.find(i=>i.key===selectedKey.value);replaceRoom((bundles.value[selectedRoom.value]??initialRoomLines.value).filter(line=>{const p=props.products.find(p=>p.id===line.productId);return p?p.name!==selected?.name:line.productId!=='missing:'+selectedKey.value;}));message.value='Product deleted from this room.';}
 function restoreRoom(){view?.resetArrangement(selectedRoom.value);replaceRoom(defaultHomeSelection(selectedRoom.value,props.products));wallsVisible.value=true;view?.setWallsVisible(true);message.value='Room restored.';}
 const item=computed(()=>HOME_ITEMS.find(i=>i.key===selectedKey.value));
 const outdoorItem=computed(()=>HOME_OUTDOOR_ITEMS.find(i=>i.key===selectedKey.value));
 const product=computed(()=>props.products.find(p=>p.name===(outdoorItem.value?.name??item.value?.name)));
 const productColor=computed(()=>{loading.value;styles.value;return productStyles.value[selectedKey.value]??view?.productColor(selectedKey.value)??'#71899d';});
 const activeColor=computed(()=>colorTarget.value==='product'?productColor.value:colors.value[colorTarget.value]);
 const swatches=[['Warm white','#f2eee5'],['Sand','#d6bf98'],['Oak','#a88358'],['Coral','#ce7b6b'],['Sage','#829982'],['Ocean blue','#729bab'],['Blue','#6183ba'],['Plum','#9b80a9'],['Charcoal','#344154']];
 function changeActiveColor(value:string){if(colorTarget.value==='product')setProductColor(value);else setColor(colorTarget.value,value);message.value='';}
 function resetActiveColor(){if(colorTarget.value==='product')resetProductColor();else setColor(colorTarget.value,defaultHomeColors(selectedRoom.value)[colorTarget.value]);}
 function stopArranging(){if(!arranging.value)return;arranging.value=false;view?.setArranging(false);view?.setRotation(rotating.value);}
 function toggleArranging(){if(arranging.value){stopArranging();return;}if(stage.value!=='room'||loading.value)return;if(inspecting.value){inspecting.value=false;view?.focus(selectedRoom.value);}arranging.value=true;view?.setArranging(true,selectedKey.value);}
 function saveLayout(value:HomeLayouts){savedLayouts.value=value;try{localStorage.setItem('solaistore.complete-home.layout.v1',JSON.stringify({version:1,rooms:value}));layoutSaveError.value=false;}catch{layoutSaveError.value=true;}}
 function revealRooms(){stopArranging();inspecting.value=false;stage.value='overview';message.value='';view?.overview();}
 const entrance=homeEntrance({reducedMotion:()=>typeof matchMedia!=='function'||matchMedia('(prefers-reduced-motion: reduce)').matches||!view,
  phase:value=>entrancePhase.value=value,approach:()=>{view?.setTransitioning(true);view?.approachEntry();},arrive:revealRooms,
  finish:()=>{view?.setTransitioning(false);view?.setRotation(rotating.value);void nextTick(()=>{if(!disposed&&stage.value==='overview')root.value?.querySelector<HTMLButtonElement>('.home-room-menu button')?.focus({preventScroll:true});});}});
 function showRooms(){if(stage.value==='exterior')entrance.start();else{entrance.cancel();revealRooms();}}
 function showOutside(){stopArranging();entrance.cancel();outdoorZone.value='front';inspecting.value=false;stage.value='exterior';selectedKey.value='';message.value='';view?.exterior();}
 function showGarden(){stopArranging();entrance.cancel();outdoorZone.value='front';inspecting.value=false;stage.value='exterior';selectedKey.value='';message.value='';view?.garden();}
 function showOutdoorZone(zone:OutdoorZone){stopArranging();entrance.cancel();outdoorZone.value=zone;inspecting.value=false;stage.value='exterior';selectedKey.value='';message.value='';view?.zone(zone);}
 function returnOutsideProduct(){inspecting.value=false;view?.focusOutdoor(selectedKey.value,outdoorIndex.value);}
 function toggleOutdoorLights(){outdoorLights.value=!outdoorLights.value;view?.setOutdoorLights(outdoorLights.value);}
 function chooseRoom(id:HomeRoomId){stopArranging();entrance.cancel();sideTab.value='product';inspecting.value=false;selectedRoom.value=id;selectedKey.value=previewItems.value[0]?.key??'';stage.value='room';message.value='';view?.focus(id);view?.select(selectedKey.value);}
 function chooseItem(key:string,instance?:number){entrance.cancel();if(isOutdoorKey(key)){outdoorZone.value=HOME_OUTDOOR_ITEMS.find(i=>i.key===key)!.zone;if(instance!==undefined)outdoorIndex.value=instance;else if(selectedKey.value!==key)outdoorIndex.value=0;selectedKey.value=key;stage.value='exterior';message.value='';if(inspecting.value)view?.inspect(key);else view?.focusOutdoor(key,outdoorIndex.value);return;}const item=HOME_ITEMS.find(i=>i.key===key);if(!item)return;const roomId=previewItems.value.some(i=>i.key===key)?selectedRoom.value:item.room;const changed=selectedRoom.value!==roomId||stage.value!=='room';selectedRoom.value=roomId;selectedKey.value=key;stage.value='room';if(inspecting.value)view?.inspect(key);else{if(changed)view?.focus(roomId);view?.select(key);}}
 async function inspectProduct(key:string){stopArranging();if(!HOME_ITEMS.some(i=>i.key===key)&&!isOutdoorKey(key))return;inspecting.value=true;colorTarget.value='product';message.value='';chooseItem(key);await nextTick();}
 function backToRoom(){inspecting.value=false;view?.focus(selectedRoom.value);view?.select(selectedKey.value);}
 function setColor(field:keyof HomeColors,value:string){if(!/^#[0-9a-f]{6}$/i.test(value))return;styles.value={...styles.value,[selectedRoom.value]:{...colors.value,[field]:value}};view?.setColors(selectedRoom.value,colors.value);}
 function setProductColor(value:string){if(!/^#[0-9a-f]{6}$/i.test(value))return;productStyles.value={...productStyles.value,[selectedKey.value]:value};view?.setProductColor(selectedKey.value,value);}
 function resetProductColor(){const next={...productStyles.value};delete next[selectedKey.value];view?.setProductColor(selectedKey.value,null);productStyles.value=next;message.value='Product colour reset.';}
 function saveColors(){try{localStorage.setItem('solaistore.complete-home.colors.v1',JSON.stringify(styles.value));localStorage.setItem('solaistore.complete-home.product-colors.v1',JSON.stringify(productStyles.value));message.value='Home colours saved in this browser.';}catch{message.value='Could not save room colours.';}}
 function add(p:Product){if(props.onAdd(p)!==false)toast?.show();}
 async function details(p:Product){await fullscreen?.exit();props.onView(p);}
 const button=(label:string,action:()=>void,disabled=false)=>h('button',{type:'button',class:'home-button',disabled,onClick:action},label);
 function closeWalking(){walkOpen.value=false;void nextTick(()=>walkButton.value?.focus({preventScroll:true}));}
 watch(walkOpen,value=>view?.setPaused(value));
 const walkOptions=computed(()=>({styles:styles.value,finishes:productStyles.value,layouts:savedLayouts.value,selections:Object.fromEntries(HOME_ROOMS.map(r=>[r.id,homeSelectionKeys(bundles.value[r.id]??defaultHomeSelection(r.id,props.products),props.products)]))}));
 const counts=(id:HomeRoomId)=>HOME_ITEMS.filter(i=>i.room===id).length;

 onMounted(async()=>{
  fullscreen=roomFullscreen(root.value!,fullscreenButton.value!);toast=localCartToast(root.value!);
  try{styles.value=parseHomeStyles(localStorage.getItem('solaistore.complete-home.colors.v1')??'');productStyles.value=parseHomeProductColors(localStorage.getItem('solaistore.complete-home.product-colors.v1')??'');savedLayouts.value=parseHomeLayouts(localStorage.getItem('solaistore.complete-home.layout.v1')??'');}catch{}
  try{const {mountHome}=await import('./home3d-view.ts');if(disposed)return;view=mountHome(host.value!,chooseRoom,chooseItem,showRooms,showGarden,showOutdoorZone,{saved:savedLayouts.value,onState:value=>arrangement.value=value,onSave:saveLayout,onExit:stopArranging});
   for(const room of HOME_ROOMS)if(styles.value[room.id])view.setColors(room.id,styles.value[room.id]!);
   for(const [key,color]of Object.entries(productStyles.value))view.setProductColor(key,color);
   for(const [roomId,lines]of Object.entries(bundles.value))view.setRoomProducts(roomId as HomeRoomId,homeSelectionKeys(lines,props.products));
   view.setOutdoorIncluded(outdoorSelectionKeys(outdoorDraft.value??outdoorSource.value,props.products));
   view.setWallsVisible(wallsVisible.value);
   view.setNight(night.value);view.setOutdoorLights(outdoorLights.value);view.setRotation(rotating.value);
   if(stage.value==='overview')view.overview();else if(stage.value==='room'){if(inspecting.value)view.inspect(selectedKey.value);else{view.focus(selectedRoom.value);view.select(selectedKey.value);}}
  }catch{error.value='The 3D house could not load. You can still browse products using the room buttons.';}finally{loading.value=false;}
 });
 watch(night,()=>{outdoorLights.value=night.value;view?.setNight(night.value);view?.setOutdoorLights(outdoorLights.value);});
 onBeforeUnmount(()=>{disposed=true;entrance.dispose();toast?.dispose();fullscreen?.dispose();view?.dispose();});

 return()=>h('section',{class:'home3d-root','data-entrance':entrancePhase.value,'data-arranging':arranging.value,ref:root},[
  h('header',{class:'home-heading'},[
   h('div',[h('span',{class:'home-eyebrow'},'Complete Home 3D'),h('h1',stage.value==='exterior'?outdoorText('title'):stage.value==='overview'?'Choose a room':room.value.label)]),
   h('nav',{class:'home-journey','aria-label':'Home navigation'},[
    button('1 · House',showOutside),button('2 · Rooms',showRooms),button('← Explore 3D spaces',props.onBack)
   ])
  ]),
  h('div',{class:'home-toolbar'},[
   h('button',{type:'button',class:'home-button home-walk-launch',ref:walkButton,disabled:loading.value||!!error.value||entrancePhase.value!=='idle',onClick:()=>walkOpen.value=true},walkText('open')),
   button(night.value?'☀ Day':'☾ Night',()=>night.value=!night.value),
   button(rotating.value?'Stop rotation':'Auto-rotate',()=>{rotating.value=!rotating.value;view?.setRotation(rotating.value);},arranging.value),
   h('button',{type:'button',class:'home-button',ref:fullscreenButton},'Full screen'),
   stage.value==='room'?h('button',{type:'button',class:'home-button home-arrange-toggle','aria-pressed':arranging.value,disabled:loading.value||!previewItems.value.length,onClick:toggleArranging},arrangeText(arranging.value?'done':'title')):null,
   stage.value==='room'&&!arranging.value?button(inspecting.value?'Back to room':'Inspect product in 3D',()=>{if(inspecting.value)backToRoom();else void inspectProduct(selectedKey.value);},!selectedKey.value):null,
   stage.value==='room'&&!inspecting.value&&!arranging.value?button(wallsVisible.value?'Hide walls':'Show walls',()=>{wallsVisible.value=!wallsVisible.value;view?.setWallsVisible(wallsVisible.value);}):null,
   props.onCart?button('Open cart',props.onCart):null
  ]),
  h('nav',{class:'home-room-nav','aria-label':'Home rooms',style:{display:stage.value==='exterior'?'none':'flex'}},HOME_ROOMS.map(r=>h('button',{type:'button','aria-pressed':stage.value==='room'&&r.id===selectedRoom.value,onClick:()=>chooseRoom(r.id)},r.label))),
  h('div',{class:'home-layout home-stage-'+stage.value},[
   h('div',{class:'home-view'},[
    h('div',{class:'home-canvas-wrap'},[
     h('div',{class:'home-canvas',ref:host}),
     entrancePhase.value!=='idle'?h('div',{class:'home-entrance-overlay home-entrance-'+entrancePhase.value,'aria-busy':'true'},[
      h('div',{class:'home-entrance-veil','aria-hidden':'true'}),
      h('div',{class:'home-entrance-status'},[h('span',{role:'status'},outdoorText('entering')),h('button',{type:'button',onClick:()=>entrance.skip()},outdoorText('skip'))])
     ]):null,
     stage.value==='room'&&!inspecting.value&&!previewItems.value.length?h('div',{class:'home-empty-hint',role:'status'},[h('h3','This room is empty'),h('p','Add products or restore the original room.'),h('div',[button('Add products',()=>{void bundleEditor.value?.open();}),button('Restore room',restoreRoom)])]):null,
     loading.value?h('p',{class:'home-view-status',role:'status'},'Loading your complete home…'):null,
     error.value?h('p',{class:'home-view-status',role:'status'},error.value):null
    ]),
    h('p',{class:'home-view-note'},stage.value==='exterior'?outdoorText('hint'):stage.value==='overview'?'Choose a room to open it separately.':inspecting.value?'Drag to inspect every side · scroll or pinch to zoom · use the product list to explore all home products.':'Drag for 360° rotation · zoom with scroll or pinch · click a product to select it.')
   ]),
   h('aside',{class:'home-sidebar'},[
    stage.value==='room'&&!arranging.value?h('nav',{class:'home-side-tabs','aria-label':'Room controls'},(['product','colours','contents'] as const).map(tab=>h('button',{type:'button','aria-pressed':sideTab.value===tab,onClick:()=>sideTab.value=tab},tab==='product'?'Product':tab==='colours'?'Colours':'Room contents'))):null,
    h('div',{class:'home-sidebar-content'},[
     stage.value==='exterior'?h(HomeOutdoorShop,{products:props.products,zone:outdoorZone.value,onZone:showOutdoorZone,entering:entrancePhase.value!=='idle',selectedKey:selectedKey.value,inspecting:inspecting.value,lights:outdoorLights.value,color:productColor.value,onSelect:chooseItem,onInspect:(key:string)=>{void inspectProduct(key);},onReturn:returnOutsideProduct,onEnter:showRooms,onGarden:showGarden,onLights:toggleOutdoorLights,onAdd:add,onView:(p:Product)=>{void details(p);},onColor:setProductColor,onSave:()=>{saveColors();message.value=outdoorText('saved');},onReset:()=>{resetProductColor();message.value='';},message:message.value}):stage.value==='overview'?h('section',{class:'home-room-choice'},[
      h('h2','Where shall we go?'),h('p','Open one room at a time for a clear view.'),h('div',{class:'home-room-menu'},HOME_ROOMS.map(r=>h('button',{type:'button',onClick:()=>chooseRoom(r.id)},[h('strong',r.label),h('small',counts(r.id)+' room products')]))),button('Back outside',showOutside)
     ]):arranging.value?h(HomeArrangePanel,{items:previewItems.value.map(i=>({key:i.key,name:i.name})),state:arrangement.value,saveError:layoutSaveError.value,onSelect:chooseItem,onMove:(x:number,z:number)=>{view?.nudgeArrangement(x,z);},onRotate:(degrees:number)=>{view?.rotateArrangement(degrees);},onUndo:()=>view?.undoArrangement(),onRedo:()=>view?.redoArrangement(),onReset:()=>view?.resetArrangement(selectedRoom.value),onDone:stopArranging}):[
      sideTab.value!=='contents'?h('label',{class:'home-product-select'},[h('span','Choose product'),h('select',{value:selectedKey.value,translate:'no',onChange:(e:Event)=>chooseItem((e.target as HTMLSelectElement).value)},previewItems.value.length||inspecting.value?(inspecting.value?HOME_ITEMS:previewItems.value).map(i=>h('option',{value:i.key},i.name)):[h('option',{value:'',disabled:true},'No products in this room')])]):null,
      sideTab.value==='product'?h('section',{class:'home-product-panel'},[
       item.value?h(HomeProductPhoto,{key:item.value.key,kind:item.value.model,name:product.value?.name??item.value.name,imageUrl:product.value?.imageUrl}):null,
       h('h2',{translate:item.value?'no':undefined},product.value?.name??item.value?.name??'This room is empty'),
       h('strong',{class:'home-price'},product.value?money(product.value.price):'—'),h('small',product.value?product.value.stock+' in stock':'Currently unavailable'),
       button('Add to cart',()=>{if(product.value)add(product.value);},!product.value||product.value.stock<1),
       button(inspecting.value?'Back to room':'Inspect product in 3D',()=>{if(inspecting.value)backToRoom();else void inspectProduct(selectedKey.value);},!selectedKey.value),
       button('View product details',()=>{if(product.value)void details(product.value);},!product.value),
       h('button',{type:'button',class:'home-delete-product',disabled:!selectedIncluded.value,onClick:deleteSelected},'Delete selected product'),
       button('Colours',()=>sideTab.value='colours')
      ]):sideTab.value==='colours'?h('section',{class:'home-colour-panel'},[
       h('h2','Make this room yours'),
       h('div',{class:'home-color-tabs',role:'group','aria-label':'Colour target'},(inspecting.value?(['product'] as const):(['product','wall','floor','accent'] as const)).map(target=>h('button',{type:'button','aria-pressed':colorTarget.value===target,disabled:target==='product'&&!selectedKey.value,onClick:()=>{colorTarget.value=target;message.value='';}},target==='product'?'Product colour':target==='wall'?'Wall colour':target==='floor'?'Floor colour':'Accent colour'))),
       h('div',{class:'home-quick-swatches'},swatches.map(([label,color])=>h('button',{type:'button',class:'home-swatch',style:{background:color},title:label,'aria-label':label,'aria-pressed':activeColor.value.toLowerCase()===color,onClick:()=>changeActiveColor(color)},activeColor.value.toLowerCase()===color?'✓':''))),
       h('label',{class:'home-custom-color'},[h('span','Custom colour'),h('input',{type:'color',value:activeColor.value,'aria-label':'Custom colour',onInput:(e:Event)=>changeActiveColor((e.target as HTMLInputElement).value)})]),
       h('div',{class:'home-panel-actions'},[button('Reset colour',resetActiveColor),button('Save colours',saveColors)]),h('small','Colour changes are visual previews only; product finishes are shown in the catalog.')
      ]):h('section',{class:'home-contents-panel'},[
       h('h2','Room contents'),h('small',currentQuote.value.pieces+' pieces selected'),
       ...currentQuote.value.rows.map(row=>h('div',{class:'home-content-row'},[h(HomeProductPhoto,{kind:HOME_ITEMS.find(i=>i.name===row.product?.name)?.model??'',name:row.product?.name??'Product',imageUrl:row.product?.imageUrl,compact:true}),h('div',[h('strong',{translate:row.product?'no':undefined},row.product?.name??'Product unavailable'),h('small',row.quantity+' × '+(row.product?money(row.product.price):'—'))]),h('button',{type:'button','aria-label':'Delete from room',onClick:()=>removeRoomProduct(row.productId)},'×')])),
       !currentQuote.value.rows.length?h('p','Your room selection is empty. Add products below.'):null,
       button('Add products',()=>{void bundleEditor.value?.open();}),button('Clear room',()=>replaceRoom([]),!currentQuote.value.rows.length),button('Restore room',restoreRoom),
       h('small','The preview shows one model per selected product. Extra quantities are listed in your room selection.')
      ]),
      h('p',{class:'home-color-status',role:'status','aria-live':'polite'},message.value)
     ]
    ])
   ])
  ]),
  walkOpen.value?h(HomeWalk,{products:props.products,room:stage.value==='room'?selectedRoom.value:'entrance',options:walkOptions.value,night:night.value,onAdd:props.onAdd,onClose:closeWalking}):null,
  h('footer',{class:'home-purchase-bar'},[
   h('div',{class:'home-indoor-purchase',style:{display:stage.value==='exterior'?'none':'flex'}},[
   h('div',[h('select',{'aria-label':'Choose a room',value:selectedRoom.value,onChange:(e:Event)=>chooseRoom((e.target as HTMLSelectElement).value as HomeRoomId)},HOME_ROOMS.map(r=>h('option',{value:r.id},r.label))),h('small','Room subtotal'),h('strong',money(currentQuote.value.total)),h('small',currentQuote.value.pieces+' pieces selected')]),
   h(RoomBundle,{ref:bundleEditor,roomKey:selectedRoom.value,title:room.value.label,products:props.products,choices:homeChoices.value,initialItems:initialRoomLines.value,ready:props.products.length>0,onAddRoom:props.onAddRoom,onOpen:()=>{if(stage.value!=='room')chooseRoom(selectedRoom.value);},onChange:updateRoomBundle})
   ]),
   h('div',{class:'home-outdoor-purchase',style:{display:stage.value==='exterior'?'flex':'none'}},[
    h('div',[h('small',outdoorText('subtotal')),h('strong',money(outdoorQuote.value.total)),h('small',outdoorQuote.value.pieces+' '+outdoorText('pieces'))]),
    h('button',{type:'button',class:'home-button home-outdoor-buy',disabled:!props.products.length,onClick:()=>{void outdoorEditor.value?.open();}},outdoorText('review')),
    h(RoomBundle,{ref:outdoorEditor,roomKey:'porch-garden',title:outdoorText('title'),products:props.products,choices:outdoorChoices.value,initialItems:outdoorSource.value,ready:props.products.length>0,onAddRoom:props.onAddRoom,onOpen:()=>{if(stage.value!=='exterior')showOutside();},onChange:updateOutdoorBundle})
   ])
  ])
 ]);
}});
