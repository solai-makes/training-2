import type {CartItem,Product} from '../../../packages/ui/src/storefront.ts';
export type RoomSetInfo={key:string;name:string};
export type CartRoomSet=RoomSetInfo&{id:string;lines:CartItem[]};
export type CartEdit={ok:boolean;cart:CartItem[];sets:CartRoomSet[];reason?:'stock'|'limit'|'invalid'};
const copy=(sets:CartRoomSet[])=>sets.map(set=>({...set,lines:set.lines.map(line=>({...line}))}));
function totals(cart:CartItem[]){const result=new Map<string,number>();for(const line of cart)if(Number.isSafeInteger(line.quantity)&&line.quantity>0)result.set(line.productId,(result.get(line.productId)??0)+line.quantity);return result;}
const rows=(values:Map<string,number>)=>[...values].filter(([,quantity])=>quantity>0).map(([productId,quantity])=>({productId,quantity}));
/** Grouping is display metadata; checkout continues to use one aggregated row per SKU. */
export function reconcileRoomSets(cart:CartItem[],sets:CartRoomSet[]):CartRoomSet[]{
  const left=totals(cart),seen=new Set<string>(),result:CartRoomSet[]=[];
  for(const set of sets){if(seen.has(set.id))continue;seen.add(set.id);const lines:CartItem[]=[],products=new Set<string>();
    for(const line of set.lines){if(products.has(line.productId)||!Number.isSafeInteger(line.quantity)||line.quantity<1)continue;products.add(line.productId);const quantity=Math.min(line.quantity,left.get(line.productId)??0);if(quantity>0){lines.push({productId:line.productId,quantity});left.set(line.productId,(left.get(line.productId)??0)-quantity);}}
    if(lines.length)result.push({...set,lines});
  }return result;
}
export function partitionRoomCart(cart:CartItem[],sets:CartRoomSet[]){const valid=reconcileRoomSets(cart,sets),left=totals(cart);for(const set of valid)for(const line of set.lines)left.set(line.productId,(left.get(line.productId)??0)-line.quantity);return {sets:valid,loose:rows(left)};}
export function parseRoomCart(raw:string,cart:CartItem[]):CartRoomSet[]{
  try{const value=JSON.parse(raw);if(value?.version!==1||!Array.isArray(value.sets))return [];
    const sets:CartRoomSet[]=value.sets.slice(0,100).flatMap((set:CartRoomSet)=>{
      if(!set||typeof set.id!=='string'||!/^[-\w]{1,100}$/.test(set.id)||typeof set.key!=='string'||!/^[-\w]{1,80}$/.test(set.key)||typeof set.name!=='string'||!set.name.trim()||!Array.isArray(set.lines))return [];
      const lines=set.lines.slice(0,50).filter(line=>line&&typeof line.productId==='string'&&Number.isSafeInteger(line.quantity)&&line.quantity>0&&line.quantity<=1000).map(line=>({productId:line.productId,quantity:line.quantity}));
      return [{id:set.id,key:set.key,name:set.name.trim().slice(0,120),lines}];
    });return reconcileRoomSets(cart,sets);
  }catch{return [];}
}
export function addRoomSet(cart:CartItem[],sets:CartRoomSet[],products:Product[],info:RoomSetInfo,id:string):CartEdit{
  const reject=(reason:CartEdit['reason']):CartEdit=>({ok:false,cart,sets,reason});
  if(!products.length||products.length>1000||!info.name.trim()||!/^[-\w]{1,80}$/.test(info.key)||!/^[-\w]{1,100}$/.test(id)||sets.some(set=>set.id===id))return reject('invalid');
  const current=totals(cart),added=new Map<string,{product:Product;quantity:number}>();
  for(const product of products){const old=added.get(product.id);added.set(product.id,{product,quantity:(old?.quantity??0)+1});}
  if(sets.length>=100||new Set([...current.keys(),...added.keys()]).size>50)return reject('limit');
  if([...added.values()].some(({product,quantity})=>product.variants?.length||product.variantParentId||!Number.isSafeInteger(product.price)||product.price<0||quantity+(current.get(product.id)??0)>Math.min(product.stock,1000)))return reject('stock');
  const lines=[...added].map(([productId,{quantity}])=>({productId,quantity}));for(const line of lines)current.set(line.productId,(current.get(line.productId)??0)+line.quantity);
  return {ok:true,cart:rows(current),sets:[...reconcileRoomSets(cart,sets),{id,key:info.key,name:info.name.trim().slice(0,120),lines}]};
}
export function changeRoomQuantity(cart:CartItem[],sets:CartRoomSet[],setId:string|null,productId:string,value:number,stock:number):CartEdit{
  const valid=reconcileRoomSets(cart,sets),partition=partitionRoomCart(cart,valid),group=setId?valid.find(set=>set.id===setId):null;
  const line=(setId?group?.lines:partition.loose)?.find(line=>line.productId===productId),reject=(reason:CartEdit['reason']):CartEdit=>({ok:false,cart,sets,reason});
  if(!line||!Number.isSafeInteger(value)||value<0||value>1000)return reject('invalid');
  const current=totals(cart),total=(current.get(productId)??0)-line.quantity+value;
  if(value>line.quantity&&total>Math.min(stock,1000))return reject('stock');
  current.set(productId,total);const next=copy(valid);
  if(setId){const target=next.find(set=>set.id===setId)!;target.lines=value?target.lines.map(item=>item.productId===productId?{...item,quantity:value}:item):target.lines.filter(item=>item.productId!==productId);}
  const updated=rows(current);return {ok:true,cart:updated,sets:reconcileRoomSets(updated,next)};
}
export function removeRoomSet(cart:CartItem[],sets:CartRoomSet[],id:string):CartEdit{
  const valid=reconcileRoomSets(cart,sets),set=valid.find(item=>item.id===id);if(!set)return {ok:false,cart,sets,reason:'invalid'};const current=totals(cart);for(const line of set.lines)current.set(line.productId,(current.get(line.productId)??0)-line.quantity);return {ok:true,cart:rows(current),sets:valid.filter(item=>item.id!==id)};
}
