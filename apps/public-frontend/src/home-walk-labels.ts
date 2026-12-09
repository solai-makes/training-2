import {language,t} from '../../../packages/ui/src/language.ts';
const rows={
  open:['Walk inside','家の中を歩く','வீட்டிற்குள் நடந்து பாருங்கள்','步入屋内'],
  title:['Walk through your home','家の中を歩いて探索','வீட்டிற்குள் நடந்து பாருங்கள்','漫游您的家'],
  close:['Exit walking view','ウォークビューを終了','நடை காட்சியிலிருந்து வெளியேறு','退出漫游'],
  help:['WASD / arrows: move · drag: look · Q / R: turn · E: select · Esc: exit','WASD／矢印：移動・ドラッグ：見回す・Q／R：旋回・E：商品を選択・Esc：終了','WASD / அம்புகள்: நகர · இழுக்க: சுற்றிப் பார்க்க · Q / R: திரும்ப · E: தேர்வு · Esc: வெளியேறு','WASD／方向键移动 · 拖动环视 · Q／R转向 · E选择 · Esc退出'],
  intro:['Explore at eye level. Click a nearby product to see its price and add it to your cart.','目線の高さで探索できます。近くの商品をクリックすると価格を確認し、カートに追加できます。','கண் உயரத்தில் ஆராயுங்கள். அருகிலுள்ள பொருளைத் தேர்ந்தெடுத்து விலையைக் காணவும், கூடையில் சேர்க்கவும்.','以第一人称探索，点击附近商品查看价格并加入购物车。'],
  choose:['Products in this room','この部屋の商品','இந்த அறையிலுள்ள பொருட்கள்','本房间商品'],
  empty:['Choose a product in the room to start shopping.','部屋の商品を選んでお買い物を始めましょう。','அறையிலுள்ள பொருளைத் தேர்ந்தெடுத்து வாங்கத் தொடங்குங்கள்.','选择房间中的商品开始购物。'],
  forward:['Walk forward','前に進む','முன்னே நட','向前移动'],
  back:['Walk backward','後ろに下がる','பின்னே நட','向后移动'],
  left:['Step left','左に移動','இடப்பக்கம் நகர','向左移动'],
  right:['Step right','右に移動','வலப்பக்கம் நகர','向右移动'],
  turnLeft:['Turn left','左を向く','இடப்பக்கம் திரும்ப','向左转'],
  turnRight:['Turn right','右を向く','வலப்பக்கம் திரும்ப','向右转'],
  reset:['Reset position','位置を戻す','இடத்தை மீட்டமை','重置位置'],
  loading:['Opening walking view…','ウォークビューを準備中…','நடை காட்சி திறக்கிறது…','正在打开漫游视图…'],
  failed:['Walking view could not load. Exit to continue using the regular 3D view.','ウォークビューを読み込めませんでした。終了すると通常の3D表示に戻れます。','நடை காட்சியை ஏற்ற முடியவில்லை. வெளியேறி வழக்கமான 3D காட்சியைப் பயன்படுத்துங்கள்.','无法加载漫游视图，请退出以继续使用普通3D视图。'],
  blocked:['There is no clear standing space in this room. Try another room or edit its layout.','この部屋に立てる空間がありません。別の部屋を選ぶか、配置を変更してください。','இந்த அறையில் நிற்க இடமில்லை. வேறொரு அறையைத் தேர்ந்தெடுக்கவும் அல்லது அமைப்பை மாற்றவும்.','此房间没有安全站立空间，请选择其他房间或调整布局。'],
  changed:['Room changed','移動先','அறை மாறியது','已切换房间'],
  unavailable:['Currently unavailable','現在お取り扱いできません','தற்போது கிடைக்கவில்லை','暂时无货'],
  add:['Add to cart','カートに追加','கூடையில் சேர்','加入购物车'],
  day:['Day','昼','பகல்','白天'],night:['Night','夜','இரவு','夜晚'],
  rooms:['Go to a room','部屋へ移動','அறைக்குச் செல்','前往房间'],
} as const;
export function walkText(key:keyof typeof rows){return rows[key][({en:0,ja:1,ta:2,zh:3} as const)[language.value]];}
export function walkRoom(label:string){return t(label);}
