/*
 * Menu rules shared by the admin page (browser), the save function (Cloudflare)
 * and the tests (Node): what a valid menu looks like, and how menu.js is written
 * and read back.
 */

export const PHOTO_PATH = /^media\/[A-Za-z0-9._-]{1,80}\.(jpg|jpeg|png|webp)$/;
const VIDEO_PATH = /^media\/[A-Za-z0-9._-]{1,80}\.(mp4|webm)$/;
const UPI_ID = /^[A-Za-z0-9._-]{2,100}@[A-Za-z0-9]{2,40}$/;
const HTTPS_URL = /^https:\/\/[^\s"'<>]{1,400}$/;

const HEADER = `/*
 * Jameel's Kitchen: all the content of the site lives in this one file.
 * It is written by the admin panel (/admin). You can also edit it by hand,
 * but keep it valid JSON between "window.KITCHEN =" and the final ";".
 *
 * categories[].items[]: name, veg (true/false), price (rupees), optional note
 *   (small text beside the name), priceNote (small text beside the price) and
 *   shelfLife (how long the dish keeps, e.g. "Same day", shown under the name).
 * categories[]: photo / video are paths inside media/ (video may also be an
 *   https link), alt describes the picture, credit is { text, url } for photos
 *   that are not your own (listed on credits.html) or null.
 * contact: whatsapp is digits with country code; orderButton turns ordering on.
 * charges: packing is a flat amount per order; freeAreas get free delivery;
 *   delivery is the charge for any other area (0 = "confirmed on WhatsApp").
 * payment: upiId is shown in the order sheet so customers can pay by UPI.
 */
`;

export function slugify(text) {
  return String(text || '').toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}

function str(v, max) { return typeof v === 'string' ? v.trim().slice(0, max) : ''; }

/* Checks a menu and returns a cleaned copy holding only the known fields. */
export function validateMenu(input) {
  const errors = [];
  const m = input && typeof input === 'object' ? input : {};
  const out = {
    name: str(m.name, 60),
    tagline: str(m.tagline, 80),
    currency: str(m.currency, 3) || '₹',
    contact: {
      owner: str(m.contact && m.contact.owner, 60),
      whatsapp: str(m.contact && m.contact.whatsapp, 20).replace(/\D/g, ''),
      orderButton: !!(m.contact && m.contact.orderButton)
    },
    charges: {
      packing: Number((m.charges && m.charges.packing) || 0),
      delivery: Number((m.charges && m.charges.delivery) || 0),
      freeAreas: (Array.isArray(m.charges && m.charges.freeAreas) ? m.charges.freeAreas : []).map(a => str(a, 60)).filter(Boolean).slice(0, 8)
    },
    payment: {
      upiId: str(m.payment && m.payment.upiId, 120),
      upiName: str(m.payment && m.payment.upiName, 60)
    },
    categories: []
  };
  for (const k of ['packing', 'delivery']) {
    const v = out.charges[k];
    if (!Number.isFinite(v) || v < 0 || v > 10000) errors.push('The ' + k + ' charge must be a number (0 for none).');
  }
  if (out.payment.upiId && !UPI_ID.test(out.payment.upiId)) errors.push('The UPI ID should look like name@bank.');
  if (!out.name) errors.push('The kitchen name is empty.');
  const wa = out.contact.whatsapp;
  if (wa && (wa.length < 10 || wa.length > 15)) errors.push('The WhatsApp number should be 10 to 15 digits, with country code.');
  if (out.contact.orderButton && !wa) errors.push('Ordering is on but there is no WhatsApp number.');

  const cats = Array.isArray(m.categories) ? m.categories : [];
  if (!cats.length) errors.push('The menu needs at least one category.');
  if (cats.length > 40) errors.push('Too many categories (40 at most).');
  const ids = new Set(), names = new Set();

  cats.slice(0, 40).forEach((c, ci) => {
    const title = str(c && c.title, 40);
    const label = title || 'Category ' + (ci + 1);
    const cat = {
      id: str(c && c.id, 40), title,
      colour: str(c && c.colour, 7).toLowerCase(),
      photo: str(c && c.photo, 120), video: str(c && c.video, 400), alt: str(c && c.alt, 160),
      credit: null, items: []
    };
    if (!title) errors.push('Category ' + (ci + 1) + ' has no name.');
    if (!/^[a-z0-9-]{1,40}$/.test(cat.id)) errors.push(label + ': the id may only use small letters, digits and dashes.');
    else if (ids.has(cat.id)) errors.push(label + ': another category already uses the id "' + cat.id + '".');
    ids.add(cat.id);
    if (!/^#[0-9a-f]{6}$/.test(cat.colour)) errors.push(label + ': the colour must look like #d9541e.');
    if (cat.photo && !PHOTO_PATH.test(cat.photo)) errors.push(label + ': the photo must be a jpg, png or webp inside media/.');
    if (cat.video && !VIDEO_PATH.test(cat.video) && !HTTPS_URL.test(cat.video)) errors.push(label + ': the video must be an mp4 or webm inside media/, or an https link.');
    if (c && c.credit && typeof c.credit === 'object' && str(c.credit.text, 200)) {
      cat.credit = { text: str(c.credit.text, 200), url: str(c.credit.url, 400) };
      if (cat.credit.url && !HTTPS_URL.test(cat.credit.url)) errors.push(label + ': the credit link must start with https://.');
    }

    const items = Array.isArray(c && c.items) ? c.items : [];
    if (items.length > 80) errors.push(label + ': too many dishes (80 at most).');
    items.slice(0, 80).forEach((it, ii) => {
      const name = str(it && it.name, 80);
      const price = typeof (it && it.price) === 'number' ? it.price : Number(String(it && it.price).trim() || NaN);
      const item = { name, veg: !(it && it.veg === false), price };
      const note = str(it && it.note, 40), priceNote = str(it && it.priceNote, 40), shelfLife = str(it && it.shelfLife, 40);
      if (note) item.note = note;
      if (priceNote) item.priceNote = priceNote;
      if (shelfLife) item.shelfLife = shelfLife;
      if (!name) errors.push(label + ': dish ' + (ii + 1) + ' has no name.');
      else if (names.has(name.toLowerCase())) errors.push('"' + name + '" is on the menu twice. Dish names must be different.');
      names.add(name.toLowerCase());
      if (!Number.isFinite(price) || price < 0 || price > 100000) errors.push((name || label + ' dish ' + (ii + 1)) + ': the price must be a number.');
      cat.items.push(item);
    });
    out.categories.push(cat);
  });

  return { ok: !errors.length, errors, menu: out };
}

/* The text of menu.js for a (validated) menu. */
export function serializeMenu(menu) {
  return HEADER + 'window.KITCHEN = ' + JSON.stringify(menu, null, 2) + ';\n';
}

/* Reads the menu back out of the text of menu.js. Throws if it is not in the expected form. */
export function parseMenuJs(text) {
  /* the assignment is the line that STARTS with window.KITCHEN (the header comment mentions it too) */
  const found = /^window\.KITCHEN\s*=/m.exec(String(text));
  if (!found) throw new Error('menu.js has no line starting with "window.KITCHEN ="');
  const body = String(text).slice(found.index + found[0].length).trim().replace(/;\s*$/, '');
  return JSON.parse(body);
}

/* Photo paths a menu points at. */
export function photoPaths(menu) {
  return ((menu && menu.categories) || []).map(c => c.photo).filter(p => p && PHOTO_PATH.test(p));
}
