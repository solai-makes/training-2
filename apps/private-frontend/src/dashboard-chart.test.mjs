import assert from 'node:assert/strict';
import {test} from 'node:test';
import {revenueGeometry,revenueScaleMaximum} from './chart-layout.ts';
import {salesDashboard} from './sales-dashboard.ts';
const report={stockIncoming:0,stockOutgoing:0,days:15,from:'2026-11-10',to:'2026-11-24',generatedAt:'2026-11-24T12:00:00Z',revenue:1000,previousRevenue:0,changePercent:null,orders:2,unitsSold:2,demoRevenue:750,dueRevenue:0,productCount:2,currentStock:80,retailValue:10000,daily:[],best:[],slow:[{id:'slow-item',name:'Slow item',stock:80,units:0}],low:[{id:'empty-item',name:'Empty item',stock:0}],notes:''};
function nodes(root){if(Array.isArray(root))return root.flatMap(nodes);if(!root||typeof root!=='object')return [];return [root,...nodes(root.children)];}
test('currency labels have their own gutter at mobile and desktop sizes',()=>{for(const width of [280,360,680,1100]){const values=[0,47093558,0,70640337],maximum=revenueScaleMaximum(values),labels=Array.from({length:4},(_,i)=>'¥'+Math.round(maximum*(1-i/3)).toLocaleString('en-US')),g=revenueGeometry(values,labels,width);assert.ok(g.left>labels[0].length*7);assert.ok(g.maximum>=Math.max(...values));for(const point of g.points){assert.ok(point.x>=g.left&&point.x<=g.right);assert.ok(point.y>=g.top&&point.y<=g.bottom);}assert.ok(g.right>g.left);}});
test('empty and single-day graphs have stable, finite geometry',()=>{const empty=revenueGeometry([],['¥3','¥2','¥1','¥0'],320);assert.equal(empty.maximum,3);assert.equal(empty.points.length,0);const single=revenueGeometry([0],['¥3','¥2','¥1','¥0'],320);assert.equal(single.points[0].x,(single.left+single.right)/2);assert.equal(single.points[0].y,single.bottom);});
test('Review and Restock dispatch the selected product IDs and respect editing permission',()=>{const calls=[],actions={canEdit:true,onReview:id=>calls.push(['review',id]),onRestock:id=>calls.push(['restock',id])};const buttons=nodes(salesDashboard(report,15,()=>{},()=>{},undefined,actions)).filter(node=>node.type==='button'&&node.props?.class?.includes('ranking-action'));assert.equal(buttons.length,2);for(const button of buttons){assert.equal(button.props.disabled,false);button.props.onClick();}assert.deepEqual(calls,[['review','slow-item'],['restock','empty-item']]);const readonly=nodes(salesDashboard(report,15,()=>{},()=>{},undefined,{...actions,canEdit:false})).filter(node=>node.type==='button'&&node.props?.class?.includes('ranking-action'));for(const button of readonly){assert.equal(button.props.disabled,true);button.props.onClick();}assert.equal(calls.length,2);});
test('donut segments and legend dots use the same blue palette',()=>{const tree=nodes(salesDashboard(report,15,()=>{},()=>{}));const donut=tree.find(node=>node.props?.class==='sales-donut'),dots=tree.filter(node=>String(node.props?.class??'').startsWith('legend-dot'));assert.equal(dots.length,2);for(const dot of dots)assert.ok(donut.props.style.background.includes(dot.props.style.background));});

const {sampleRevenue}=await import('./sample-revenue.ts');
test('sample preview varies without mutating real sales or reporting dates',()=>{const actual=Array.from({length:30},(_,i)=>({day:'2026-11-'+String(i+1).padStart(2,'0'),revenue:0,orders:0}));const before=structuredClone(actual),sample=sampleRevenue(actual);assert.deepEqual(actual,before);assert.deepEqual(sample.map(r=>r.day),actual.map(r=>r.day));assert.equal(sample.length,30);assert.ok(sample.every(r=>r.revenue>0&&r.orders>0));assert.ok(sample.some((r,i)=>i>0&&r.revenue>sample[i-1].revenue));assert.ok(sample.some((r,i)=>i>0&&r.revenue<sample[i-1].revenue));assert.deepEqual(sampleRevenue([]),[]);});

