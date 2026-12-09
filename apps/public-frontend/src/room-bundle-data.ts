import type {Product} from '../../../packages/ui/src/storefront.ts';
export type RoomBundleLine={productId:string;quantity:number};
export function bundleLines(products:Product[]):RoomBundleLine[]{const result=new Map<string,number>();for(const p of products)result.set(p.id,(result.get(p.id)??0)+1);return [...result].map(([productId,quantity])=>({productId,quantity}));}
export function bundleQuote(products:Product[],lines:RoomBundleLine[]){
 const rows=lines.map(line=>{const product=products.find(p=>p.id===line.productId);const valid=Number.isSafeInteger(line.quantity)&&line.quantity>0&&line.quantity<=1000;return {...line,product,available:!!product&&valid&&product.stock>=line.quantity&&!product.variantParentId&&!product.variants?.length&&Number.isSafeInteger(product.price)&&product.price>=0};});
 const pieces=rows.reduce((n,r)=>n+(Number.isSafeInteger(r.quantity)?r.quantity:0),0),total=rows.reduce((n,r)=>n+(r.product?.price??0)*r.quantity,0);
 return {rows,pieces,total,available:rows.length>0&&rows.length<=50&&new Set(rows.map(r=>r.productId)).size===rows.length&&pieces<=1000&&rows.every(r=>r.available)&&Number.isSafeInteger(total)};
}
