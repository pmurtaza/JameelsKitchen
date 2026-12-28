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
      var btn = el('a', 'order-btn', 'Order on WhatsApp');
      btn.href = 'https://wa.me/' + wa + '?text=' + encodeURIComponent('Hello, I would like to order from ' + K.name + '.');
      btn.target = '_blank';
      btn.rel = 'noopener';
      contact.appendChild(btn);
      var sticky = btn.cloneNode(true);
      sticky.className = 'order-btn order-sticky';
      document.body.appendChild(sticky);
      document.body.classList.add('has-sticky');
    }
  }
  if (contact.children.length) contact.hidden = false;

  /* ---- category cards ---- */
  var menu = document.getElementById('menu');
  var jump = document.getElementById('jump');
  var credits = [];

  K.categories.forEach(function (cat) {
    var link = el('a', null, cat.title);
    link.href = '#' + cat.id;
    jump.appendChild(link);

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

    var h = el('h2', 'brush');
    h.appendChild(el('span', null, cat.title));
    card.appendChild(h);

    var list = el('ul', 'items');
    cat.items.forEach(function (it) {
      var li = el('li', 'item');
      var name = el('span', 'name', it.name);
      if (it.note) {
        name.appendChild(document.createTextNode(' '));
        name.appendChild(el('small', null, '(' + it.note + ')'));
      }
      var price = el('span', 'price', K.currency + it.price);
      if (it.priceNote) {
        price.appendChild(document.createTextNode(' '));
        price.appendChild(el('small', null, '(' + it.priceNote + ')'));
      }
      li.appendChild(name);
      li.appendChild(el('span', 'dots'));
      li.appendChild(price);
      list.appendChild(li);
    });
    card.appendChild(list);
    menu.appendChild(card);
  });

  /* ---- photo credits ---- */
  if (credits.length) {
    var box = document.getElementById('credits');
    box.appendChild(el('p', 'credits-title', 'Photos are for illustration and are not of our own dishes. Credits:'));
    var ul = el('ul');
    credits.forEach(function (c) {
      var li = el('li', null, c.title + ': ');
      if (c.credit.url) {
        var a = el('a', null, c.credit.text);
        a.href = c.credit.url;
        a.rel = 'noopener';
        li.appendChild(a);
      } else {
        li.appendChild(document.createTextNode(c.credit.text));
      }
      ul.appendChild(li);
    });
    box.appendChild(ul);
    box.hidden = false;
  }
})();
