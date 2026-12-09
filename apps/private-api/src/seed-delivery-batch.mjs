import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {db} from '../../../packages/prisma/src/index.ts';
import {startPayment} from '../../public-api/src/payments.ts';
import {syncAutomaticDeliveries} from '../../../packages/prisma/src/automatic-delivery.ts';

if(new URL(process.env.COGNITO_LOCAL_ENDPOINT??'http://invalid').hostname!=='cognito-local')throw Error('This order batch is for the local training environment only.');
const batch='partner-activity-20261126-30';
const manifestFile=new URL('../../../.local/partner-orders-20261126-30.json',import.meta.url);
const ages=[.03,.12,.25,.48,.7,.95,1.1,1.5,2,2.5,3,3.5,4,4.95,5.05,5.5,6.2,7.1,8,9.3,10.5,12,13.2,14.95,15.2,16.5,18,20,22,23.5];
const locations=[
 {city:'Tokyo',address:'Sakura Heights, 2-4-7 Marunouchi, Chiyoda-ku',postalCode:'100-0005'},
 {city:'Yokohama',address:'Harbor Court, 3-5-2 Minatomirai, Nishi-ku',postalCode:'220-0012'},
 {city:'Osaka',address:'Umeda Residence, 1-6-2 Umeda, Kita-ku',postalCode:'530-0001'},
];
try{
 let manifest;
 try{manifest=JSON.parse(await readFile(manifestFile,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 if(!manifest){
  let account=(await db.$queryRaw`SELECT customer_id AS id,name FROM store_customer_sessions WHERE NOT guest AND expires_at>now() ORDER BY created_at DESC LIMIT 1`)[0];
  if(!account){try{account=JSON.parse(await readFile(new URL('../../../.local/partner-order-batch.json',import.meta.url),'utf8'));}catch{}}
  if(!account)account=(await db.$queryRaw`SELECT o.customer_id AS id,COALESCE(d.payload->'recipient'->>'name','Customer') AS name FROM orders o LEFT JOIN store_order_details d ON d.order_id=o.id ORDER BY o.created_at DESC LIMIT 1`)[0];
  if(!account?.id)throw Error('No existing customer account was found.');
  manifest={batch,account,anchor:Date.now()};
  await mkdir(new URL('../../../.local/',import.meta.url),{recursive:true});
  await writeFile(manifestFile,JSON.stringify(manifest,null,2),{flag:'wx'});
 }
 const catalog=await db.$queryRaw`SELECT p.id FROM products p WHERE p.stock>=20 AND p.price>0 AND p.price<=90000 AND NOT EXISTS(SELECT 1 FROM store_product_variants v WHERE v.parent_id=p.id OR v.variant_id=p.id) ORDER BY md5(p.id::text) LIMIT 90`;
 if(catalog.length<60)throw Error('Not enough stocked products for this batch.');
 let created=0;const ids=[];
 for(let index=0;index<ages.length;index++){
  const hex=createHash('sha256').update(batch+':'+index).digest('hex');
  const key=hex.slice(0,8)+'-'+hex.slice(8,12)+'-4'+hex.slice(13,16)+'-a'+hex.slice(17,20)+'-'+hex.slice(20,32);
  const prior=(await db.$queryRaw`SELECT order_id AS id FROM store_checkout_keys WHERE customer_id=${manifest.account.id} AND key=${key}::uuid`)[0];
  const location=locations[index%locations.length];
  const order=prior??await startPayment(manifest.account.id,key,{
   items:Array.from({length:1+index%3},(_,n)=>({productId:catalog[(index*3+n)%catalog.length].id,quantity:1+(index+n)%2})),
   recipient:{name:manifest.account.name,...location,address:location.address+', Apt '+(201+index),deliveryPreference:['standard','door','reception'][index%3],deliveryInstructions:['Please leave the parcel at reception.','Please ring the bell once on arrival.','Please handle the parcel with care.','Please contact staff if the recipient is unavailable.'][index%4]},
   currency:'JPY',paymentMethod:'cod',
  });
  if(!prior){
   const when=new Date(manifest.anchor-ages[index]*3600000);
   await db.$transaction(async tx=>{
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(2026110216)`;
    const [row]=await tx.$queryRaw`SELECT payload FROM store_order_details WHERE order_id=${order.id}::uuid FOR UPDATE`;
    const payload={...row.payload,confirmedAt:when.toISOString(),trainingBatch:batch,testOrder:true};delete payload.tracking;
    await tx.$executeRaw`UPDATE store_order_details SET payload=${JSON.stringify(payload)}::jsonb WHERE order_id=${order.id}::uuid`;
    await tx.$executeRaw`UPDATE orders SET created_at=${when},updated_at=now() WHERE id=${order.id}::uuid`;
   });
   created++;
  }
  ids.push(order.id);
 }
 await syncAutomaticDeliveries();
 const stages=await db.$queryRaw`SELECT COALESCE(payload->'tracking'->>'stage','confirmed') AS stage,count(*)::int AS count FROM store_order_details WHERE payload->>'trainingBatch'=${batch} GROUP BY 1 ORDER BY 1`;
 const [check]=await db.$queryRaw`SELECT count(*)::int AS total,count(DISTINCT o.created_at)::int AS distinct_times,count(*) FILTER(WHERE d.payload->'payment'->>'provider'='cod' AND d.payload->'payment'->>'state'='due')::int AS cod_due FROM orders o JOIN store_order_details d ON d.order_id=o.id WHERE d.payload->>'trainingBatch'=${batch}`;
 if(check.total!==30||check.distinct_times!==30)throw Error('Batch count or timeline verification failed.');
 const result={batch,created,existing:30-created,customer:manifest.account.name,...check,stages,references:ids.map(id=>id.slice(0,8).toUpperCase()),payment:'Local sample COD orders; no money charged.'};
 await writeFile(new URL('../../../.local/partner-orders-20261126-30-result.json',import.meta.url),JSON.stringify(result,null,2));
 console.log(JSON.stringify(result,null,2));
}finally{await db.$disconnect();}
