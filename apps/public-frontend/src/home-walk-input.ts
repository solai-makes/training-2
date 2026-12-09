export type WalkAction='forward'|'back'|'left'|'right'|'turnLeft'|'turnRight';
const actions:Record<string,WalkAction>={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyQ:'turnLeft',KeyR:'turnRight'};
/** Scoped input: typing in a product form cannot move the camera. No pointer lock or global movement keys. */
export function bindWalkInput(canvas:HTMLElement,options:{look:(x:number,y:number)=>void;pick:(x?:number,y?:number)=>void;reset:()=>void;blurTarget?:EventTarget;visibilityTarget?:EventTarget}){
  const held=new Set<WalkAction>();let pointer:number|null=null,start={x:0,y:0},last={x:0,y:0},dragged=false;
  const blurTarget=options.blurTarget??window,visibilityTarget=options.visibilityTarget??document;
  function clear(){held.clear();if(pointer!==null){try{canvas.releasePointerCapture(pointer);}catch{}pointer=null;}}
  function down(event:PointerEvent){if(event.button!==0||event.isPrimary===false)return;clear();canvas.focus({preventScroll:true});pointer=event.pointerId;start=last={x:event.clientX,y:event.clientY};dragged=false;try{canvas.setPointerCapture(pointer);}catch{}}
  function move(event:PointerEvent){if(pointer!==event.pointerId)return;const dx=event.clientX-last.x,dy=event.clientY-last.y;last={x:event.clientX,y:event.clientY};if(Math.hypot(event.clientX-start.x,event.clientY-start.y)>5)dragged=true;if(dragged)options.look(dx,dy);}
  function up(event:PointerEvent){if(pointer!==event.pointerId)return;const select=!dragged;clear();if(select)options.pick(event.clientX,event.clientY);}
  function keyDown(event:KeyboardEvent){if(event.ctrlKey||event.altKey||event.metaKey)return;const action=actions[event.code];if(action){event.preventDefault();held.add(action);}else if(event.code==='KeyE'||event.code==='Enter'){event.preventDefault();if(!event.repeat)options.pick();}else if(event.code==='Home'){event.preventDefault();options.reset();}}
  function keyUp(event:KeyboardEvent){const action=actions[event.code];if(action){event.preventDefault();held.delete(action);}}
  const listeners:Array<[EventTarget,string,EventListener]>=[
    [canvas,'pointerdown',down as EventListener],[canvas,'pointermove',move as EventListener],[canvas,'pointerup',up as EventListener],
    [canvas,'pointercancel',clear],[canvas,'lostpointercapture',clear],[canvas,'blur',clear],
    [canvas,'keydown',keyDown as EventListener],[canvas,'keyup',keyUp as EventListener],
    [blurTarget,'blur',clear],[visibilityTarget,'visibilitychange',clear],
  ];
  for(const [target,name,listener]of listeners)target.addEventListener(name,listener);
  return {held,clear,set:(action:WalkAction,on:boolean)=>{on?held.add(action):held.delete(action);},dispose:()=>{clear();for(const [target,name,listener]of listeners)target.removeEventListener(name,listener);}};
}
