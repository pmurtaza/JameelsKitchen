/*
 * Admin panel: edit the menu in the browser, then "Publish changes" sends it
 * to /api/save, which commits menu.js (and new photos) to GitHub. Cloudflare
 * redeploys the site from GitHub about a minute later.
 */
import { validateMenu, slugify } from '../shared/menu-core.mjs';
import { setupOrders } from './orders.js';

const $ = id => document.getElementById(id);
const KEY = 'jk-admin';                 /* password kept for this browser tab only */
const COLOURS = ['#d9541e', '#2e7d4f', '#c0392b', '#b7791f', '#00796b', '#8e44ad', '#a61e4d', '#1f5f8b', '#5b8c1a'];

let password = sessionStorage.getItem(KEY) || '';
let menu = null;
let version = null;
let canPublish = true;
let dirty = false;
const newImages = new Map();            /* photo path -> base64 of a photo not yet published */
const previews = new Map();             /* photo path -> object URL, to show it before it is live */

function el(tag, props, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  for (const kid of kids) if (kid) n.append(kid);
  return n;
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: { Authorization: 'Bearer ' + password, ...(options.body ? { 'Content-Type': 'application/json' } : {}) }
  });
  let data = {};
  try { data = await res.json(); } catch { /* not JSON */ }
  if (!res.ok) {
    const err = new Error(data.error || 'The server answered ' + res.status + '.');
    err.status = res.status; err.errors = data.errors;
    throw err;
  }
  return data;
}

/* ---------- tabs: Orders and Menu ---------- */
const TAB = 'jk-admin-tab';
const orders = setupOrders({ api, box: $('orders'), badge: $('newcount'), kitchen: () => menu });
function showTab(name) {
  sessionStorage.setItem(TAB, name);
  $('orders').hidden = name !== 'orders';
  $('editor').hidden = $('savebar').hidden = name !== 'menu';
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tab === name)));
  if (name === 'orders') orders.show();
}
document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));

/* ---------- login ---------- */
function showLogin(message) {
  orders.stop();
  $('editor').hidden = $('savebar').hidden = $('logout').hidden = $('tabs').hidden = $('orders').hidden = true;
  $('login').hidden = false;
  $('loginmsg').textContent = message || '';
  $('password').focus();
}

async function start() {
  if (!password) return showLogin();
  try {
    const who = await api('/api/login', { method: 'POST', body: '{}' });
    canPublish = who.canPublish;
    const got = await api('/api/menu');
    menu = got.menu; version = got.version;
  } catch (e) {
    if (e.status === 401) { password = ''; sessionStorage.removeItem(KEY); }
    return showLogin(e.message);
  }
  sessionStorage.setItem(KEY, password);
  $('login').hidden = true;
  $('logout').hidden = $('tabs').hidden = false;
  dirty = false;
  render();
  showTab(sessionStorage.getItem(TAB) === 'menu' ? 'menu' : 'orders');
  setStatus(canPublish ? 'No changes yet.' : 'You can look around, but publishing is not set up yet (GITHUB_TOKEN secret).', canPublish ? '' : 'bad');
}

/* the eye: show or hide what was typed */
function showPassword(on) {
  $('password').type = on ? 'text' : 'password';
  $('showpw').setAttribute('aria-pressed', String(on));
  $('showpw').setAttribute('aria-label', on ? 'Hide password' : 'Show password');
}
$('showpw').addEventListener('click', () => { showPassword($('password').type === 'password'); $('password').focus(); });

$('login').addEventListener('submit', e => {
  e.preventDefault();
  password = $('password').value;
  $('password').value = '';
  showPassword(false);
  $('loginmsg').textContent = 'Checking…';
  start();
});
$('logout').addEventListener('click', () => {
  if (dirty && !confirm('You have changes that are not published. Log out anyway?')) return;
  password = ''; sessionStorage.removeItem(KEY); dirty = false;
  showLogin();
});
window.addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });

/* ---------- status / publish ---------- */
function setStatus(text, kind, list) {
  const s = $('status');
  s.className = 'status' + (kind ? ' ' + kind : '');
  s.textContent = text;
  if (list && list.length) s.append(el('ul', null, ...list.map(t => el('li', { text: t }))));
}
function changed() {
  dirty = true;
  setStatus('You have changes that are not published.');
}