const {stockCharts}=await import('./stock-chart.ts');
test('stock movement labels remain separate from bar sizing, and zero days stay empty',()=>{
 const daily=[{day:'2026-11-26',incoming:20,outgoing:91,closing:200},{day:'2026-11-27',incoming:0,outgoing:0,closing:200}];
 const stock={days:7,current:200,incoming:20,outgoing:91,daily,byProduct:[]};
 const tree=nodes(stockCharts(stock,[],'',7,()=>{},()=>{}));
 const bars=tree.filter(n=>['movement-in','movement-out'].includes(n.props?.class));
 assert.equal(bars.length,4);
 assert.equal(bars[0].props.style.height,20/91*100+'%');
 assert.equal(bars[1].props.style.height,'100%');
 assert.deepEqual(tree.filter(n=>n.props?.class==='movement-value').map(n=>n.children),['20','91']);
 assert.equal(bars[2].props.style.height,'0%');
 assert.equal(bars[3].props.style.height,'0%');
 const plot=tree.find(n=>n.props?.class==='movement-bars');
 assert.equal(plot.props.role,'img');
 assert.ok(plot.props['aria-label'].includes('2026-11-26: 20 added, 91 removed'));
 assert.equal(nodes(stockCharts(stock,[],'',30,()=>{},()=>{})).filter(n=>n.props?.class==='movement-value').length,0);
});
test('stock movement chart reserves wider columns for long values and handles no data',()=>{
 const daily=Array.from({length:7},(_,i)=>({day:'2026-11-'+(20+i),incoming:123456,outgoing:123455,closing:20}));
 const tree=nodes(stockCharts({days:7,current:20,incoming:0,outgoing:0,daily,byProduct:[]},[],'',7,()=>{},()=>{}));
 const plot=tree.find(n=>n.props?.class==='movement-bars');
 assert.ok(parseInt(plot.props.style['--movement-min-width'])>=7*(6*14+24));
 const empty=nodes(stockCharts(null,[],'',7,()=>{},()=>{})).find(n=>n.props?.class==='movement-bars');
 assert.equal(empty.props.style['--movement-columns'],1);
 assert.equal(nodes(empty).filter(n=>n.props?.class==='movement-day').length,0);
});

test('sample sales have multi-day runs, stable values and a unique Tokyo-today peak',()=>{
 const now=new Date('2026-12-01T16:00:00Z'); // Already 2 December in Japan.
 const actual=Array.from({length:30},(_,i)=>({day:new Date(Date.UTC(2026,10,3+i)).toISOString().slice(0,10),revenue:0,orders:0}));
 const before=structuredClone(actual),sample=sampleRevenue(actual,now);
 assert.deepEqual(actual,before);
 assert.deepEqual(sampleRevenue(actual,now),sample);
 const today=sample.find(row=>row.day==='2026-12-02');
 assert.ok(today);
 assert.ok(sample.filter(row=>row!==today).every(row=>row.revenue<today.revenue));
 const signs=sample.slice(1).map((row,i)=>Math.sign(row.revenue-sample[i].revenue));
 assert.ok(signs.some((sign,i)=>i>0&&sign!==0&&sign===signs[i-1]),'contains sustained growth or quieter runs rather than daily zigzags');
 assert.ok(signs.includes(1)&&signs.includes(-1));
 assert.ok(sample.every(row=>Number.isInteger(row.revenue)&&Number.isInteger(row.orders)&&row.orders>0));
 // Date-keyed demand is preserved across overlapping historical ranges.
 const historical=actual.slice(0,20);
 assert.deepEqual(sampleRevenue(historical,now).slice(10),sampleRevenue(historical.slice(10),now));
 assert.deepEqual(sampleRevenue([],now),[]);
 const one=sampleRevenue([{day:'2026-12-02',revenue:0,orders:0}],now);
 assert.equal(one.length,1);assert.ok(one[0].revenue>0);
});
test('sample peak follows Japan midnight without changing report dates',()=>{
 const rows=[{day:'2026-12-01',revenue:0,orders:0},{day:'2026-12-02',revenue:0,orders:0}];
 const before=sampleRevenue(rows,new Date('2026-12-01T14:59:00Z'));
 const after=sampleRevenue(rows,new Date('2026-12-01T15:01:00Z'));
 assert.ok(before[0].revenue>before[1].revenue);
 assert.ok(after[1].revenue>after[0].revenue);
 assert.deepEqual(after.map(row=>row.day),rows.map(row=>row.day));
});
