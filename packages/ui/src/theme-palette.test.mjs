import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {applyTheme,themePalettes,themeAliases} from './theme-palette.ts';
function luminance(hex){return hex.slice(1).match(/../g).map(c=>parseInt(c,16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0);}
function ratio(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
test('shared light/dark palettes keep text readable on every semantic surface',()=>{
  const pairs=[['ink','page'],['ink','surface'],['ink','raised'],['ink','inset'],['muted','surface'],['muted','raised'],['muted','inset'],['on-primary','primary'],['on-primary','primary-hover'],['primary-ink','primary-soft'],['inverse-ink','inverse-surface'],['inverse-muted','inverse-surface'],['success-ink','success-surface'],['warning-ink','warning-surface'],['danger-ink','danger-surface']];
  for(const [mode,palette]of Object.entries(themePalettes))for(const [foreground,background]of pairs)assert.ok(ratio(palette[foreground],palette[background])>=4.5,mode+' '+foreground+' on '+background);
  for(const palette of Object.values(themePalettes))for(const surface of ['surface','inset'])assert.ok(ratio(palette['control-border'],palette[surface])>=3,'input boundaries remain distinguishable');
});
test('switching themes updates both surfaces and ink, including legacy aliases, on the same root',()=>{
  const properties=new Map(),root={dataset:{},style:{colorScheme:'',setProperty:(key,value)=>properties.set(key,value)}};
  for(const mode of ['dark','light','dark']){
    applyTheme(root,mode);assert.equal(root.dataset.theme,mode);assert.equal(root.style.colorScheme,mode);
    for(const [key,value]of Object.entries(themePalettes[mode]))assert.equal(properties.get('--ui-'+key),value);
    for(const [key,value]of Object.entries(themeAliases))assert.equal(properties.get('--'+key),'var(--ui-'+value+')');
    // Order metadata and ordinary cards share paired text/surfaces instead of the old white-on-pale combination.
    assert.ok(ratio(properties.get('--ui-ink'),properties.get('--ui-raised'))>=4.5);
  }
});
test('shared component stylesheet has no unresolved palette tokens and is loaded by all three sites',async()=>{
  const css=await readFile(new URL('./theme-system.css',import.meta.url),'utf8');
  const references=[...css.matchAll(/var\(--ui-([a-z-]+)/g)].map(m=>m[1]);
  const allowed=new Set([...Object.keys(themePalettes.light),'context-ink','context-muted']);
  for(const name of references)assert.ok(allowed.has(name),'missing palette token '+name);
  for(const app of ['public','private','partner']){
    const entry=await readFile(new URL('../../../apps/'+app+'-frontend/src/index.ts',import.meta.url),'utf8');assert.ok(entry.includes('theme-system.css'),app+' uses shared component paint');
  }
});
