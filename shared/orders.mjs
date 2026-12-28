/*
 * Order rules shared by the order function (Cloudflare) and the tests:
 * turns what the customer's browser sends into a checked order, with prices
 * and charges worked out again from the menu (never trusted from the browser).
 */

export const ORDER_CODE = /^JK-[A-HJ-NP-Z2-9]{5}$/;
export const STATUSES = ['new', 'accepted', 'declined', 'done'];
export const KEEP_DAYS = 30;                 /* orders delete themselves after this */
export const OTHER_AREA = 'Another area';

function str(v, max) { return typeof v === 'string' ? v.trim().slice(0, max) : ''; }

/* Digits with country code. A 10-digit number is taken as Indian (+91). */
export function normalisePhone(value) {
  let d = String(value == null ? '' : value).replace(/\D/g, '').replace(/^0+/, '');
  if (d.length === 10) d = '91' + d;
  return d.length >= 11 && d.length <= 15 ? d : '';
}

/* The delivery choices offered for a menu: its free areas, then "Another area". */
export function deliveryAreas(menu) {
  const free = ((menu.charges && menu.charges.freeAreas) || []).map(label => ({ label, free: true }));
  return free.length ? [...free, { label: OTHER_AREA, free: false }] : [];
}

export function buildOrder(menu, input, now = Date.now()) {
  const errors = [];
  const inp = input && typeof input === 'object' ? input : {};
  const code = str(inp.code, 10);
  if (!ORDER_CODE.test(code)) errors.push('Bad order number.');

  const dishes = new Map();
  for (const cat of menu.categories || []) for (const it of cat.items || []) dishes.set(it.name, it);

  const lines = [];
  const seen = new Set();
  const items = Array.isArray(inp.items) ? inp.items : [];
  if (!items.length) errors.push('The order is empty.');
  if (items.length > 60) errors.push('Too many different dishes in one order.');
  for (const row of items.slice(0, 60)) {
    const dish = dishes.get(row && row.name);
    const qty = Number(row && row.qty);
    if (!dish) { errors.push('"' + str(row && row.name, 80) + '" is not on the menu any more.'); continue; }
    if (seen.has(dish.name)) continue;
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) { errors.push('Bad quantity for ' + dish.name + '.'); continue; }
    seen.add(dish.name);
    const label = dish.name + (dish.note ? ' (' + dish.note + ')' : '') + (dish.priceNote ? ' (' + dish.priceNote + ')' : '');
    lines.push({ name: dish.name, label, qty, price: dish.price, amount: qty * dish.price });
  }

  const areas = deliveryAreas(menu);
  let area = null;
  if (areas.length) {
    area = areas[Number.isInteger(inp.area) ? inp.area : -1] || null;
    if (!area) errors.push('Choose a delivery area.');
  }

  const name = str(inp.name, 60);
  const address = str(inp.address, 200);
  const phone = normalisePhone(inp.phone);
  if (!address) errors.push('The delivery address is missing.');
  if (!phone) errors.push('The WhatsApp number is missing or not valid.');

  const charges = menu.charges || {};
  const itemsTotal = lines.reduce((sum, l) => sum + l.amount, 0);
  const packing = lines.length ? (charges.packing || 0) : 0;
  const deliveryKnown = !area || area.free || charges.delivery > 0;
  const delivery = area && !area.free ? (charges.delivery || 0) : 0;

  return {
    ok: !errors.length,
    errors,
    order: {
      code, created: now, status: 'new',
      name, phone, address,
      area: area ? area.label : '', areaFree: !!(area && area.free),
      lines, itemsTotal, packing, delivery, deliveryKnown,
      total: itemsTotal + packing + delivery,
      currency: menu.currency || '₹'
    }
  };
}
