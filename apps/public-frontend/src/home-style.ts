import {HOME_OUTDOOR_ITEMS} from '../../../packages/api-contracts/src/home-outdoor.ts';
import {HOME_ITEMS,HOME_ROOMS,type HomeRoomId} from '../../../packages/api-contracts/src/home-catalog.ts';
export type HomeColors={wall:string;floor:string;accent:string};export type HomeStyles=Partial<Record<HomeRoomId,HomeColors>>;
export function defaultHomeColors(id:HomeRoomId):HomeColors{return {wall:'#e4e5df',floor:HOME_ROOMS.find(r=>r.id===id)!.color,accent:id==='bedroom'||id==='bedroom2'?'#9cafcb':'#71899d'};}
export function parseHomeStyles(raw:string):HomeStyles{try{const value=JSON.parse(raw),result:HomeStyles={};for(const room of HOME_ROOMS){const c=value?.[room.id];if(c&&['wall','floor','accent'].every(key=>typeof c[key]==='string'&&/^#[0-9a-f]{6}$/i.test(c[key])))result[room.id]={wall:c.wall,floor:c.floor,accent:c.accent};}return result;}catch{return {};}}

export function parseHomeProductColors(raw:string):Record<string,string>{try{const data=JSON.parse(raw),result:Record<string,string>={};for(const item of [...HOME_ITEMS,...HOME_OUTDOOR_ITEMS]){const value=data?.[item.key];if(typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value))result[item.key]=value;}return result;}catch{return {};}}
