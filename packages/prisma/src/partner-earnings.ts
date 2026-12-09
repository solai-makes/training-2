import {db} from './index.ts';
import {deliveryEarnings, earningsWindow} from '../../api-contracts/src/delivery-earnings.ts';

/** Only the authenticated courier's delivered assignments qualify. Reassignment cannot double-pay. */
export async function partnerEarnings(personId: string, now = Date.now()) {
  const from = new Date(earningsWindow(now).previousWeekStart);
  const rows = await db.$queryRaw<Array<{orderId: string; releasedAt: Date; history: unknown}>>`
    SELECT DISTINCT ON (a.order_id) a.order_id AS "orderId", a.released_at AS "releasedAt",
      d.payload->'tracking'->'history' AS history
    FROM store_delivery_assignments a
    JOIN orders o ON o.id=a.order_id
    JOIN store_order_details d ON d.order_id=a.order_id
    WHERE a.person_id=${personId}::uuid AND a.released_at>=${from} AND o.status='confirmed'
      AND d.payload->'tracking'->>'stage'='delivered'
      AND d.payload->'deliveryPerson'->>'id'=${personId}
    ORDER BY a.order_id,a.released_at DESC`;
  return deliveryEarnings(rows.map(row => {
    const delivered = Array.isArray(row.history) ? row.history.filter(event =>
      event?.stage === 'delivered' && typeof event.at === 'string' && Number.isFinite(Date.parse(event.at))
    ).sort((a,b) => Date.parse(a.at)-Date.parse(b.at))[0] : undefined;
    return {orderId: row.orderId, completedAt: delivered?.at ?? row.releasedAt.toISOString()};
  }), now);
}
