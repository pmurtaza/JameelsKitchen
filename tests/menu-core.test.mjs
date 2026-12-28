import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateMenu, serializeMenu, parseMenuJs, slugify, photoPaths } from '../shared/menu-core.mjs';

const live = () => parseMenuJs(fs.readFileSync(new URL('../menu.js', import.meta.url), 'utf8'));

test('the menu.js in the repo is valid', () => {
  const r = validateMenu(live());
  assert.deepEqual(r.errors, []);
  assert.ok(r.menu.categories.length >= 1);
});

test('every photo the menu points at exists in media/', () => {
  for (const p of photoPaths(live())) assert.ok(fs.existsSync(new URL('../' + p, import.meta.url)), p + ' is missing');
});

test('menu.js also loads as a plain script, the way the site uses it', () => {
  const window = {};
  new Function('window', fs.readFileSync(new URL('../menu.js', import.meta.url), 'utf8'))(window);
  assert.deepEqual(window.KITCHEN, live());
});

test('writing and reading menu.js gives the same menu back', () => {
  const menu = validateMenu(live()).menu;
  assert.deepEqual(parseMenuJs(serializeMenu(menu)), menu);
});

test('validation cleans values and drops unknown fields', () => {
  const m = live();
  m.hacked = true;
  m.categories[0].items[0].price = '45';
  m.categories[0].items[0].extra = '<script>';
  m.contact.whatsapp = '+91 96194-46733';
  const r = validateMenu(m);
  assert.equal(r.ok, true);
  assert.equal(r.menu.hacked, undefined);
  assert.equal(r.menu.categories[0].items[0].price, 45);
  assert.equal(r.menu.categories[0].items[0].extra, undefined);
  assert.equal(r.menu.contact.whatsapp, '919619446733');
});

test('validation reports the common mistakes', () => {
  const bad = (change, pattern) => {
    const m = live(); change(m);
    const r = validateMenu(m);
    assert.equal(r.ok, false);
    assert.match(r.errors.join('\n'), pattern);
  };
  bad(m => { m.categories[0].items[0].name = ''; }, /has no name/);
  bad(m => { m.categories[0].items[0].price = 'abc'; }, /price must be a number/);
  bad(m => { m.categories[0].items[0].price = -5; }, /price must be a number/);
  bad(m => { m.categories[1].items[0].name = m.categories[0].items[0].name; }, /on the menu twice/);
  bad(m => { m.categories[1].id = m.categories[0].id; }, /already uses the id/);
  bad(m => { m.categories[0].colour = 'red'; }, /colour must look like/);
  bad(m => { m.categories[0].photo = '../secrets.jpg'; }, /photo must be/);
  bad(m => { m.categories[0].photo = 'media/evil.svg'; }, /photo must be/);
  bad(m => { m.categories[0].video = 'javascript:alert(1)'; }, /video must be/);
  bad(m => { m.contact.whatsapp = '123'; }, /WhatsApp number/);
  bad(m => { m.contact.whatsapp = ''; }, /no WhatsApp number/);
  bad(m => { m.categories = []; }, /at least one category/);
  bad(m => { m.name = ''; }, /kitchen name is empty/);
});

test('slugify makes safe category ids', () => {
  assert.equal(slugify('Pav & Burgers'), 'pav-burgers');
  assert.equal(slugify('  Chai/Coffee!! '), 'chai-coffee');
  assert.equal(slugify('मेनू'), '');
});

test('parseMenuJs rejects a file without the menu', () => {
  assert.throws(() => parseMenuJs('/* nothing here */'));
});

test('charges and UPI settings are cleaned and checked', () => {
  const m = live();
  m.charges = { packing: '10', delivery: 30, freeAreas: ['  Near Mumbra Station ', '', 'Near CST'], junk: 1 };
  m.payment = { upiId: 'kitchen.name@okbank', upiName: 'Kitchen', pin: '1234' };
  const r = validateMenu(m);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.menu.charges, { packing: 10, delivery: 30, freeAreas: ['Near Mumbra Station', 'Near CST'] });
  assert.deepEqual(r.menu.payment, { upiId: 'kitchen.name@okbank', upiName: 'Kitchen' });

  const bad = (change, pattern) => { const x = live(); change(x); assert.match(validateMenu(x).errors.join('\n'), pattern); };
  bad(x => { x.charges = { packing: -1 }; }, /packing charge must be a number/);
  bad(x => { x.charges = { delivery: 'lots' }; }, /delivery charge must be a number/);
  bad(x => { x.payment = { upiId: 'not a upi id' }; }, /UPI ID should look like/);
  bad(x => { x.payment = { upiId: 'https://evil.example/pay' }; }, /UPI ID should look like/);
});

test('a menu without charges or payment still works (older menu.js)', () => {
  const m = live(); delete m.charges; delete m.payment;
  const r = validateMenu(m);
  assert.equal(r.ok, true);
  assert.deepEqual(r.menu.charges, { packing: 0, delivery: 0, freeAreas: [] });
  assert.deepEqual(r.menu.payment, { upiId: '', upiName: '' });
});

test('a dish can carry an optional shelf life', () => {
  const m = live();
  m.categories[0].items[0].shelfLife = '  Same day  ';
  const r = validateMenu(m);
  assert.equal(r.ok, true);
  assert.equal(r.menu.categories[0].items[0].shelfLife, 'Same day');
  assert.equal('shelfLife' in r.menu.categories[0].items[1], false);
});
