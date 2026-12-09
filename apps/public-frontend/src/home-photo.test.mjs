import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir,stat} from 'node:fs/promises';
import {createSSRApp} from 'vue';
import {renderToString} from 'vue/server-renderer';
import {HOME_ITEMS} from '../../../packages/api-contracts/src/home-catalog.ts';
import {HOME_PHOTOS} from './home-photo-data.ts';
import {chooseHomePhoto,homePhotoLabels} from './home-photo.ts';
import {HomeProductPhoto} from './home-product-photo.ts';
import {language} from '../../../packages/ui/src/language.ts';

test('all 48 home products have locally bundled photographic references with source credits',async()=>{
 assert.equal(Object.keys(HOME_PHOTOS).length,38);for(const item of HOME_ITEMS){const photo=chooseHomePhoto(item.model);assert.ok(photo,item.key);assert.equal(photo.reference,true);assert.match(photo.src,/^\/home-photos\/[a-z]+\.webp$/);}
 let bytes=0;const manifest=JSON.parse(await readFile(new URL('../public/home-photos/sources.json',import.meta.url),'utf8'));for(const [kind,photo]of Object.entries(HOME_PHOTOS)){assert.ok(photo.author&&photo.license);assert.match(photo.page,/^https:\/\/(www\.pexels\.com|commons\.wikimedia\.org)\//);assert.match(photo.licenseUrl,/^https:\//);const file=new URL('../public'+photo.src,import.meta.url),data=await readFile(file);assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');bytes+=(await stat(file)).size;assert.ok(manifest.some(r=>r.kind===kind&&r.author===photo.author));}assert.ok(bytes<2_500_000,'Keep the complete photo set compact');
});
test('uploaded catalog images take priority; invalid or failed images fall back without a retry loop',()=>{
 const uploaded='/api/product-images/12345678-1234-1234-1234-123456789abc/'+'a'.repeat(64),actual=chooseHomePhoto('sofa',uploaded);assert.equal(actual.src,uploaded);assert.equal(actual.reference,false);assert.equal(actual.credit,null);
 for(const invalid of ['https://example.com/photo.jpg','javascript:alert(1)','data:image/svg+xml,bad','/home-photos/../../private'])assert.equal(chooseHomePhoto('sofa',invalid).reference,true);
 const fallback=chooseHomePhoto('sofa',uploaded,[uploaded]);assert.equal(fallback.src,HOME_PHOTOS.sofa.src);assert.equal(chooseHomePhoto('sofa',uploaded,[uploaded,fallback.src]),null);assert.equal(chooseHomePhoto('unknown'),null);
});
test('the real-photo component renders accessible reference labels and credits in all four languages',async()=>{
 const before=language.value;try{for(const locale of ['en','ta','ja','zh']){language.value=locale;const labels=homePhotoLabels(locale);assert.ok(labels.reference&&labels.catalog&&labels.note&&labels.credit);const markup=await renderToString(createSSRApp(HomeProductPhoto,{kind:'sofa',name:'Home sofa'}));assert.ok(markup.includes(labels.reference));assert.ok(markup.includes(labels.credit));assert.match(markup,/<img[^>]*src="\/home-photos\/sofa.webp"/);assert.match(markup,/rel="noopener noreferrer"/);assert.doesNotMatch(markup,/<svg/);}}finally{language.value=before;}
});
test('uploaded photo rendering does not label an actual catalog photo as a reference',async()=>{
 const uploaded='/api/product-images/12345678-1234-1234-1234-123456789abc/'+'b'.repeat(64),labels=homePhotoLabels(language.value);const markup=await renderToString(createSSRApp(HomeProductPhoto,{kind:'pot',name:'Stockpot',imageUrl:uploaded}));assert.ok(markup.includes(uploaded));assert.ok(markup.includes(labels.catalog));assert.ok(!markup.includes(labels.reference));assert.ok(!markup.includes('pexels.com'));
});
test('photographic UI stays within Complete Home and its separate walking view',async()=>{
 const base=new URL('./',import.meta.url),consumers=[];for(const file of await readdir(base)){if(!file.endsWith('.ts')||file==='home-product-photo.ts')continue;const text=await readFile(new URL(file,base),'utf8');if(text.includes("from './home-product-photo.ts'"))consumers.push(file);}assert.deepEqual(consumers.sort(),['home-walk.ts','home3d.ts'].sort());
});
