import type { Product } from "../../../packages/ui/src/storefront.ts";
export const ROOM_SLOTS = [
  { key: "lamp", label: "Lamp", words: /lamp|desk light/i },
  { key: "keyboard", label: "Keyboard", words: /keyboard/i },
  { key: "headphones", label: "Headphones", words: /headphone/i },
  { key: "pot", label: "Plant pot", words: /plant pot|ceramic pot|planter/i },
  { key: "rug", label: "Rug", words: /rug|floor mat/i },
  { key: "clock", label: "Clock", words: /clock/i },
  { key: "speaker", label: "Speaker", words: /speaker/i },
  { key: "organizer", label: "Organizer", words: /organizer/i },
] as const;
export type RoomPlan = Record<string, string>;
export function roomChoices(products: Product[], key: string) {
  const slot = ROOM_SLOTS.find((s) => s.key === key);
  return products
    .filter(
      (p) =>
        slot?.words.test(p.name) &&
        p.stock > 0 &&
        !p.variantParentId &&
        !p.variants?.length &&
        Number.isSafeInteger(p.price) &&
        p.price >= 0,
    )
    .sort((a, b) => a.price - b.price || a.id.localeCompare(b.id));
}
export const MAX_ROOM_BUDGET = 3000000;
export const MAX_ROOM_PIECES=1000;
export function recommendRoom(products:Product[],budget:number,options?:{priority?:readonly string[];preferredWords?:RegExp}){
 const slots=[...ROOM_SLOTS].sort((a,b)=>(options?.priority?.indexOf(a.key)??0)-(options?.priority?.indexOf(b.key)??0));
 const plan:RoomPlan={},used=new Set<string>(),counts=new Map<string,number>(),slotCounts=new Map<string,number>();let remaining=Math.min(MAX_ROOM_BUDGET,Math.max(0,Number.isFinite(budget)?Math.floor(budget):0));const perItem=Math.floor(remaining/50),large=remaining>=75000;
 const choices=new Map(ROOM_SLOTS.map(slot=>[slot.key,roomChoices(products,slot.key)]));
 function add(key:string,p:Product){const n=slotCounts.get(key)??0;plan[key+(n?':'+n:'')]=p.id;slotCounts.set(key,n+1);counts.set(p.id,(counts.get(p.id)??0)+1);used.add(p.id);remaining-=p.price;}
 for(let round=0;round<50&&used.size<50;round++){let changed=false;for(const slot of slots){if(used.size>=50)break;const all=choices.get(slot.key)!.filter(p=>!used.has(p.id)&&p.price<=remaining);const preferred=options?.preferredWords?all.filter(p=>options.preferredWords!.test(p.name)):[];const eligible=preferred.length?preferred:all;const next=large?(eligible.filter(p=>p.price<=perItem).at(-1)??eligible[0]):eligible[0];if(next){add(slot.key,next);changed=true;}}if(!changed)break;}
 // Add real available quantities, keeping checkout within 50 distinct product lines.
 const selected=[...counts.keys()].map(id=>{const product=products.find(p=>p.id===id)!;const slot=ROOM_SLOTS.find(slot=>choices.get(slot.key)!.some(p=>p.id===id))!;return {product,key:slot.key};}).sort((a,b)=>b.product.price-a.product.price||a.product.id.localeCompare(b.product.id));
 while(Object.keys(plan).length<MAX_ROOM_PIECES){const next=selected.find(({product:p})=>p.price>0&&p.price<=remaining&&(counts.get(p.id)??0)<Math.min(p.stock,1000));if(!next)break;add(next.key,next.product);}
 return plan;
}
export function roomQuote(products:Product[],plan:RoomPlan){
 const grouped=new Map<string,{key:string;label:string;product:Product|undefined;quantity:number;available:boolean}>();
 for(const [key,id]of Object.entries(plan).slice(0,MAX_ROOM_PIECES)){const base=key.split(':')[0],slot=ROOM_SLOTS.find(s=>s.key===base);if(!slot||!new RegExp('^'+base+'(?::[1-9][0-9]{0,2})?$').test(key))continue;const product=products.find(p=>p.id===id),old=grouped.get(id);if(old){old.quantity++;continue;}grouped.set(id,{key,label:slot.label,product,quantity:1,available:!!product&&roomChoices(products,base).some(p=>p.id===id)});}
 const selected=[...grouped.values()].map(item=>({...item,available:item.available&&item.quantity<=(item.product?.stock??0)}));return {selected,total:selected.reduce((n,i)=>n+(i.product?.price??0)*i.quantity,0),pieces:selected.reduce((n,i)=>n+i.quantity,0),unavailable:selected.filter(i=>!i.available).length};
}
export function parseRoomSave(raw: string) {
  try {
    const value = JSON.parse(raw);
    if (
      !value ||
      typeof value !== "object" ||
      !Number.isSafeInteger(value.budget) ||
      value.budget < 0 ||
      value.budget > MAX_ROOM_BUDGET
    )
      return null;
    const plan: RoomPlan = {};
    for (const slot of ROOM_SLOTS)
      for (let i = 0; i < MAX_ROOM_PIECES; i++) {
        const key = slot.key + (i ? ":" + i : ""),
          id = value.plan?.[key];
        if (typeof id === "string" && id.length <= 100) plan[key] = id;
      }
    return { budget: value.budget as number, plan };
  } catch {
    return null;
  }
}
