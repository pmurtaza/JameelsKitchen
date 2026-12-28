/*
 * POST /api/order: called by the public site when a customer presses
 * "Send order on WhatsApp". Keeps a copy of the order for the owner's Orders
 * page. The WhatsApp message is still what places the order; if this call
 * fails, the customer notices nothing and the order still arrives on WhatsApp.
 *
 * No password (customers call it), so it is strict about what it accepts:
 * prices are worked out again from the menu, sizes are capped, and there is a
 * daily limit so nobody can fill the storage.
 */
import { json } from '../../shared/server.mjs';
import { parseMenuJs } from '../../shared/menu-core.mjs';
import { buildOrder, KEEP_DAYS } from '../../shared/orders.mjs';

const MAX_BODY = 6000;            /* characters */
const MAX_PER_DAY = 300;          /* new orders recorded per day */

export async function onRequestPost({ request, env }) {
  if (!env.ORDERS) return json({ error: 'Order storage is not set up.' }, 503);
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return json({ error: 'Wrong origin.' }, 403);

  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ error: 'The order is too large.' }, 413);
  let input;
  try { input = JSON.parse(raw); } catch { return json({ error: 'The request was not valid JSON.' }, 400); }

  let menu;
  try {
    const res = await env.ASSETS.fetch(new URL('/menu.js', request.url));
    menu = parseMenuJs(await res.text());
  } catch { return json({ error: 'The menu could not be read.' }, 502); }
  if (!(menu.contact && menu.contact.orderButton)) return json({ error: 'Ordering is turned off.' }, 403);

  const built = buildOrder(menu, input);
  if (!built.ok) return json({ error: 'The order has problems.', errors: built.errors }, 422);
  const order = built.order;
  const key = 'order:' + order.code;

  /* sending the same order twice just updates it, unless the owner already answered it */
  const existing = await env.ORDERS.get(key, 'json');
  if (existing && existing.status !== 'new') return json({ error: 'This order has already been answered.' }, 409);
  if (existing) order.created = existing.created;

  if (!existing) {
    const day = 'cap:' + new Date().toISOString().slice(0, 10);
    const count = Number(await env.ORDERS.get(day)) || 0;
    if (count >= MAX_PER_DAY) return json({ error: 'Too many orders today.' }, 429);
    await env.ORDERS.put(day, String(count + 1), { expirationTtl: 2 * 86400 });
  }

  await env.ORDERS.put(key, JSON.stringify(order), {
    expirationTtl: KEEP_DAYS * 86400,
    metadata: { t: order.created }
  });
  return json({ ok: true, code: order.code });
}
