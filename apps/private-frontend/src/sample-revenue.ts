type DailySale = { day: string; revenue: number; orders: number };
const DAY = 86_400_000;

// Date-based noise keeps a day stable on refresh and when the selected range changes.
function noise(seed: number): number {
  let value = seed | 0;
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  return ((value ^ (value >>> 16)) >>> 0) / 0xffffffff;
}
function demand(day: number, period: number, salt: number): number {
  const position = day / period, block = Math.floor(position);
  const fraction = position - block, blend = fraction * fraction * (3 - 2 * fraction);
  return noise(block + salt) * (1 - blend) + noise(block + salt + 1) * blend;
}
function median(values: number[], fallback: number): number {
  if (!values.length) return fallback;
  const sorted = [...values].sort((a, b) => a - b), middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** Display-only illustration. Actual sales, totals and exports are never modified. */
export function sampleRevenue(daily: DailySale[], now: Date = new Date()): DailySale[] {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now);
  const todayNumber = Math.floor(Date.parse(today + 'T00:00:00Z') / DAY);
  const positive = daily.filter(row => Number.isFinite(row.revenue) && row.revenue > 0);
  const baseline = median(positive.map(row => row.revenue), 240_000);
  const basket = median(positive.filter(row => row.orders > 0).map(row => row.revenue / row.orders), 12_500);
  const orderCount = (revenue: number, day: number) =>
    Math.max(1, Math.round(revenue / basket * (0.97 + noise(day + 91) * 0.06)));
  const rows = daily.map(row => {
    const day = Math.floor(Date.parse(row.day + 'T00:00:00Z') / DAY);
    const block = Math.floor(day / 12), position = day - block * 12;
    // Several-day demand runs, occasional campaign lifts and modest daily variation.
    const campaign = noise(block + 804) > 0.35
      ? Math.exp(-Math.pow((position - (3 + noise(block + 60) * 6)) / 2.1, 2)) * 0.55
      : 0;
    const volume = 0.48 + demand(day, 6, 172) * 0.72 + demand(day, 17, 431) * 0.48 + campaign;
    const weekday = new Date(day * DAY).getUTCDay();
    const weekend = weekday === 5 ? 1.04 : weekday === 6 ? 1.09 : weekday === 0 ? 1.06 : 1;
    const revenue = Math.max(100, Math.round(baseline * volume * weekend * (0.965 + noise(day + 19) * 0.07)));
    return { day: row.day, revenue, orders: orderCount(revenue, day) };
  });
  const todayIndex = rows.findIndex(row => row.day === today);
  if (todayIndex >= 0) {
    const high = Math.max(baseline, ...rows.map(row => row.revenue));
    // Build toward today's peak rather than adding an isolated final-day spike.
    for (const row of rows) {
      const day = Math.floor(Date.parse(row.day + 'T00:00:00Z') / DAY), age = todayNumber - day;
      if (age > 0 && age <= 3) {
        const target = high * (0.72 + (3 - age) * 0.1);
        row.revenue = Math.max(row.revenue, Math.round(target));
        row.orders = orderCount(row.revenue, day);
      }
    }
    const revenue = Math.ceil(high * 1.18 / 100) * 100;
    rows[todayIndex] = { day: today, revenue, orders: orderCount(revenue, todayNumber) };
  }
  return rows;
}
