import {language} from '../../../packages/ui/src/language.ts';
const rows:Record<string,[string,string,string,string]>={
 "entering":["Opening your home…","வீட்டிற்குள் செல்கிறோம்…","家の中へ移動中…","正在进入屋内…"],
 "sevenRooms":["Explore all seven rooms →","ஏழு அறைகளையும் பாருங்கள் →","7つの部屋を見てみる →","探索全部七个房间 →"],
 "areas":["Outdoor areas","வெளிப்புறப் பகுதிகள்","屋外エリア","户外区域"],
 "front":["Porch & front garden","முகப்பு மற்றும் முன் தோட்டம்","玄関・前庭","门廊与前花园"],
 "parking":["Parking court","கார் நிறுத்தம்","駐車スペース","停车区"],
 "backyard":["Backyard terrace","பின்புற முற்றம்","裏庭テラス","后院露台"],
 "side":["Side passage","பக்கவாட்டுப் பாதை","サイドスペース","侧边通道"],
 "carNote":["Explore the car and shop charging, storage and car-care accessories. The car is part of the scene.","காரைப் பார்த்து சார்ஜர், சேமிப்பு மற்றும் பராமரிப்புப் பொருட்களை வாங்குங்கள். கார் காட்சியின் ஒரு பகுதி.","車のある暮らしをイメージしながら、充電・収納・カーケア用品を選べます。車は展示用です。","欣赏车辆，选购充电、收纳和汽车护理用品。车辆为场景陈设。"],
 "skip":["Skip animation","அனிமேஷனைத் தவிர்","アニメーションをスキップ","跳过动画"],
 "garage-charger":["EV charging stand","மின்கார் சார்ஜிங் நிலையம்","EV充電スタンド","电动车充电桩"],
 "garage-cabinet":["Garage storage cabinet","கார் நிறுத்த சேமிப்பு அலமாரி","ガレージ収納庫","车库收纳柜"],
 "car-care-kit":["Car care bucket kit","கார் பராமரிப்புத் தொகுப்பு","カーケアバケツセット","汽车护理桶套装"],
 "wheel-stop":["Parking wheel stop","சக்கரத் தடுப்பு","駐車用タイヤ止め","停车挡轮器"],
 "patio-chair":["Teak patio armchair","தேக்கு வெளிப்புற நாற்காலி","チーク材のガーデンチェア","柚木户外扶手椅"],
 "patio-table":["Round patio table","வட்ட முற்ற மேசை","ラウンドガーデンテーブル","圆形庭院桌"],
 "garden-grill":["Outdoor barbecue","வெளிப்புற பார்பிக்யூ அடுப்பு","屋外バーベキューグリル","户外烧烤炉"],
 "patio-rug":["Weatherproof patio rug","வெளிப்புறத் தரைவிரிப்பு","屋外用テラスラグ","耐候庭院地毯"],
 "hose-reel":["Garden hose reel","தோட்ட நீர்க்குழாய் சுருள்","ガーデンホースリール","花园水管卷盘"],
 "recycling-bin":["Outdoor recycling bin","வெளிப்புற மறுசுழற்சித் தொட்டி","屋外リサイクルボックス","户外回收箱"],
 title:['Around your home','உங்கள் வீட்டைச் சுற்றி','家のまわりを楽しむ','探索家的户外空间'],intro:["Explore this area in 3D. Select a product to inspect, customise or add to your cart.","இந்த இடத்தை 3D-இல் பாருங்கள். பொருளைத் தேர்ந்தெடுத்து ஆய்வு செய்யவும், நிறம் மாற்றவும் அல்லது கூடையில் சேர்க்கவும்.","3Dで商品を選んで、詳しく見たり、色を変えたり、カートに追加できます。","在3D中探索此区域，选择商品查看细节、更换颜色或加入购物车。"],garden:['Explore garden','தோட்டத்தைப் பார்','庭を見る','查看花园'],enter:["Enter home","வீட்டிற்குள் செல்","部屋の中へ","进入屋内"],outside:['Back to house','வீட்டின் வெளிப்புறம்','家の外観に戻る','返回房屋外观'],choose:['Choose an outdoor product','வெளிப்புறப் பொருளைத் தேர்ந்தெடு','屋外商品を選ぶ','选择户外商品'],inspect:['Inspect in 3D','3D-இல் பார்','3Dで詳しく見る','3D查看'],return:['Return to garden','தோட்டத்திற்குத் திரும்பு','庭に戻る','返回花园'],add:['Add to cart','கூடையில் சேர்','カートに追加','加入购物车'],details:['Product details','பொருள் விவரங்கள்','商品詳細','商品详情'],stock:['in stock','இருப்பில் உள்ளது','点在庫あり','件有货'],unavailable:['Currently unavailable','தற்போது கிடைக்கவில்லை','現在購入できません','暂不可购买'],lightsOn:['Turn lights on','விளக்குகளை இயக்கு','屋外照明をつける','开启户外灯'],lightsOff:['Turn lights off','விளக்குகளை அணை','屋外照明を消す','关闭户外灯'],color:['Product colour','பொருளின் நிறம்','商品の色','商品颜色'],save:['Save colour','நிறத்தைச் சேமி','色を保存','保存颜色'],review:["Review outdoor collection","வெளிப்புறத் தொகுப்பைப் பார்","屋外アイテムをまとめて確認","查看户外商品组合"],subtotal:['Outdoor subtotal','வெளிப்புறத் தொகுப்பு மொத்தம்','屋外セット小計','户外套装小计'],pieces:['pieces selected','பொருட்கள் தேர்ந்தெடுக்கப்பட்டன','点を選択中','件已选择'],hint:['Drag to rotate · click an item or its marker to shop.','சுழற்ற இழுக்கவும் · வாங்கப் பொருளையோ குறியையோ அழுத்தவும்.','ドラッグで回転・商品やマーカーをクリックして購入できます。','拖动旋转，点击商品或标记即可选购。'],quantity:['Quantity','எண்ணிக்கை','数量','数量'],reset:['Reset colour','நிறத்தை மீட்டமை','色をリセット','重置颜色'],saved:['Outdoor colour saved.','வெளிப்புறப் பொருளின் நிறம் சேமிக்கப்பட்டது.','屋外商品の色を保存しました。','户外商品颜色已保存。'],
 'porch-light':['Porch wall light','முகப்பு சுவர் விளக்கு','玄関ウォールライト','门廊壁灯'],'porch-planter':['Outdoor planter','வெளிப்புறச் செடித்தொட்டி','屋外プランター','户外花盆'],'garden-bench':['Garden bench','தோட்ட இருக்கை','ガーデンベンチ','花园长椅'],'path-light':['Solar path light','சூரிய சக்திப் பாதை விளக்கு','ソーラーガーデンライト','太阳能地灯'],'flower-bed':['Flower planter','பூச்செடித் தொட்டி','フラワープランター','花卉种植箱'],'watering-can':['Watering can','நீரூற்றும் கலன்','じょうろ','浇水壶']
};
export function outdoorText(key:string){const index={en:0,ta:1,ja:2,zh:3}[language.value];return rows[key]?.[index]??key;}
