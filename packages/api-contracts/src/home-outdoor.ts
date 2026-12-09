/** Shoppable exterior items are separate from the seven indoor room bundles. */
export type OutdoorZone='front'|'parking'|'backyard'|'side';
export const HOME_OUTDOOR_ITEMS=[
 {key:'porch-light',name:'Outdoor Porch Wall Light',price:7400,stock:36,quantity:2,zone:'front',icon:'☀'},
 {key:'porch-planter',name:'Outdoor Ceramic Planter with Plant',price:6900,stock:40,quantity:2,zone:'front',icon:'🌿'},
 {key:'garden-bench',name:'Slatted Garden Bench',price:24900,stock:18,quantity:1,zone:'front',icon:'▤'},
 {key:'path-light',name:'Solar Garden Path Light',price:3200,stock:64,quantity:4,zone:'front',icon:'✦'},
 {key:'flower-bed',name:'Raised Flower Planter',price:12900,stock:24,quantity:2,zone:'front',icon:'✿'},
 {key:'watering-can',name:'Metal Garden Watering Can',price:4800,stock:32,quantity:1,zone:'front',icon:'◉'},
 {key:'garage-charger',name:'Freestanding EV Charging Stand',price:69800,stock:16,quantity:1,zone:'parking',icon:'ϟ'},
 {key:'garage-cabinet',name:'Weatherproof Garage Storage Cabinet',price:34900,stock:22,quantity:1,zone:'parking',icon:'▥'},
 {key:'car-care-kit',name:'Premium Car Care Bucket Kit',price:6900,stock:48,quantity:1,zone:'parking',icon:'◒'},
 {key:'wheel-stop',name:'Reflective Parking Wheel Stop',price:4800,stock:60,quantity:2,zone:'parking',icon:'▰'},
 {key:'patio-chair',name:'Teak Slatted Patio Armchair',price:18900,stock:30,quantity:2,zone:'backyard',icon:'▤'},
 {key:'patio-table',name:'Round Teak Patio Table',price:24900,stock:20,quantity:1,zone:'backyard',icon:'⊙'},
 {key:'garden-grill',name:'Outdoor Three Burner Barbecue',price:39800,stock:14,quantity:1,zone:'backyard',icon:'♨'},
 {key:'patio-rug',name:'Woven Weatherproof Patio Rug',price:14900,stock:35,quantity:1,zone:'backyard',icon:'▱'},
 {key:'hose-reel',name:'Compact Garden Hose Reel',price:12800,stock:32,quantity:1,zone:'side',icon:'◎'},
 {key:'recycling-bin',name:'Wheeled Outdoor Recycling Bin',price:8900,stock:46,quantity:2,zone:'side',icon:'♧'}
] as const;
export type OutdoorKey=typeof HOME_OUTDOOR_ITEMS[number]['key'];
export function isOutdoorKey(value:string):value is OutdoorKey{return HOME_OUTDOOR_ITEMS.some(i=>i.key===value);}
