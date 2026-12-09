import {defineComponent,computed,ref,h} from 'vue';
import {language} from '../../../packages/ui/src/language.ts';
import {chooseHomePhoto,homePhotoLabels} from './home-photo.ts';

/** Used exclusively by Complete Home; the main catalog keeps its own image renderer. */
export const HomeProductPhoto=defineComponent({props:{kind:{type:String,required:true},name:{type:String,required:true},imageUrl:String,compact:Boolean},setup(props){
 const failed=ref<string[]>([]),photo=computed(()=>chooseHomePhoto(props.kind,props.imageUrl,failed.value)),labels=computed(()=>homePhotoLabels(language.value));
 return()=>{const current=photo.value,l=labels.value;
  if(!current)return h('div',{class:props.compact?'home-photo-thumb home-photo-unavailable':'home-photo-unavailable',role:'img','aria-label':l.unavailable},props.compact?'—':l.unavailable);
  const image=h('img',{key:current.src,src:current.src,alt:props.name+' · '+(current.reference?l.reference:l.catalog),title:current.reference?l.note:undefined,width:900,height:900,loading:'lazy',decoding:'async',onError:()=>{if(!failed.value.includes(current.src))failed.value=[...failed.value,current.src];}});
  if(props.compact)return h('div',{class:'home-photo-thumb',title:current.credit?current.credit.author+' · '+current.credit.license:undefined},[image]);
  return h('figure',{class:'home-product-photograph'},[
   h('div',{class:'home-photo-image'},[image]),
   h('figcaption',[
    h('span',{title:current.reference?l.note:undefined},current.reference?l.reference:l.catalog),
    current.credit?h('details',{class:'home-photo-credit'},[
     h('summary',l.credit),h('div',[
      h('a',{href:current.credit.page,target:'_blank',rel:'noopener noreferrer',translate:'no'},current.credit.author),
      h('a',{href:current.credit.licenseUrl,target:'_blank',rel:'noopener noreferrer',translate:'no'},current.credit.license)
     ])
    ]):null
   ])
  ]);
 };
}});
