/*
 * The owner's side of orders, behind the admin password.
 * GET  /api/orders                              recent orders, newest first
 * POST /api/orders { code, status }             mark an order accepted / declined / done / new
 * POST /api/orders { code, delete: true }       delete an order now
 */
import { json, requireAdmin } from '../../shared/server.mjs';
import { ORDER_CODE, STATUSES, KEEP_DAYS } from '../../shared/orders.mjs';

const SHOW = 80;      /* newest orders shown */

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.ORDERS) return json({ error: 'Order storage is not set up.' }, 503);

  const keys = [];
  let cursor;
  do {
    const page = await env.ORDERS.list({ prefix: 'order:', cursor });
    keys.push(...page.keys);
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor && keys.length < 5000);

  keys.sort((a, b) => ((b.metadata && b.metadata.t) || 0) - ((a.metadata && a.metadata.t) || 0));
  const orders = (await Promise.all(keys.slice(0, SHOW).map(k => env.ORDERS.get(k.name, 'json')))).filter(Boolean);
  return json({ orders, total: keys.length, keepDays: KEEP_DAYS });
}

export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.ORDERS) return json({ error: 'Order storage is not set up.' }, 503);

  let body;
  try { body = await request.json(); } catch { return json({ error: 'The request was not valid JSON.' }, 400); }
  if (!body || !ORDER_CODE.test(String(body.code))) return json({ error: 'Bad order number.' }, 400);
  const key = 'order:' + body.code;

  if (body.delete === true) {
    await env.ORDERS.delete(key);
    return json({ ok: true, deleted: body.code });
  }
  if (!STATUSES.includes(body.status)) return json({ error: 'Unknown status.' }, 400);

  const order = await env.ORDERS.get(key, 'json');
  if (!order) return json({ error: 'That order no longer exists.' }, 404);
  order.status = body.status;
  order.answered = Date.now();
  /* keep it for the rest of its 30 days, counted from when it was placed */
  const left = Math.max(3600, Math.round(KEEP_DAYS * 86400 - (Date.now() - order.created) / 1000));
  await env.ORDERS.put(key, JSON.stringify(order), { expirationTtl: left, metadata: { t: order.created } });
  return json({ ok: true, order });
}
