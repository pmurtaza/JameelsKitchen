/* Tests of saved orders: the order rules and the two /api functions, with storage replaced by a stand-in. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { onRequestPost as placeOrder } from '../functions/api/order.js';
import { onRequestGet as listOrders, onRequestPost as changeOrder } from '../functions/api/orders.js';
import { parseMenuJs, serializeMenu } from '../shared/menu-core.mjs';
import { buildOrder, normalisePhone, ORDER_CODE } from '../shared/orders.mjs';

const PASS = 'test-only-password';
const base = parseMenuJs(fs.readFileSync(new URL('../menu.js', import.meta.url), 'utf8'));
const menu = (packing = 10, delivery = 30) => ({ ...structuredClone(base), charges: { packing, delivery, freeAreas: ['Near the station', 'Near the fort'] } });
const dish = (m, i = 0) => m.categories[0].items[i];

/* a stand-in for Cloudflare KV */
function fakeKV() {
  const data = new Map();
  return {
    data,
    async get(key, type) { const v = data.get(key); return v == null ? null : type === 'json' ? JSON.parse(v.value) : v.value; },
    async put(key, value, opts = {}) { data.set(key, { value, opts }); },
    async delete(key) { data.delete(key); },
    async list({ prefix = '' } = {}) {
      return { list_complete: true, keys: [...data].filter(([k]) => k.startsWith(prefix)).map(([name, v]) => ({ name, metadata: v.opts.metadata })) };
    }
  };
}
function world(m = menu()) {
  return { ORDERS: fakeKV(), ADMIN_PASSWORD: PASS, ASSETS: { fetch: async () => new Response(serializeMenu(m)) } };
}
function req(path, { method = 'GET', password, body, origin } = {}) {
  const headers = {};
  if (password) headers.Authorization = 'Bearer ' + password;
  if (origin) headers.Origin = origin;
  return new Request('https://site.test' + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
}
const input = (m, extra = {}) => ({
  code: 'JK-AB2CD', items: [{ name: dish(m).name, qty: 2 }], area: 0,
  name: 'Test Customer', phone: '98765 43210', address: '12 Test Lane', ...extra
});
const send = (env, body) => placeOrder({ request: req('/api/order', { method: 'POST', body }), env });

test('phone numbers are tidied to digits with a country code', () => {
  assert.equal(normalisePhone('98765 43210'), '919876543210');
  assert.equal(normalisePhone('+91-98765-43210'), '919876543210');
  assert.equal(normalisePhone('098765 43210'), '919876543210');
  assert.equal(normalisePhone('12345'), '');
  assert.equal(normalisePhone(''), '');
  assert.match('JK-AB2CD', ORDER_CODE);
  assert.doesNotMatch('JK-AB1CD', ORDER_CODE);
});

test('an order is priced from the menu, not from what the browser says', () => {
  const m = menu();
  const r = buildOrder(m, input(m, { items: [{ name: dish(m).name, qty: 2, price: 1, amount: 1 }], total: 1 }), 1000);
  assert.deepEqual(r.errors, []);
  assert.equal(r.order.itemsTotal, 2 * dish(m).price);
  assert.equal(r.order.packing, 10);
  assert.equal(r.order.delivery, 0);
  assert.equal(r.order.areaFree, true);
  assert.equal(r.order.total, 2 * dish(m).price + 10);
  assert.equal(r.order.phone, '919876543210');
  assert.equal(r.order.status, 'new');
  assert.equal(r.order.created, 1000);
});

test('another area adds the delivery charge, or leaves it to be confirmed', () => {
  const m = menu();
  const paid = buildOrder(m, input(m, { area: 2 })).order;
  assert.equal(paid.area, 'Another area');
  assert.equal(paid.delivery, 30);
  assert.equal(paid.deliveryKnown, true);
  const open = menu(0, 0);
  const later = buildOrder(open, input(open, { area: 2 })).order;
  assert.equal(later.delivery, 0);
  assert.equal(later.deliveryKnown, false);
});

test('bad orders are refused with reasons', () => {
  const m = menu();
  const errors = change => buildOrder(m, input(m, change)).errors.join('\n');
  assert.match(errors({ items: [] }), /empty/);
  assert.match(errors({ items: [{ name: 'Gold Biryani', qty: 1 }] }), /not on the menu/);
  assert.match(errors({ items: [{ name: dish(m).name, qty: 0 }] }), /quantity/);
  assert.match(errors({ items: [{ name: dish(m).name, qty: 1.5 }] }), /quantity/);
  assert.match(errors({ area: null }), /delivery area/);
  assert.match(errors({ area: 9 }), /delivery area/);
  assert.match(errors({ address: '  ' }), /address/);
  assert.match(errors({ phone: '123' }), /WhatsApp number/);
  assert.match(errors({ code: 'JK-<b>' }), /order number/);
});

test('order: a customer order is stored for 30 days', async () => {
  const env = world();
  const r = await send(env, input(menu()));
  assert.equal(r.status, 200);
  const saved = env.ORDERS.data.get('order:JK-AB2CD');
  assert.equal(saved.opts.expirationTtl, 30 * 86400);
  const order = JSON.parse(saved.value);
  assert.equal(order.name, 'Test Customer');
  assert.equal(order.lines[0].qty, 2);
});

test('order: refuses bad orders, other sites and oversized requests', async () => {
  const env = world();
  const m = menu();
  assert.equal((await send(env, input(m, { phone: '' }))).status, 422);
  assert.equal((await send(env, input(m, { address: 'x'.repeat(7000) }))).status, 413);
  const foreign = await placeOrder({ request: req('/api/order', { method: 'POST', body: input(m), origin: 'https://evil.example' }), env });
  assert.equal(foreign.status, 403);
  assert.equal(env.ORDERS.data.size, 0);
  assert.equal((await send({ ...env, ORDERS: undefined }, input(m))).status, 503);
});

test('order: refused when ordering is switched off', async () => {
  const m = menu(); m.contact.orderButton = false;
  assert.equal((await send(world(m), input(m))).status, 403);
});

test('order: sending again updates it, but not after the owner has answered', async () => {
  const env = world();
  const m = menu();
  await send(env, input(m));
  await send(env, input(m, { items: [{ name: dish(m).name, qty: 5 }] }));
  assert.equal(JSON.parse(env.ORDERS.data.get('order:JK-AB2CD').value).lines[0].qty, 5);
  assert.equal(env.ORDERS.data.get('cap:' + new Date().toISOString().slice(0, 10)).value, '1');

  const answer = await changeOrder({ request: req('/api/orders', { method: 'POST', password: PASS, body: { code: 'JK-AB2CD', status: 'accepted' } }), env });
  assert.equal((await answer.json()).order.status, 'accepted');
  assert.equal((await send(env, input(m))).status, 409);
});

test('order: stops recording after the daily limit', async () => {
  const env = world();
  await env.ORDERS.put('cap:' + new Date().toISOString().slice(0, 10), '300');
  assert.equal((await send(env, input(menu()))).status, 429);
});

test('orders: the list needs the admin password and comes newest first', async () => {
  const env = world();
  const m = menu();
  await send(env, input(m, { code: 'JK-AAAAA' }));
  await new Promise(r => setTimeout(r, 5));
  await send(env, input(m, { code: 'JK-BBBBB' }));

  assert.equal((await listOrders({ request: req('/api/orders'), env })).status, 401);
  const r = await listOrders({ request: req('/api/orders', { password: PASS }), env });
  const data = await r.json();
  assert.deepEqual(data.orders.map(o => o.code), ['JK-BBBBB', 'JK-AAAAA']);
  assert.equal(data.total, 2);
});

test('orders: status changes and deleting need the password and a real order', async () => {
  const env = world();
  await send(env, input(menu()));
  const post = (body, password = PASS) => changeOrder({ request: req('/api/orders', { method: 'POST', password, body }), env });
  assert.equal((await post({ code: 'JK-AB2CD', status: 'done' }, 'wrong')).status, 401);
  assert.equal((await post({ code: 'JK-AB2CD', status: 'eaten' })).status, 400);
  assert.equal((await post({ code: 'nope', status: 'done' })).status, 400);
  assert.equal((await post({ code: 'JK-ZZZZZ', status: 'done' })).status, 404);
  assert.equal((await post({ code: 'JK-AB2CD', status: 'declined' })).status, 200);
  assert.equal((await post({ code: 'JK-AB2CD', delete: true })).status, 200);
  assert.equal(env.ORDERS.data.has('order:JK-AB2CD'), false);
});
