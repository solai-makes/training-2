import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {db} from '../../../packages/prisma/src/index.ts';
import {startPayment,completeDemo} from '../../public-api/src/payments.ts';
import {demoReady} from '../../public-api/src/payment-providers.ts';
import {syncAutomaticDeliveries} from '../../../packages/prisma/src/automatic-delivery.ts';

if(new URL(process.env.COGNITO_LOCAL_ENDPOINT??'http://invalid').hostname!=='cognito-local')throw Error('This order batch is for the local training environment only.');
if(!demoReady())throw Error('Simulated payments must be enabled for this local sample batch.');
const batch='mixed-payment-20261202-25';
const manifestFile=new URL('../../../.local/mixed-payment-orders-20261202-25.json',import.meta.url);
const ages=[.025,.1,.22,.4,.62,.8,1.15,1.7,2.5,3.1,3.8,4.6,5.15,5.9,6.8,8.1,9.4,11.3,13,14.4,15.3,17.1,19.4,21.3,23.75];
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
 const catalog=await db.$queryRaw`SELECT p.id FROM products p WHERE p.stock>=10 AND p.price>0 AND p.price<=90000 AND NOT EXISTS(SELECT 1 FROM store_product_variants v WHERE v.parent_id=p.id OR v.variant_id=p.id) ORDER BY EXISTS(SELECT 1 FROM store_catalog_seeds s WHERE s.product_id=p.id AND s.seed_key LIKE 'complete-home-outdoor-v1:%') DESC,md5(p.id::text||${batch}) LIMIT 110`;
 if(catalog.length<60)throw Error('Not enough stocked products for this batch.');
 let created=0;const ids=[];
 for(let index=0;index<ages.length;index++){
  const hex=createHash('sha256').update(batch+':'+index).digest('hex');
  const key=hex.slice(0,8)+'-'+hex.slice(8,12)+'-4'+hex.slice(13,16)+'-a'+hex.slice(17,20)+'-'+hex.slice(20,32);
  const prior=(await db.$queryRaw`SELECT order_id AS id FROM store_checkout_keys WHERE customer_id=${manifest.account.id} AND key=${key}::uuid`)[0];
  const location=locations[index%locations.length],provider=['demo_card','demo_qr','cod'][index%3];
  const order=prior??await startPayment(manifest.account.id,key,{
   items:Array.from({length:1+index%4},(_,n)=>({productId:catalog[(index*4+n)%catalog.length].id,quantity:1+(index+n)%3})),
   recipient:{name:manifest.account.name,...location,address:location.address+', Apt '+(401+index),deliveryPreference:['standard','door','reception'][index%3],deliveryInstructions:['Please leave the parcel at reception.','Please ring the bell once on arrival.','Please handle the parcel with care.','Please contact staff if the recipient is unavailable.'][index%4]},
   currency:'JPY',paymentMethod:provider,
  });
  if(provider!=='cod')await completeDemo(order.id,manifest.account.id);
  {
   const when=new Date(manifest.anchor-ages[index]*3600000);
   await db.$transaction(async tx=>{
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(2026110216)`;
    const [row]=await tx.$queryRaw`SELECT payload FROM store_order_details WHERE order_id=${order.id}::uuid FOR UPDATE`;
    if(row.payload.trainingBatch===batch)return;
    const payload={...row.payload,confirmedAt:when.toISOString(),trainingBatch:batch,testOrder:true};delete payload.tracking;
    await tx.$executeRaw`UPDATE store_order_details SET payload=${JSON.stringify(payload)}::jsonb WHERE order_id=${order.id}::uuid`;
    await tx.$executeRaw`UPDATE orders SET created_at=${when},updated_at=now() WHERE id=${order.id}::uuid`;
   });
   if(!prior)created++;
  }
  ids.push(order.id);
 }
 await syncAutomaticDeliveries();
 const stages=await db.$queryRaw`SELECT COALESCE(payload->'tracking'->>'stage','confirmed') AS stage,count(*)::int AS count FROM store_order_details WHERE payload->>'trainingBatch'=${batch} GROUP BY 1 ORDER BY 1`;
 const [check]=await db.$queryRaw`SELECT count(*)::int AS total,count(DISTINCT o.created_at)::int AS distinct_times,count(*) FILTER(WHERE o.status='confirmed')::int AS confirmed_orders FROM orders o JOIN store_order_details d ON d.order_id=o.id WHERE d.payload->>'trainingBatch'=${batch}`;
 const payments=await db.$queryRaw`SELECT p.provider,p.state,count(*)::int AS count FROM store_payments p JOIN store_order_details d ON d.order_id=p.order_id WHERE d.payload->>'trainingBatch'=${batch} GROUP BY 1,2 ORDER BY 1,2`;
 if(check.total!==25||check.distinct_times!==25||check.confirmed_orders!==25)throw Error('Batch count or timeline verification failed.');
 for(const [provider,state,count]of [['cod','due',8],['demo_card','paid',9],['demo_qr','paid',8]])if(!payments.some(p=>p.provider===provider&&p.state===state&&p.count===count))throw Error('Payment verification failed for '+provider);
 const result={batch,created,existing:25-created,customer:manifest.account.name,...check,payments,stages,references:ids.map(id=>id.slice(0,8).toUpperCase()),payment:'Local sample orders only. Card and QR payments are simulated; COD remains due.'};
 await writeFile(new URL('../../../.local/mixed-payment-orders-20261202-25-result.json',import.meta.url),JSON.stringify(result,null,2));
 console.log(JSON.stringify(result,null,2));
}finally{await db.$disconnect();}
