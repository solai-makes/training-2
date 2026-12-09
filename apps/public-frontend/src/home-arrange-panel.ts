import {defineComponent,h,type PropType} from 'vue';
import {arrangeText as text} from './home-arrange-labels.ts';
import type {ArrangementState} from './home-arrangement.ts';
export const HomeArrangePanel=defineComponent({props:{
  items:{type:Array as PropType<{key:string;name:string}[]>,required:true},state:{type:Object as PropType<ArrangementState>,required:true},saveError:Boolean,
  onSelect:{type:Function as PropType<(key:string)=>void>,required:true},onMove:{type:Function as PropType<(x:number,z:number)=>void>,required:true},onRotate:{type:Function as PropType<(degrees:number)=>void>,required:true},
  onUndo:{type:Function as PropType<()=>void>,required:true},onRedo:{type:Function as PropType<()=>void>,required:true},onReset:{type:Function as PropType<()=>void>,required:true},onDone:{type:Function as PropType<()=>void>,required:true},
},setup(props){
  const button=(label:string,action:()=>void,disabled=false)=>h('button',{type:'button',class:'home-button',disabled,onClick:()=>{if(!disabled)action();}},text(label));
  return()=>h('section',{class:'home-arrange-panel'},[
    h('h2',text('title')),h('p',text('intro')),
    h('label',{class:'home-product-select'},[h('span',text('choose')),h('select',{value:props.state.key,onChange:(event:Event)=>props.onSelect((event.target as HTMLSelectElement).value)},[
      ...(!props.state.key?[h('option',{value:'',disabled:true},text('empty'))]:[]),...props.items.map(item=>h('option',{value:item.key,translate:'no'},item.name)),
    ])]),
    h('div',{class:'home-arrange-pad',role:'group','aria-label':text('move')},[
      h('button',{type:'button',class:'home-button arrange-back','aria-label':text('back'),disabled:!props.state.movable,onClick:()=>{if(props.state.movable)props.onMove(0,-.1);}},'↑'),
      h('button',{type:'button',class:'home-button arrange-left','aria-label':text('left'),disabled:!props.state.movable,onClick:()=>{if(props.state.movable)props.onMove(-.1,0);}},'←'),
      h('span',{'aria-hidden':'true'},'✣'),
      h('button',{type:'button',class:'home-button arrange-right','aria-label':text('right'),disabled:!props.state.movable,onClick:()=>{if(props.state.movable)props.onMove(.1,0);}},'→'),
      h('button',{type:'button',class:'home-button arrange-forward','aria-label':text('forward'),disabled:!props.state.movable,onClick:()=>{if(props.state.movable)props.onMove(0,.1);}},'↓'),
    ]),
    h('div',{class:'home-arrange-rotations'},[button('rotateLeft',()=>props.onRotate(-15),!props.state.movable),button('rotateRight',()=>props.onRotate(15),!props.state.movable)]),
    h('small',text('angle')+': '+props.state.angle+'°'),
    h('p',{class:'home-arrange-feedback'+(!props.state.valid?' is-blocked':''),role:'status','aria-live':'polite'},
      props.state.reason==='overlap'?text('overlap')+' '+props.state.conflicts.map(key=>props.items.find(i=>i.key===key)?.name??key).join(', '):props.state.reason?text(props.state.reason):props.state.key?text('ready'):text('empty')),
    h('div',{class:'home-arrange-history'},[button('undo',props.onUndo,!props.state.canUndo),button('redo',props.onRedo,!props.state.canRedo),button('reset',props.onReset)]),
    h('small',{class:'home-arrange-help'},text('keys')),
    h('small',{role:props.saveError?'alert':undefined},text(props.saveError?'saveError':'saved')),
    h('small',text('note')),
    h('button',{type:'button',class:'home-button btn primary',onClick:props.onDone},text('done')),
  ]);
}});