$('publish').addEventListener('click', async () => {
  const checked = validateMenu(menu);
  if (!checked.ok) return setStatus('Please fix these first:', 'bad', checked.errors);
  const used = new Set(checked.menu.categories.map(c => c.photo));
  const images = [...newImages].filter(([path]) => used.has(path)).map(([path, data]) => ({ path, data }));
  $('publish').disabled = true;
  setStatus('Publishing…');
  try {
    const done = await api('/api/save', { method: 'POST', body: JSON.stringify({ menu: checked.menu, version, images }) });
    version = done.version || version;
    newImages.clear();
    dirty = false;
    setStatus(done.dryRun ? 'Test mode: the menu was checked but nothing was published.' : 'Published. The site shows the changes in about a minute.', 'good');
  } catch (e) {
    setStatus(e.message, 'bad', e.errors);
  }
  $('publish').disabled = false;
});

/* ---------- kitchen details ---------- */
function bind(id, get, set) {
  const input = $(id);
  if (input.type === 'checkbox') { input.checked = get(); input.onchange = () => { set(input.checked); changed(); }; }
  else { input.value = get(); input.oninput = () => { set(input.value); changed(); }; }
}

/* ---------- photos ---------- */
function photoSrc(path) { return previews.get(path) || '../' + path; }

/* Shrinks a chosen photo to at most 1200 px wide and returns it as a JPEG. */
async function shrink(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.82));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return { base64: btoa(bin), url: URL.createObjectURL(blob) };
}

/* ---------- the editor ---------- */
function move(list, from, to) { list.splice(to, 0, list.splice(from, 1)[0]); changed(); render(); }

function field(label, value, oninput, extra) {
  const input = el('input', { value: value == null ? '' : value, ...(extra || {}) });
  input.addEventListener('input', () => oninput(input.value));
  return el('label', { text: label }, input);
}

function itemRow(cat, it, i) {
  const vegBtn = (isVeg, text, cls) => el('button', {
    type: 'button', class: cls, text, 'aria-pressed': String(it.veg === isVeg),
    onclick: () => { it.veg = isVeg; changed(); render(); }
  });
  return el('li', { class: 'row' },
    el('div', { class: 'row-main' },
      field('Dish', it.name, v => { it.name = v; changed(); }, { maxlength: 80 }),
      field('Price ₹', it.price, v => { it.price = v === '' ? '' : Number(v); changed(); }, { type: 'number', min: 0, step: 1, inputmode: 'numeric' })),
    el('div', { class: 'row-extra' },
      field('Note by the name (optional)', it.note, v => { it.note = v; changed(); }, { maxlength: 40, placeholder: 'e.g. 2 Pav' }),
      field('Note by the price (optional)', it.priceNote, v => { it.priceNote = v; changed(); }, { maxlength: 40, placeholder: 'e.g. 2 pcs' }),
      field('Shelf life (optional)', it.shelfLife, v => { it.shelfLife = v; changed(); }, { maxlength: 40, placeholder: 'e.g. Same day' })),
    el('div', { class: 'row-tools' },
      el('span', { class: 'veg-toggle', role: 'group', 'aria-label': 'Veg or non-veg' }, vegBtn(true, 'Veg', 'v'), vegBtn(false, 'Non-veg', 'n')),
      el('button', { type: 'button', class: 'icon', text: '↑', 'aria-label': 'Move dish up', disabled: i === 0, onclick: () => move(cat.items, i, i - 1) }),
      el('button', { type: 'button', class: 'icon', text: '↓', 'aria-label': 'Move dish down', disabled: i === cat.items.length - 1, onclick: () => move(cat.items, i, i + 1) }),
      el('button', { type: 'button', class: 'icon danger', text: '✕', 'aria-label': 'Delete dish ' + (it.name || ''), onclick: () => {
        if (it.name && !confirm('Delete "' + it.name + '"?')) return;
        cat.items.splice(i, 1); changed(); render();
      } })));
}

