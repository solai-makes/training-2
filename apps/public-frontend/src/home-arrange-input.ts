type PlanePoint={x:number;z:number};
type Options={enabled:()=>boolean;pick:(event:PointerEvent)=>string|null;select:(key:string)=>void;position:()=>PlanePoint|null;plane:(event:PointerEvent)=>PlanePoint|null;begin:()=>boolean;preview:(x:number,z:number)=>void;commit:()=>void;cancel:()=>void;orbit:(enabled:boolean)=>void;nudge:(x:number,z:number)=>void;rotate:(degrees:number)=>void;undo:()=>void;redo:()=>void;exit:()=>void};
/** Capture object drags before OrbitControls; empty-space gestures still orbit normally. */
export function bindHomeArrangeInput(canvas:HTMLCanvasElement,options:Options){
  let active:{id:number;x:number;y:number;offsetX:number;offsetZ:number;moved:boolean}|null=null;
  const stop=(event:Event)=>{event.preventDefault();event.stopImmediatePropagation();};
  function end(commit:boolean){const drag=active;if(!drag)return;active=null;if(commit&&drag.moved)options.commit();else options.cancel();options.orbit(true);canvas.style.cursor='grab';try{if(canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id);}catch{}}
  const down=(event:PointerEvent)=>{if(!options.enabled()||event.button!==0)return;if(active){end(false);return;}const key=options.pick(event);if(!key)return;options.select(key);const origin=options.position(),point=options.plane(event);if(!origin||!point||!options.begin())return;
    stop(event);canvas.focus({preventScroll:true});options.orbit(false);active={id:event.pointerId,x:event.clientX,y:event.clientY,offsetX:origin.x-point.x,offsetZ:origin.z-point.z,moved:false};try{canvas.setPointerCapture(event.pointerId);}catch{}canvas.style.cursor='grabbing';};
  const move=(event:PointerEvent)=>{if(!active||event.pointerId!==active.id)return;stop(event);if(!options.enabled()){end(false);return;}if(!active.moved&&Math.hypot(event.clientX-active.x,event.clientY-active.y)<5)return;const point=options.plane(event);if(!point)return;active.moved=true;options.preview(point.x+active.offsetX,point.z+active.offsetZ);};
  const up=(event:PointerEvent)=>{if(!active||event.pointerId!==active.id)return;stop(event);end(true);};
  const cancel=(event?:PointerEvent)=>{if(event&&active&&event.pointerId!==active.id)return;end(false);};
  const key=(event:KeyboardEvent)=>{if(!options.enabled()||event.altKey)return;
    if(event.key==='Escape'){stop(event);if(active)end(false);else options.exit();return;}
    if(active)return;
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){stop(event);if(event.shiftKey)options.redo();else options.undo();return;}
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='y'){stop(event);options.redo();return;}
    if(event.ctrlKey||event.metaKey)return;
    const step=event.shiftKey ? .5 : .1;
    const arrows:Record<string,[number,number]>={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};
    if(arrows[event.key]){stop(event);options.nudge(...arrows[event.key]);}else if(event.key.toLowerCase()==='r'){stop(event);options.rotate(event.shiftKey?-15:15);}
  };
  canvas.addEventListener('pointerdown',down,true);canvas.addEventListener('pointermove',move,true);canvas.addEventListener('pointerup',up,true);canvas.addEventListener('pointercancel',cancel,true);canvas.addEventListener('lostpointercapture',cancel,true);canvas.addEventListener('keydown',key,true);
  const win=canvas.ownerDocument?.defaultView,blur=()=>end(false);win?.addEventListener('blur',blur);
  return {cancel:()=>end(false),dispose(){end(false);canvas.removeEventListener('pointerdown',down,true);canvas.removeEventListener('pointermove',move,true);canvas.removeEventListener('pointerup',up,true);canvas.removeEventListener('pointercancel',cancel,true);canvas.removeEventListener('lostpointercapture',cancel,true);canvas.removeEventListener('keydown',key,true);win?.removeEventListener('blur',blur);}};
}
