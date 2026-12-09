import {defineComponent, h, ref, watch, type PropType} from 'vue';
import {locale} from '../../../packages/ui/src/language.ts';
import type {PartnerEarnings} from '../../../packages/api-contracts/src/delivery-earnings.ts';
import {earningsLabel as t} from './earnings-labels.ts';
export const EarningsDashboard = defineComponent({
  props: {
    driverId: {type:String,required:true}, data: Object as PropType<PartnerEarnings>,
    rating: Number as PropType<number|null>, completedOrders:{type:Number,default:0},
    failed:Boolean, fetching:Boolean,
  },
  emits:['retry'],
  setup(props,{emit}) {
    const goal=ref(20), draft=ref('20'), feedback=ref(''), invalid=ref(false);
    watch(()=>props.driverId, id=>{
      let saved=20;
      try {const value=Number(localStorage.getItem('solaistore.partner.goal.'+id));if(Number.isInteger(value)&&value>=1&&value<=500)saved=value;}catch{}
      goal.value=saved;draft.value=String(saved);feedback.value='';invalid.value=false;
    },{immediate:true});
    function saveGoal(e:Event){
      e.preventDefault();const value=Number(draft.value);
      if(!Number.isInteger(value)||value<1||value>500){invalid.value=true;feedback.value='goalHint';return;}
      goal.value=value;invalid.value=false;
      try {localStorage.setItem('solaistore.partner.goal.'+props.driverId,String(value));feedback.value='saved';}
      catch {feedback.value='unsaved';}
    }
    const money=(n:number)=>new Intl.NumberFormat(locale(),{style:'currency',currency:'JPY',maximumFractionDigits:0}).format(n);
    const count=(n:number)=>new Intl.NumberFormat(locale()).format(n);
    const date=(day:string)=>new Date(day+'T12:00:00+09:00').toLocaleDateString(locale(),{month:'short',day:'numeric',timeZone:'Asia/Tokyo'});
    const stamp=(at:string)=>new Date(at).toLocaleString(locale(),{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Tokyo'});
    function metric(label:string,value:string,note?:string){return h('div',{class:'earnings-metric'},[h('span',label),h('strong',value),note?h('small',note):null]);}
    return ()=>{
      const d=props.data;
      return h('section',{class:'earnings-page','aria-label':t('nav')},[
        h('div',{class:'section-heading'},[h('div',[h('span',{class:'eyebrow'},t('estimate')),h('h1',t('title')),h('p',{class:'muted'},t('intro'))])]),
        props.failed?h('div',{class:'alert error',role:'alert'},[h('span',t('failed')),h('button',{type:'button',class:'quiet',onClick:()=>emit('retry'),disabled:props.fetching},t('retry'))]):null,
        !d?h('div',{class:'card empty','aria-busy':props.fetching},t(props.failed?'failed':'loading')):[
          h('p',{class:'earnings-basis'},t('basis')),
          h('div',{class:'earnings-metrics'},[
            metric(t('today'),money(d.today.amount),count(d.today.deliveries)+' '+t('deliveries')),
            metric(t('week'),money(d.week.amount),t('previous')+' · '+money(d.previousWeek.amount)),
            metric(t('completed'),count(d.week.deliveries),t('allTime')+' · '+count(props.completedOrders)),
            metric(t('rating'),props.rating==null?t('unrated'):'★ '+props.rating+'/5',t('ratingNote')),
          ]),
          h('div',{class:'earnings-grid'},[
            h('section',{class:'card earnings-chart'},[
              h('div',{class:'earnings-chart-heading'},[h('div',[h('h2',t('daily')),h('small',t('zone'))]),h('span',date(d.weekStart)+' – '+date(d.weekEnd))]),
              h('ol',{class:'earnings-bars','aria-label':t('daily')},d.days.map(day=>{
                const future=day.date>d.generatedAt.slice(0,10) && new Date(day.date+'T00:00:00+09:00').getTime()>Date.parse(d.generatedAt);
                const max=Math.max(...d.days.map(item=>item.amount),d.ratePerDelivery);
                return h('li',{class:{'earnings-future':future},title:date(day.date)+' · '+money(day.amount)+' · '+day.deliveries+' '+t('deliveries')},[
                  h('span',{class:'earnings-bar-value'},future?'—':money(day.amount)),
                  h('div',{class:'earnings-bar-track','aria-hidden':'true'},[h('span',{style:{height:(day.amount/max*100)+'%'}})]),
                  h('span',{class:'earnings-bar-day'},new Date(day.date+'T12:00:00+09:00').toLocaleDateString(locale(),{weekday:'short',timeZone:'Asia/Tokyo'})),
                  h('small',future?t('future'):count(day.deliveries)+' '+t('deliveries')),
                ]);
              })),
            ]),
            h('section',{class:'card earnings-goal'},[
              h('h2',t('goal')),h('p',{class:'muted'},t('goalNote')),
              h('div',{class:'earnings-goal-count'},[h('strong',count(d.week.deliveries)),h('span',' / '+count(goal.value))]),
              h('progress',{value:Math.min(d.week.deliveries,goal.value),max:goal.value,'aria-label':t('goal')}),
              h('p',d.week.deliveries>=goal.value?t('reached'):t('remaining')+' · '+count(goal.value-d.week.deliveries)),
              h('form',{onSubmit:saveGoal},[
                h('label',{for:'earnings-goal-input'},t('goalLabel')),
                h('div',{class:'earnings-goal-input'},[
                  h('input',{id:'earnings-goal-input',type:'number',min:1,max:500,step:1,required:true,value:draft.value,'aria-invalid':invalid.value,'aria-describedby':feedback.value?'earnings-goal-feedback':undefined,onInput:(e:Event)=>{draft.value=(e.target as HTMLInputElement).value;invalid.value=false;feedback.value='';}}),
                  h('button',{type:'submit'},t('save')),
                ]),
                feedback.value?h('small',{id:'earnings-goal-feedback',role:'status'},t(feedback.value as 'saved'|'unsaved'|'goalHint')):null,
              ]),
            ]),
          ]),
          h('section',{class:'card earnings-ledger'},[
            h('h2',t('recent')),h('p',{class:'muted'},t('ledgerNote')),
            d.recent.length?h('ul',d.recent.map(item=>h('li',[
              h('div',[h('b','#'+item.orderId.slice(0,8).toUpperCase()),h('time',{datetime:item.completedAt},stamp(item.completedAt))]),
              h('strong',money(item.amount)),
            ]))):h('p',{class:'earnings-empty'},t('empty')),
            h('p',{class:'muted earnings-footnote'},t('recorded')),
          ]),
          h('p',{class:'earnings-updated'},[t('updated')+' · '+stamp(d.generatedAt)+' JST · '+t('auto'),props.fetching?h('span',t('refreshing')):null]),
        ],
      ]);
    };
  },
});
