import {ref} from 'vue';
import {h} from './language.ts';
import {applyTheme} from './theme-palette.ts';

const browser=typeof document!=='undefined'&&typeof window!=='undefined';
let stored:string|null=null;
try{if(browser)stored=localStorage.getItem('solaistore.theme');}catch{}
const dark=ref(stored?stored==='dark':true);
function update(){if(browser)applyTheme(document.documentElement,dark.value?'dark':'light');}
update();
if(browser)window.addEventListener('storage',event=>{
  if(event.key==='solaistore.theme'){dark.value=event.newValue==='dark';update();}
});
export function themeToggle(){return h('button',{
  type:'button',class:'theme-toggle','aria-label':dark.value?'Switch to light mode':'Switch to dark mode','aria-pressed':dark.value,
  onClick:()=>{dark.value=!dark.value;update();try{if(browser)localStorage.setItem('solaistore.theme',dark.value?'dark':'light');}catch{}},
},dark.value?'☀ Light':'☾ Dark');}
