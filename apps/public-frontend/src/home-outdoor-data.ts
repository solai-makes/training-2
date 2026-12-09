import {HOME_OUTDOOR_ITEMS,isOutdoorKey} from '../../../packages/api-contracts/src/home-outdoor.ts';
import type {Product} from '../../../packages/ui/src/storefront.ts';
import type {RoomBundleLine} from './room-bundle-data.ts';
export function defaultOutdoorSelection(products:Product[]):RoomBundleLine[]{return HOME_OUTDOOR_ITEMS.map(item=>({productId:products.find(p=>p.name===item.name)?.id??'missing:'+item.key,quantity:item.quantity}));}
export function outdoorSelectionKeys(lines:RoomBundleLine[],products:Product[]){return [...new Set(lines.flatMap(line=>{const product=products.find(p=>p.id===line.productId),item=HOME_OUTDOOR_ITEMS.find(i=>product?product.name===i.name:line.productId==='missing:'+i.key);return item&&isOutdoorKey(item.key)?[item.key]:[];}))];}
