/* Builds the page from the data in menu.js. No content lives here. */
(function () {
  var K = window.KITCHEN;
  if (!K) return;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  document.getElementById('tagline').textContent = K.tagline || '';

  /* ---- contact block: only shows what has been filled in ---- */
  var c = K.contact || {};
  var wa = String(c.whatsapp || '').replace(/\D/g, '');
  var contact = document.getElementById('contact');
  if (c.owner) contact.appendChild(el('p', 'owner', c.owner));
  if (wa) {
    var pretty = wa.length === 12 && wa.indexOf('91') === 0 ? wa.slice(2) : wa;
    var p = el('p', 'phone', 'WhatsApp: ');
    var tel = el('a', null, pretty);
    tel.href = 'https://wa.me/' + wa;
    p.appendChild(tel);
    contact.appendChild(p);
    if (c.orderButton) {
      contact.appendChild(el('p', 'how', 'Tap + on the dishes you want, then send your order on WhatsApp.'));
    }
  }
  if (contact.children.length) contact.hidden = false;

  /* ---- category cards ---- */
  var menu = document.getElementById('menu');
  var jump = document.getElementById('jump');
  var credits = [];
  var groups = [];
  var ordering = !!(wa && c.orderButton);
  var steppers = [];   /* every − qty + control on the page, so they can be refreshed together */
  var byName = {};     /* dish name -> { item, category } */

  /* ---- cart: { dish name: quantity }, kept in this browser between visits ---- */
  var STORE = 'jk-cart';
  var cart = {};
  try { cart = JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { cart = {}; }

  function setQty(name, q) {
    if (q > 0) cart[name] = Math.min(q, 99); else delete cart[name];
    try { localStorage.setItem(STORE, JSON.stringify(cart)); } catch (e) { /* private mode: cart lasts for this visit */ }
    refreshCart();
  }

  function stepper(name) {
    var box = el('span', 'qty');
    var minus = el('button', 'qty-btn', '\u2212');
    var num = el('span', 'qty-num');
    var plus = el('button', 'qty-btn qty-plus', '+');
    minus.type = plus.type = 'button';
    minus.setAttribute('aria-label', 'Remove one ' + name);
    plus.setAttribute('aria-label', 'Add one ' + name);
    num.setAttribute('aria-live', 'polite');
    minus.addEventListener('click', function () { setQty(name, (cart[name] || 0) - 1); });
    plus.addEventListener('click', function () { setQty(name, (cart[name] || 0) + 1); });
    box.appendChild(minus); box.appendChild(num); box.appendChild(plus);
    steppers.push({ name: name, box: box, minus: minus, num: num });
    return box;
  }

  K.categories.forEach(function (cat) {
    var link = el('a', null, cat.title);
    link.href = '#' + cat.id;
    link.style.setProperty('--c', cat.colour);
    jump.appendChild(link);
    var rows = [];

    var card = el('section', 'card');
    card.id = cat.id;
    card.style.setProperty('--c', cat.colour);

    /* media slot: video if given, else photo, else nothing */
    if (cat.video || cat.photo) {
      var fig = el('figure', 'media');
      if (cat.video) {
        var v = document.createElement('video');
        v.src = cat.video;
        v.controls = true;
        v.playsInline = true;
        v.preload = 'metadata';
        if (cat.photo) v.poster = cat.photo;
        if (cat.alt) v.setAttribute('aria-label', cat.alt);
        fig.appendChild(v);
      } else {
        var img = document.createElement('img');
        img.src = cat.photo;
        img.alt = cat.alt || '';
        img.loading = 'lazy';
        img.decoding = 'async';
        fig.appendChild(img);
      }
      card.appendChild(fig);
      if (cat.credit && cat.photo) credits.push({ title: cat.title, credit: cat.credit });
    }

    var head = el('div', 'card-head');
    var h = el('h2', 'brush' + (cat.title.length > 14 ? ' long' : ''));
    h.appendChild(el('span', null, cat.title));
    var count = el('span', 'count');
    head.appendChild(h);
    head.appendChild(count);
    card.appendChild(head);

    var list = el('ul', 'items');
    cat.items.forEach(function (it) {
      var li = el('li', 'item');
      var isVeg = it.veg !== false;
      var mark = el('span', 'mark ' + (isVeg ? 'veg' : 'nonveg'));
      mark.setAttribute('role', 'img');
      mark.setAttribute('aria-label', isVeg ? 'Vegetarian' : 'Non-vegetarian');
      mark.title = isVeg ? 'Vegetarian' : 'Non-vegetarian';
      li.appendChild(mark);
      rows.push({ li: li, veg: isVeg, text: (it.name + ' ' + (it.note || '')).toLowerCase() });
      var name = el('span', 'name', it.name);
      if (it.note) {
        name.appendChild(document.createTextNode(' '));
        name.appendChild(el('small', null, '(' + it.note + ')'));
      }
      if (it.shelfLife) name.appendChild(el('small', 'shelf', 'Shelf life: ' + it.shelfLife));
      var price = el('span', 'price', K.currency + it.price);
      if (it.priceNote) {
        price.appendChild(document.createTextNode(' '));
        price.appendChild(el('small', null, '(' + it.priceNote + ')'));
      }
      li.appendChild(name);
      li.appendChild(el('span', 'dots'));
      li.appendChild(price);
      byName[it.name] = it;
      if (ordering) li.appendChild(stepper(it.name));
      list.appendChild(li);
    });
    card.appendChild(list);
    menu.appendChild(card);
    groups.push({ card: card, link: link, rows: rows, count: count, title: cat.title.toLowerCase() });
  });

  /* ---- search box and veg / non-veg filters ---- */
  var search = document.getElementById('search');
  var filterBtns = document.querySelectorAll('.filter');
  var empty = document.getElementById('empty');
  var mode = 'all';

  function apply() {
    var words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    var any = false;
    groups.forEach(function (g) {
      var shown = 0;
      g.rows.forEach(function (r) {
        var hay = r.text + ' ' + g.title;
        var ok = (mode === 'all' || (mode === 'veg') === r.veg) &&
          words.every(function (w) { return hay.indexOf(w) !== -1; });
        r.li.hidden = !ok;
        if (ok) shown++;
      });
      g.card.hidden = !shown;
      g.link.hidden = !shown;
      g.count.textContent = shown + (shown === 1 ? ' dish' : ' dishes');
      if (shown) any = true;
    });
    empty.hidden = any;
  }

  search.addEventListener('input', apply);
  apply();

  /* ---- highlight the category chip of the card being read ---- */
  function setActive(g) {
    groups.forEach(function (x) { x.link.classList.toggle('active', x === g); });
    var l = g.link, left = l.offsetLeft - (jump.clientWidth - l.offsetWidth) / 2;
    if (jump.scrollWidth > jump.clientWidth) jump.scrollTo({ left: left });
  }
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function () {
      var line = document.querySelector('.bar').offsetHeight + 40, best = null;
      groups.forEach(function (g) {
        if (g.card.hidden) return;
        if (g.card.getBoundingClientRect().top <= line) best = g;
      });
      best = best || groups.filter(function (g) { return !g.card.hidden; })[0];
      if (best && !best.link.classList.contains('active')) setActive(best);
    }, { rootMargin: '-120px 0px -55% 0px', threshold: [0, 1] });
    groups.forEach(function (g) { spy.observe(g.card); });
  }
  filterBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      mode = b.getAttribute('data-filter');
      filterBtns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      apply();
    });
  });

  /* ---- cart bar, order sheet and the WhatsApp message ---- */
  var bar = document.getElementById('cartbar');
  var sheet = document.getElementById('cart');
  var lines = document.getElementById('cartlines');
  var send = document.getElementById('cartsend');
  var charges = K.charges || {};
  var areasBox = document.getElementById('areas');
  var custName = document.getElementById('custname');
  var custAddr = document.getElementById('custaddr');
  var agree = document.getElementById('agree');
  var custPhone = document.getElementById('custphone');

  /* Each order gets a short number (JK-XXXXX) that goes in the WhatsApp message
     and in the copy kept for the kitchen. A new number is made once a sent order is changed. */
  var CODE = 'jk-order-code', SENT = 'jk-order-sent';
  function recall(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function keep(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  function newCode() {
    var letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = new Uint8Array(5), s = 'JK-';
    crypto.getRandomValues(r);
    for (var i = 0; i < 5; i++) s += letters[r[i] % 32];
    keep(CODE, s);
    return s;
  }
  var orderCode = /^JK-[A-HJ-NP-Z2-9]{5}$/.test(recall(CODE)) ? recall(CODE) : newCode();
  function phoneDigits() {
    var d = custPhone.value.replace(/\D/g, '').replace(/^0+/, '');
    return d.length >= 10 && d.length <= 15 ? d : '';
  }

  /* delivery areas: the free ones from menu.js, then "anywhere else" */
  var areaList = (charges.freeAreas || []).map(function (a) { return { label: a, free: true }; });
  if (areaList.length) areaList.push({ label: 'Another area', free: false });
  areaList.forEach(function (a, i) {
    var lab = el('label', 'area');
    var radio = document.createElement('input');
    radio.type = 'radio'; radio.name = 'area'; radio.value = String(i);
    radio.addEventListener('change', function () { refreshCart(); });
    lab.appendChild(radio);
    lab.appendChild(el('span', 'area-name', a.label));
    lab.appendChild(el('span', 'area-fee', a.free ? 'Free' : charges.delivery > 0 ? K.currency + charges.delivery : 'Charged'));
    document.getElementById('arealist').appendChild(lab);
  });
  areasBox.hidden = !areaList.length;
  function areaChoice() {
    var picked = document.querySelector('input[name="area"]:checked');
    return picked ? areaList[+picked.value] : null;
  }

  function refreshCart() {
    var count = 0, total = 0, msg = [];
    Object.keys(cart).forEach(function (n) { if (!byName[n]) delete cart[n]; });   /* dish no longer on the menu */

    steppers.forEach(function (s) {
      var q = cart[s.name] || 0;
      s.num.textContent = q || '';
      s.minus.hidden = s.num.hidden = !q;
      s.box.classList.toggle('on', !!q);
    });

    lines.textContent = '';
    K.categories.forEach(function (cat) {
      cat.items.forEach(function (it) {
        var q = cart[it.name];
        if (!q) return;
        var label = it.name + (it.note ? ' (' + it.note + ')' : '') + (it.priceNote ? ' (' + it.priceNote + ')' : '');
        count += q; total += q * it.price;
        msg.push(q + ' x ' + label + ' - ' + K.currency + (q * it.price));
        var li = el('li', 'cart-line');
        li.appendChild(el('span', 'cart-name', label));
        var st = stepper(it.name);
        steppers.pop();                       /* sheet steppers are rebuilt each time, not tracked */
        st.classList.add('on');
        st.querySelector('.qty-num').textContent = q;
        li.appendChild(st);
        li.appendChild(el('span', 'cart-amt', K.currency + (q * it.price)));
        lines.appendChild(li);
      });
    });

    var sentAs = recall(SENT);
    if (sentAs && sentAs !== JSON.stringify(cart)) { orderCode = newCode(); keep(SENT, ''); }   /* changed after sending: a new order */

    document.getElementById('cartsum').textContent = count + (count === 1 ? ' item' : ' items') + ' \u00b7 ' + K.currency + total;

    /* ---- charges: packing per order, delivery by area ---- */
    var money = function (n) { return K.currency + n; };
    var area = areaChoice();                       /* null until the customer picks one */
    var needArea = !areasBox.hidden && !area;
    var packing = count ? (charges.packing || 0) : 0;
    var deliveryKnown = !area || area.free || charges.delivery > 0;
    var delivery = area && !area.free ? (charges.delivery || 0) : 0;
    var grand = total + packing + delivery;

    var sums = document.getElementById('cartsums');
    sums.textContent = '';
    var row = function (k, v) { sums.appendChild(el('dt', null, k)); sums.appendChild(el('dd', null, v)); };
    var deliveryText = !area ? 'Choose an area' : area.free ? 'Free' : charges.delivery > 0 ? money(delivery) : 'Confirmed on WhatsApp';
    if (packing || !areasBox.hidden) row('Items', money(total));
    if (packing) row('Packing', money(packing));
    if (!areasBox.hidden) row('Delivery', deliveryText);
    document.getElementById('carttotal').textContent = money(grand) + (deliveryKnown ? '' : ' + delivery');

    /* ---- UPI payment ---- */
    var upi = (K.payment && K.payment.upiId) || '';
    document.getElementById('pay').hidden = !upi;
    if (upi) {
      document.getElementById('upiid').textContent = upi;
      var link = 'upi://pay?pa=' + encodeURIComponent(upi) + '&pn=' + encodeURIComponent(K.payment.upiName || K.name) + '&cu=INR&tn=' + encodeURIComponent(K.name + ' order');
      if (deliveryKnown && !needArea) link += '&am=' + grand.toFixed(2);
      document.getElementById('upipay').href = link;
      document.getElementById('upipay').textContent = deliveryKnown && !needArea ? 'Pay ' + money(grand) + ' with a UPI app' : 'Open a UPI app to pay';
    }

    /* ---- the WhatsApp message ---- */
    var name = custName.value.trim(), addr = custAddr.value.trim();
    var text = ['Hello, I would like to order from ' + K.name + ':', 'Order no: ' + orderCode, ''].concat(msg);
    text.push('');
    if (packing || area) text.push('Items: ' + money(total));
    if (packing) text.push('Packing: ' + money(packing));
    if (area) text.push('Delivery (' + area.label + '): ' + (area.free ? 'Free' : charges.delivery > 0 ? money(delivery) : 'to be confirmed'));
    text.push('Total: ' + money(grand) + (deliveryKnown ? '' : ' + delivery charge'));
    if (name || addr) text.push('');
    if (name) text.push('Name: ' + name);
    if (addr) text.push('Address: ' + addr);
    text.push('');
    if (upi) text.push('Payment: in advance by UPI to ' + upi + '. I will send the payment screenshot here.');
    text.push('Please confirm if you can take this order.');
    text.push('I accept the terms and conditions (orders are non-refundable): ' + new URL('terms.html', location.href).href);
    send.href = 'https://wa.me/' + wa + '?text=' + encodeURIComponent(text.join('\n'));

    /* the send button stays off until the order can be delivered */
    var missing = needArea ? 'Choose where we should deliver.' : !phoneDigits() ? 'Enter your WhatsApp number.' : !addr ? 'Enter your delivery address.' : !agree.checked ? 'Tick the box to accept the terms.' : '';
    document.getElementById('cartneed').textContent = missing;
    send.classList.toggle('off', !!missing);
    send.setAttribute('aria-disabled', String(!!missing));
    if (count && !bar.hidden) {            /* small pulse when the order changes */
      bar.classList.remove('bump'); void bar.offsetWidth; bar.classList.add('bump');
    }
    bar.hidden = !count;
    document.body.classList.toggle('has-cart', !!count);
    if (!count && sheet.open) sheet.close();
  }

  if (ordering) {
    document.getElementById('cartopen').addEventListener('click', function () { sheet.showModal(); });
    document.getElementById('cartclose').addEventListener('click', function () { sheet.close(); });
    document.getElementById('cartclear').addEventListener('click', function () { cart = {}; setQty('', 0); });
    [custName, custAddr, custPhone].forEach(function (f) { f.addEventListener('input', refreshCart); });
    agree.addEventListener('change', refreshCart);
    send.addEventListener('click', function (e) {
      if (send.classList.contains('off')) { e.preventDefault(); return; }
      /* keep a copy for the kitchen's order list; WhatsApp still carries the order if this fails */
      var area = areaChoice();
      var copy = {
        code: orderCode,
        items: Object.keys(cart).map(function (n) { return { name: n, qty: cart[n] }; }),
        area: area ? areaList.indexOf(area) : null,
        name: custName.value.trim(), phone: phoneDigits(), address: custAddr.value.trim()
      };
      keep(SENT, JSON.stringify(cart));
      try {
        fetch('api/order', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(copy) }).catch(function () {});
      } catch (err) { /* ignore */ }
    });
    document.getElementById('upicopy').addEventListener('click', function () {
      var b = this, id = document.getElementById('upiid').textContent;
      var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(id).then(done, function () {});
    });
    sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });   /* tap outside */
    refreshCart();
  }

  /* ---- photo credits: the list itself is on credits.html; the menu only links to it ---- */
  if (credits.length) {
    var box = document.getElementById('credits');
    var more = el('a', null, 'Photo credits');
    more.href = 'credits.html';
    box.appendChild(more);
    box.hidden = false;
  }
})();
