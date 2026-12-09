import {t,language} from '../../../packages/ui/src/language.ts';
import {watch} from 'vue';
/** Native full screen with an expanded-view fallback for unsupported browsers. */
export function roomFullscreen(root:HTMLElement,button:HTMLButtonElement){
 let expanded=false,oldOverflow='',previous:HTMLElement|null=null,disposed=false;
 const sync=()=>{const full=document.fullscreenElement===root||expanded;root.classList.toggle('sr-fullscreen',full);button.textContent=t(full?'Exit full screen':'Full screen');button.setAttribute('aria-expanded',String(full));};
 function collapse(){if(!expanded)return;expanded=false;document.body.style.overflow=oldOverflow;sync();previous?.focus();}
 async function exit(){if(document.fullscreenElement===root)await document.exitFullscreen();collapse();}
 button.onclick=async()=>{if(expanded||document.fullscreenElement===root){await exit();return;}previous=document.activeElement as HTMLElement|null;try{if(!root.requestFullscreen)throw Error('unsupported');await root.requestFullscreen();}catch{if(disposed)return;oldOverflow=document.body.style.overflow;expanded=true;document.body.style.overflow='hidden';sync();button.focus();}};
 const stop=watch(language,sync);
 const key=(e:KeyboardEvent)=>{if(e.key==='Escape'&&expanded){e.preventDefault();collapse();}};document.addEventListener('fullscreenchange',sync);document.addEventListener('keydown',key);sync();
 return {exit,dispose:()=>{disposed=true;stop();document.removeEventListener('fullscreenchange',sync);document.removeEventListener('keydown',key);if(document.fullscreenElement===root)void document.exitFullscreen().catch(()=>{});collapse();button.onclick=null;}};
}
