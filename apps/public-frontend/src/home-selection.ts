import type {Product} from '../../../packages/ui/src/storefront.ts';
import {HOME_ITEMS,type HomeRoomId} from '../../../packages/api-contracts/src/home-catalog.ts';
import type {RoomBundleLine} from './room-bundle-data.ts';
export function defaultHomeSelection(room:HomeRoomId,products:Product[]):RoomBundleLine[]{return HOME_ITEMS.filter(i=>i.room===room).map(i=>({productId:products.find(p=>p.name===i.name)?.id??'missing:'+i.key,quantity:1}));}
/** A missing catalog row must not erase its known concept model. Empty selections stay empty. */
export function homeSelectionKeys(lines:RoomBundleLine[],products:Product[]):string[]{return [...new Set(lines.flatMap(line=>{const p=products.find(p=>p.id===line.productId),item=HOME_ITEMS.find(i=>p?i.name===p.name:line.productId==='missing:'+i.key);return item?[item.key]:[];}))];}
