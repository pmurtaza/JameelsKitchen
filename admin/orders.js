/*
 * The Orders tab of the admin panel: shows the orders customers sent from the
 * site and lets the owner accept or decline each one. Accepting or declining
 * marks the order here and opens WhatsApp with the reply to the customer
 * already written; the owner presses send there.
 */

const LABEL = { new: 'New', accepted: 'Accepted', declined: 'Declined', done: 'Done' };
const REFRESH_MS = 60000;

function h(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

export function setupOrders({ api, box, badge, kitchen }) {
  let orders = [];
  let info = { total: 0, keepDays: 30 };
  let timer = null;
  let message = '';

  const money = (o, n) => o.currency + n;
  const when = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

  /* the reply that opens in WhatsApp */
  function reply(o, kind) {
    const k = kitchen() || {};
    const hello = 'Hello' + (o.name ? ' ' + o.name : '') + ', ';
    const upi = (k.payment && k.payment.upiId) || '';
    let text;
    if (kind === 'accepted') {
      text = hello + 'we can take your order ' + o.code + ' from ' + (k.name || 'our kitchen') + '.\n\n' +
        'Total: ' + money(o, o.total) + (o.deliveryKnown ? '' : ' plus the delivery charge, which I will tell you here') + '.\n' +
        (upi ? 'Please pay in advance by UPI to ' + upi + ' and send the payment screenshot here. ' : 'Please pay in advance and send the payment screenshot here. ') +
        'We start preparing once the payment is received.';
    } else if (kind === 'declined') {
      text = hello + 'sorry, we cannot take your order ' + o.code + ' this time because we are fully booked. ' +
        'If you have already paid, we will return the amount.';
    } else {
      text = hello + 'about your order ' + o.code + ': ';
    }
    return 'https://wa.me/' + o.phone + '?text=' + encodeURIComponent(text);
  }

  async function setStatus(o, status) {
    try {
      const done = await api('/api/orders', { method: 'POST', body: JSON.stringify({ code: o.code, status }) });
      orders = orders.map(x => x.code === o.code ? done.order : x);
      message = '';
    } catch (e) { message = 'Could not update ' + o.code + ': ' + e.message; }
    render();
  }

  async function remove(o) {
    if (!confirm('Delete order ' + o.code + ' for good?')) return;
    try {
      await api('/api/orders', { method: 'POST', body: JSON.stringify({ code: o.code, delete: true }) });
      orders = orders.filter(x => x.code !== o.code);
      message = '';
    } catch (e) { message = 'Could not delete ' + o.code + ': ' + e.message; }
    render();
  }

  function waLink(o, kind, text, cls) {
    const a = h('a', cls, text);
    a.href = reply(o, kind);
    a.target = '_blank';
    a.rel = 'noopener';
    if (kind !== 'message') a.addEventListener('click', () => { setStatus(o, kind); });
    return a;
  }
  function button(text, cls, onclick) {
    const b = h('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', onclick);
    return b;
  }

  function card(o) {
    const c = h('article', 'panel order is-' + o.status);
    const head = h('header', 'order-head');
    head.append(h('strong', 'order-code', o.code), h('span', 'order-time', when(o.created)), h('span', 'pill pill-' + o.status, LABEL[o.status] || o.status));
    c.append(head);

    const who = h('p', 'order-who');
    who.append(h('strong', null, o.name || 'No name given'), document.createTextNode(' · +' + o.phone));
    c.append(who);
    c.append(h('p', 'order-addr', o.address + (o.area ? ' (' + o.area + ')' : '')));

    const list = h('ul', 'order-lines');
    for (const l of o.lines) {
      const li = h('li');
      li.append(h('span', null, l.qty + ' × ' + l.label), h('span', 'amt', money(o, l.amount)));
      list.append(li);
    }
    c.append(list);

    const sums = h('dl', 'order-sums');
    const row = (k, v, cls) => { sums.append(h('dt', cls, k), h('dd', cls, v)); };
    if (o.packing) row('Packing', money(o, o.packing));
    if (o.area) row('Delivery', o.areaFree ? 'Free' : o.deliveryKnown ? money(o, o.delivery) : 'To be confirmed');
    row('Total', money(o, o.total) + (o.deliveryKnown ? '' : ' + delivery'), 'total');
    c.append(sums);

    const acts = h('div', 'order-acts');
    if (o.status === 'new') {
      acts.append(waLink(o, 'accepted', 'Accept and reply', 'primary'), waLink(o, 'declined', 'Decline and reply', 'ghost bad'));
    } else {
      if (o.status === 'accepted') acts.append(button('Mark as done', 'primary', () => setStatus(o, 'done')));
      acts.append(waLink(o, 'message', 'Message customer', 'ghost'));
      acts.append(button('Back to new', 'link', () => setStatus(o, 'new')));
    }
    acts.append(button('Delete', 'link bad', () => remove(o)));
    c.append(acts);
    return c;
  }

  function render() {
    const fresh = orders.filter(o => o.status === 'new').length;
    badge.textContent = fresh ? String(fresh) : '';
    badge.hidden = !fresh;

    const top = h('div', 'orders-top');
    top.append(h('h2', null, 'Orders'), button('Refresh', 'ghost', () => load()));
    const kids = [top];
    if (message) kids.push(h('p', 'msg', message));
    kids.push(h('p', 'hint', 'An order appears here when a customer presses "Send order on WhatsApp" on the site. ' +
      'Check that their WhatsApp message has arrived before you accept. Orders are deleted automatically after ' + info.keepDays + ' days.'));
    if (!orders.length && !message) kids.push(h('p', 'panel empty', 'No orders yet.'));
    kids.push(...orders.map(card));
    if (info.total > orders.length) kids.push(h('p', 'hint', 'Showing the newest ' + orders.length + ' of ' + info.total + ' orders.'));
    box.replaceChildren(...kids);
  }

  async function load() {
    try {
      const got = await api('/api/orders');
      orders = got.orders; info = got; message = '';
    } catch (e) { message = e.message; }
    render();
  }

  return {
    show() {
      load();
      clearInterval(timer);
      timer = setInterval(() => { if (!box.hidden && !document.hidden) load(); }, REFRESH_MS);
    },
    stop() { clearInterval(timer); timer = null; orders = []; box.replaceChildren(); badge.hidden = true; }
  };
}