function catPanel(cat, i) {
  const cats = menu.categories;
  const panel = el('section', { class: 'panel cat', id: 'cat-' + cat.id });
  panel.style.setProperty('--c', cat.colour);

  const colour = el('input', { type: 'color', value: cat.colour, 'aria-label': 'Colour of ' + cat.title });
  colour.addEventListener('input', () => { cat.colour = colour.value; panel.style.setProperty('--c', cat.colour); changed(); });

  const file = el('input', { type: 'file', accept: 'image/*', class: 'file', id: 'file-' + cat.id });
  file.addEventListener('change', async () => {
    if (!file.files[0]) return;
    try {
      const small = await shrink(file.files[0]);
      const path = 'media/' + cat.id + '-' + Date.now().toString(36) + '.jpg';
      newImages.set(path, small.base64);
      previews.set(path, small.url);
      cat.photo = path;
      cat.credit = null;                       /* your own photo needs no credit */
      changed(); render();
    } catch { setStatus('That file could not be read as a picture.', 'bad'); }
  });

  const thumb = cat.photo
    ? el('img', { class: 'thumb', src: photoSrc(cat.photo), alt: '' })
    : el('div', { class: 'thumb none', text: 'No photo' });

  panel.append(
    el('div', { class: 'cat-head' },
      field('Category name', cat.title, v => { cat.title = v; changed(); }, { maxlength: 40 }),
      colour),
    el('div', { class: 'tools' },
      el('button', { type: 'button', class: 'tool', text: '↑ Move up', disabled: i === 0, onclick: () => move(cats, i, i - 1) }),
      el('button', { type: 'button', class: 'tool', text: '↓ Move down', disabled: i === cats.length - 1, onclick: () => move(cats, i, i + 1) }),
      el('button', { type: 'button', class: 'tool danger', text: 'Delete category', onclick: () => {
        if (!confirm('Delete the category "' + cat.title + '" and its ' + cat.items.length + ' dishes?')) return;
        cats.splice(i, 1); changed(); render();
      } })),
    el('div', { class: 'photo' },
      thumb,
      el('div', { class: 'photo-fields' },
        el('div', { class: 'tools' },
          file,
          el('button', { type: 'button', class: 'tool', text: cat.photo ? 'Replace photo' : 'Add photo', onclick: () => file.click() }),
          cat.photo ? el('button', { type: 'button', class: 'tool', text: 'Remove photo', onclick: () => { cat.photo = ''; cat.credit = null; changed(); render(); } }) : null),
        cat.photo ? field('What the photo shows (for screen readers)', cat.alt, v => { cat.alt = v; changed(); }, { maxlength: 160 }) : null,
        cat.credit ? el('p', { class: 'credit-note', text: 'Credited to: ' + cat.credit.text }) : null)),
    el('ul', { class: 'rows' }, ...cat.items.map((it, n) => itemRow(cat, it, n))),
    el('button', { type: 'button', class: 'add', text: '+ Add a dish', onclick: () => {
      cat.items.push({ name: '', veg: true, price: '' });
      changed(); render();
      const inputs = document.querySelectorAll('#cat-' + cat.id + ' .row:last-child input');
      if (inputs[0]) inputs[0].focus();
    } }));
  return panel;
}

function render() {
  bind('f-tagline', () => menu.tagline || '', v => { menu.tagline = v; });
  bind('f-whatsapp', () => menu.contact.whatsapp || '', v => { menu.contact.whatsapp = v.replace(/\D/g, ''); });
  bind('f-order', () => !!menu.contact.orderButton, v => { menu.contact.orderButton = v; });
  menu.charges = menu.charges || { packing: 0, delivery: 0, freeAreas: [] };
  menu.payment = menu.payment || { upiId: '', upiName: '' };
  bind('f-packing', () => menu.charges.packing || 0, v => { menu.charges.packing = Number(v || 0); });
  bind('f-delivery', () => menu.charges.delivery || 0, v => { menu.charges.delivery = Number(v || 0); });
  bind('f-areas', () => (menu.charges.freeAreas || []).join('\n'), v => { menu.charges.freeAreas = v.split('\n').map(s => s.trim()).filter(Boolean); });
  bind('f-upi', () => menu.payment.upiId || '', v => { menu.payment.upiId = v.trim(); });
  bind('f-upiname', () => menu.payment.upiName || '', v => { menu.payment.upiName = v; });
  $('cats').replaceChildren(...menu.categories.map(catPanel));
}

$('addcat').addEventListener('click', () => {
  const title = (prompt('Name of the new category') || '').trim();
  if (!title) return;
  const taken = new Set(menu.categories.map(c => c.id));
  let id = slugify(title) || 'category', n = 2;
  while (taken.has(id)) id = (slugify(title) || 'category').slice(0, 36) + '-' + n++;
  menu.categories.push({ id, title: title.slice(0, 40), colour: COLOURS[menu.categories.length % COLOURS.length], photo: '', video: '', alt: '', credit: null, items: [] });
  changed(); render();
  document.getElementById('cat-' + id).scrollIntoView({ behavior: 'smooth' });
});

start();
