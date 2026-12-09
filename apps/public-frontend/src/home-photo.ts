import {HOME_PHOTOS,type HomePhoto} from './home-photo-data.ts';
import type {Language} from '../../../packages/ui/src/language.ts';

const localProductImage=/^\/api\/product-images\/[0-9a-f-]{36}\/[0-9a-f]{64}$/;
export type HomePhotoChoice={src:string;reference:boolean;credit:HomePhoto|null};
export function chooseHomePhoto(kind:string,imageUrl?:string,failed:ReadonlyArray<string>=[]):HomePhotoChoice|null{
 if(imageUrl&&localProductImage.test(imageUrl)&&!failed.includes(imageUrl))return {src:imageUrl,reference:false,credit:null};
 const credit=HOME_PHOTOS[kind];if(!credit||failed.includes(credit.src))return null;
 return {src:credit.src,reference:true,credit};
}
const labels={
 en:{reference:'Reference photo',catalog:'Product photo',credit:'Photo credit',unavailable:'Photo unavailable',note:'Reference photograph; the actual product and preview colours may differ.'},
 ta:{reference:'குறிப்புப் புகைப்படம்',catalog:'பொருளின் புகைப்படம்',credit:'புகைப்பட நன்றி',unavailable:'புகைப்படம் கிடைக்கவில்லை',note:'குறிப்புப் புகைப்படம்; உண்மையான பொருளும் முன்னோட்ட நிறங்களும் மாறுபடலாம்.'},
 ja:{reference:'参考写真',catalog:'商品写真',credit:'写真クレジット',unavailable:'写真を表示できません',note:'参考写真です。実際の商品や3Dプレビューの色とは異なる場合があります。'},
 zh:{reference:'参考照片',catalog:'商品照片',credit:'照片署名',unavailable:'照片暂不可用',note:'参考照片；实际商品及预览颜色可能有所不同。'}
};
export function homePhotoLabels(language:Language){return labels[language]??labels.en;}
