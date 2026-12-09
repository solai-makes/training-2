import {language} from '../../../packages/ui/src/language.ts';
import type {RoomSetInfo} from './room-cart.ts';
const labels:Record<string,[string,string,string,string]>={
  quantity:['Quantity','எண்ணிக்கை','数量','数量'],
  limit:['Your cart is full. Remove a room set or some products.','கூடை நிரம்பியுள்ளது. ஓர் அறைத் தொகுப்பையோ சில பொருட்களையோ நீக்கவும்.','カートの上限に達しました。セットや商品を削除してください。','购物车已满，请移除一套房间商品或部分商品。'],
  set:['Room set','அறைத் தொகுப்பு','ルームセット','房间套装'],view:['Click to view products','பொருட்களைப் பார்க்க அழுத்தவும்','クリックして商品を確認','点击查看商品'],remove:['Remove room set','அறைத் தொகுப்பை நீக்கு','ルームセットを削除','移除房间套装'],pieces:['items in this set','பொருட்கள் இந்தத் தொகுப்பில்','点のセット','件商品'],other:['Other products','மற்ற பொருட்கள்','その他の商品','其他商品'],attention:['Some products need attention before checkout.','பணம் செலுத்தும் முன் சில பொருட்களைச் சரிபார்க்கவும்.','購入前に商品の在庫をご確認ください。','结账前请检查部分商品。'],
  entrance:['Entrance','நுழைவிடம்','玄関','玄关'],kitchen:['Kitchen','சமையலறை','キッチン','厨房'],bathroom:['Bathroom','குளியலறை','浴室','浴室'],bedroom:['Main bedroom','முதன்மை படுக்கையறை','主寝室','主卧室'],bedroom2:['Second bedroom','இரண்டாவது படுக்கையறை','セカンドベッドルーム','次卧室'],living:['Living room','வரவேற்பறை','リビング','客厅'],study:['Study room','படிப்பறை','書斎','书房'],
  'porch-garden':['Outdoor collection','வெளிப்புறத் தொகுப்பு','屋外アイテム','户外商品组合'],'planner-gaming':['Gaming setup','கேமிங் அமைப்பு','ゲーミングルーム','游戏空间'],'planner-study':['Study corner','படிக்கும் இடம்','学習コーナー','学习角'],'planner-general':['Custom room','தனிப்பயன் அறை','カスタムルーム','自定义房间'],'original-room':['Everyday workspace','அன்றாட வேலை அறை','ワークスペース','日常工作空间'],
};
export function roomCartText(key:string){return labels[key]?.[{en:0,ta:1,ja:2,zh:3}[language.value]]??key;}
export function roomSetName(set:RoomSetInfo){return Object.hasOwn(labels,set.key)?roomCartText(set.key):set.name;}
