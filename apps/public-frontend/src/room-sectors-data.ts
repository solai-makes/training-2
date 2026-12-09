export type RoomSector='general'|'gaming'|'study';
export const ROOM_SECTORS={
 gaming:{title:'Gaming setup',tagline:'Play your way.',description:'A bold desk setup for focused play, clear sound and your favourite peripherals.',budget:100000,night:true,priority:['keyboard','headphones','speaker','lamp','organizer','clock','rug','pot'],preferredWords:/gaming|mechanical|wireless|noise.cancel|rgb/i,storageKey:'solaistore.room-builder.gaming.v1'},
 study:{title:'Study corner',tagline:'Make room for a little focus.',description:'A calmer corner for reading, learning and everyday work, with warm light and practical storage.',budget:30000,night:false,priority:['lamp','organizer','keyboard','clock','pot','rug','headphones','speaker'],preferredWords:/warm|oak|quiet|compact|soft|minimal|bamboo/i,storageKey:'solaistore.room-builder.study.v1'}
} as const;
export function sectorDetails(sector:RoomSector){return sector==='general'?null:ROOM_SECTORS[sector];}
