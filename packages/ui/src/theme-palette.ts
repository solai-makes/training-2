export type ThemeMode='light'|'dark';
export const themePalettes={
  light:{
    page:'#f3f6fb',surface:'#ffffff',raised:'#eaf0f8',inset:'#f6f8fc',ink:'#172b46',muted:'#4d617c',
    border:'#c6d3e5','control-border':'#7489a5',primary:'#245fc2','primary-hover':'#1d50a7','on-primary':'#ffffff',
    'primary-soft':'#e2edff','primary-ink':'#244e89',focus:'#245fc2',
    'inverse-surface':'#112744','inverse-ink':'#edf4ff','inverse-muted':'#c0d2ec',
    'success-surface':'#e6f4ee','success-ink':'#205c43','warning-surface':'#fff2d9','warning-ink':'#79500f',
    'danger-surface':'#ffedf0','danger-ink':'#a52632','chart-secondary':'#526780',
  },
  dark:{
    page:'#0b1019',surface:'#121c2b',raised:'#1c2b40',inset:'#101826',ink:'#edf3ff',muted:'#b3c5df',
    border:'#354c69','control-border':'#6b819d',primary:'#85b5ff','primary-hover':'#9ac2ff','on-primary':'#102340',
    'primary-soft':'#243f63','primary-ink':'#d5e7ff',focus:'#a9ccff',
    'inverse-surface':'#152c48','inverse-ink':'#f0f6ff','inverse-muted':'#bed3ef',
    'success-surface':'#183b31','success-ink':'#b5ecd3','warning-surface':'#423319','warning-ink':'#ffe1a2',
    'danger-surface':'#432430','danger-ink':'#ffc1cb','chart-secondary':'#a0b5d1',
  },
} as const;
export const themeAliases:Record<string,string>={
  ink:'ink',muted:'muted',line:'border',paper:'surface',surface:'surface',border:'border',green:'primary-ink',orange:'primary',
};
type ThemeRoot={dataset:{theme?:string};style:{colorScheme:string;setProperty:(key:string,value:string)=>void}};
/** Every app uses the same root tokens; component paint cannot leave text in the other theme. */
export function applyTheme(root:ThemeRoot,mode:ThemeMode){
  for(const [name,value]of Object.entries(themePalettes[mode]))root.style.setProperty('--ui-'+name,value);
  for(const [name,target]of Object.entries(themeAliases))root.style.setProperty('--'+name,'var(--ui-'+target+')');
  root.dataset.theme=mode;root.style.colorScheme=mode;
}
