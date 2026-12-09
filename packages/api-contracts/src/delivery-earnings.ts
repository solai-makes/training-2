export const DELIVERY_ESTIMATE_JPY = 500;
export const EARNINGS_TIME_ZONE = 'Asia/Tokyo';
const DAY = 86_400_000;
const JST = 9 * 3_600_000;
export type CompletedDelivery = {orderId: string; completedAt: string};
export type EarningsDay = {date: string; deliveries: number; amount: number};
export type PartnerEarnings = {
  currency: 'JPY'; estimated: true; ratePerDelivery: number; timeZone: string;
  generatedAt: string; weekStart: string; weekEnd: string;
  today: {deliveries: number; amount: number};
  week: {deliveries: number; amount: number};
  previousWeek: {deliveries: number; amount: number};
  days: EarningsDay[]; recent: Array<CompletedDelivery & {amount: number}>;
};
export function earningsWindow(now = Date.now()) {
  if (!Number.isFinite(now)) throw new Error('Invalid earnings date');
  const local = new Date(now + JST);
  const today = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - JST;
  const weekStart = today - ((local.getUTCDay() + 6) % 7) * DAY;
  return {today, weekStart, previousWeekStart: weekStart - 7 * DAY, weekEnd: weekStart + 7 * DAY};
}
const dateKey = (at: number) => new Date(at + JST).toISOString().slice(0, 10);
/** Completion timestamps, rather than order creation or assignment dates, determine earnings. */
export function deliveryEarnings(records: CompletedDelivery[], now = Date.now()): PartnerEarnings {
  const window = earningsWindow(now), unique = new Map<string, CompletedDelivery>();
  for (const record of records) {
    const at = Date.parse(record.completedAt);
    if (!record.orderId || !Number.isFinite(at) || at > now || at < window.previousWeekStart) continue;
    const prior = unique.get(record.orderId);
    if (!prior || at < Date.parse(prior.completedAt)) unique.set(record.orderId, record);
  }
  const days = Array.from({length: 7}, (_, i) => ({date: dateKey(window.weekStart + i * DAY), deliveries: 0, amount: 0}));
  let today = 0, week = 0, previousWeek = 0;
  for (const record of unique.values()) {
    const at = Date.parse(record.completedAt);
    if (at >= window.today) today++;
    if (at >= window.weekStart) {
      week++;
      const day = days[Math.floor((at - window.weekStart) / DAY)];
      day.deliveries++;
      day.amount += DELIVERY_ESTIMATE_JPY;
    } else previousWeek++;
  }
  const total = (deliveries: number) => ({deliveries, amount: deliveries * DELIVERY_ESTIMATE_JPY});
  return {
    currency: 'JPY', estimated: true, ratePerDelivery: DELIVERY_ESTIMATE_JPY, timeZone: EARNINGS_TIME_ZONE,
    generatedAt: new Date(now).toISOString(), weekStart: dateKey(window.weekStart), weekEnd: dateKey(window.weekEnd - DAY),
    today: total(today), week: total(week), previousWeek: total(previousWeek), days,
    recent: [...unique.values()].sort((a,b) => Date.parse(b.completedAt) - Date.parse(a.completedAt)).slice(0,20).map(record => ({...record,amount: DELIVERY_ESTIMATE_JPY})),
  };
}
