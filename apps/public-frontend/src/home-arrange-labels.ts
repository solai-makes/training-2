import {language} from '../../../packages/ui/src/language.ts';
const rows:Record<string,[string,string,string,string]>={
  title:['Arrange room','அறையை அமைக்கவும்','家具を配置する','布置房间'],done:['Done arranging','அமைப்பை முடி','配置を完了','完成布置'],
  intro:['Drag furniture on the floor grid. Drag empty space to turn the view.','தரை கட்டத்தில் பொருட்களை இழுக்கவும். காட்சியைத் திருப்ப வெற்று இடத்தை இழுக்கவும்.','家具をドラッグして配置。何もない場所をドラッグすると視点を回転できます。','在地面网格上拖动家具，拖动空白区域可旋转视角。'],
  choose:['Choose furniture','பொருளைத் தேர்ந்தெடுக்கவும்','配置する家具を選択','选择家具'],move:['Move on grid','கட்டத்தில் நகர்த்து','グリッドで移動','按网格移动'],
  left:['Move left','இடப்புறம் நகர்த்து','左へ移動','向左移动'],right:['Move right','வலப்புறம் நகர்த்து','右へ移動','向右移动'],back:['Move back','பின்புறம் நகர்த்து','奥へ移動','向后移动'],forward:['Move forward','முன்புறம் நகர்த்து','手前へ移動','向前移动'],
  rotateLeft:['Rotate left 15°','இடப்புறம் 15° திருப்பு','左に15°回転','向左旋转15°'],rotateRight:['Rotate right 15°','வலப்புறம் 15° திருப்பு','右に15°回転','向右旋转15°'],
  angle:['Rotation','சுழற்சி','回転角度','旋转角度'],undo:['Undo','முன் நிலைக்குச் செல்','元に戻す','撤销'],redo:['Redo','மீண்டும் செய்','やり直す','重做'],reset:['Reset layout','அமைப்பை மீட்டமை','配置をリセット','重置布局'],
  ready:['Ready to move. Supported accessories move with their furniture.','நகர்த்தலாம். மேல் வைக்கப்பட்டுள்ள பொருட்களும் தளபாடத்துடன் நகரும்.','移動できます。家具の上の小物も一緒に移動します。','可以移动。家具上的配件会随家具一起移动。'],
  overlap:['Move blocked: overlaps with','நகர்த்த இயலாது: மோதும் பொருள்','重なりがあるため配置できません：','无法放置：与以下商品重叠'],
  bounds:['This arrangement does not fit within the floor.','இந்த அமைப்பு தரைப் பகுதிக்குள் பொருந்தவில்லை.','床の範囲内に配置できません。','此布局超出了地面范围。'],
  fixed:['This item is wall-mounted. Choose a freestanding item to move.','இது சுவரில் பொருத்தப்பட்டுள்ளது. நகர்த்த வேறு பொருளைத் தேர்ந்தெடுக்கவும்.','壁に取り付ける商品です。移動できる家具を選んでください。','此商品为壁挂式，请选择可移动家具。'],
  saved:['Changes save in this browser.','மாற்றங்கள் இந்த உலாவியில் சேமிக்கப்படும்.','変更はこのブラウザーに保存されます。','更改将保存在此浏览器中。'],
  saveError:['The layout could not be saved in this browser.','இந்த உலாவியில் அமைப்பைச் சேமிக்க முடியவில்லை.','このブラウザーに配置を保存できませんでした。','无法在此浏览器中保存布局。'],
  keys:['Arrow keys: move · R: rotate · Esc: cancel / exit','அம்புக்குறிகள்: நகர்த்து · R: சுழற்று · Esc: ரத்து / வெளியேறு','矢印キー：移動・R：回転・Esc：キャンセル／終了','方向键：移动 · R：旋转 · Esc：取消／退出'],
  note:['Visual layout preview. Check catalog dimensions before purchase.','இது காட்சி அமைப்பு மாதிரி. வாங்கும் முன் பட்டியலின் அளவுகளைச் சரிபார்க்கவும்.','見た目の配置プレビューです。購入前に商品寸法をご確認ください。','此为视觉布局预览，购买前请核对商品尺寸。'],
  empty:['Select furniture in the room to begin.','தொடங்க அறையில் உள்ள பொருளைத் தேர்ந்தெடுக்கவும்.','家具を選ぶと配置を始められます。','选择房间中的家具以开始布置。'],
};
export function arrangeText(key:string){return rows[key]?.[{en:0,ta:1,ja:2,zh:3}[language.value]]??key;}
