/* Tests of the three /api functions, with GitHub replaced by a stand-in. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { onRequestPost as login } from '../functions/api/login.js';
import { onRequestGet as readMenu } from '../functions/api/menu.js';
import { onRequestPost as save } from '../functions/api/save.js';
import { parseMenuJs, serializeMenu } from '../shared/menu-core.mjs';

const MENU_JS = fs.readFileSync(new URL('../menu.js', import.meta.url), 'utf8');
const menu = () => parseMenuJs(MENU_JS);
const PASS = 'test-only-password';
const b64 = s => Buffer.from(s).toString('base64');

function req(path, { method = 'GET', password = PASS, body, origin } = {}) {
  const headers = {};
  if (password) headers.Authorization = 'Bearer ' + password;
  if (origin) headers.Origin = origin;
  return new Request('https://site.test' + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
}

/* Replaces fetch with a tiny fake GitHub holding menu.js and one old photo. */
function fakeGitHub(t, { menuSha = 'sha-menu' } = {}) {
  const calls = [];
  const files = [{ path: 'menu.js', type: 'blob', sha: menuSha }, ...menu().categories.map(c => ({ path: c.photo, type: 'blob', sha: 'sha-' + c.id }))];
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url).replace('https://api.github.com/repos/pmurtaza/JameelsKitchen', '');
    const method = init.method || 'GET';
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ method, u, body, auth: init.headers.Authorization });
    const ok = data => new Response(JSON.stringify(data), { status: 200 });
    if (u.startsWith('/contents/menu.js')) return ok({ sha: menuSha, content: b64(MENU_JS) });
    if (method === 'GET' && u === '/git/ref/heads/main') return ok({ object: { sha: 'head1' } });
    if (method === 'GET' && u === '/git/commits/head1') return ok({ tree: { sha: 'tree1' } });
    if (method === 'GET' && u.startsWith('/git/trees/tree1')) return ok({ tree: files });
    if (method === 'GET' && u === '/git/blobs/' + menuSha) return ok({ content: b64(MENU_JS) });
    if (method === 'POST' && u === '/git/blobs') return ok({ sha: 'newblob' });
    if (method === 'POST' && u === '/git/trees') return ok({ sha: 'tree2', tree: [{ path: 'menu.js', sha: 'sha-menu-2' }] });
    if (method === 'POST' && u === '/git/commits') return ok({ sha: 'commit2' });
    if (method === 'PATCH' && u === '/git/refs/heads/main') return ok({});
    return new Response('unexpected ' + method + ' ' + u, { status: 500 });
  };
  t.after(() => { globalThis.fetch = real; });
  return calls;
}

const env = { ADMIN_PASSWORD: PASS, GITHUB_TOKEN: 'fake-token' };

test('login: wrong or missing password is refused, right one accepted', async () => {
  assert.equal((await login({ request: req('/api/login', { method: 'POST', password: 'nope' }), env })).status, 401);
  assert.equal((await login({ request: req('/api/login', { method: 'POST', password: '' }), env })).status, 401);
  const ok = await login({ request: req('/api/login', { method: 'POST' }), env });
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).canPublish, true);
});

test('login: nothing works until the password secret exists', async () => {
  assert.equal((await login({ request: req('/api/login', { method: 'POST' }), env: {} })).status, 503);
});

test('writes from another website are refused', async () => {
  const r = await save({ request: req('/api/save', { method: 'POST', origin: 'https://evil.example', body: { menu: menu() } }), env });
  assert.equal(r.status, 403);
});

test('menu: needs the password, then returns the menu from GitHub', async t => {
  fakeGitHub(t);
  assert.equal((await readMenu({ request: req('/api/menu', { password: 'nope' }), env })).status, 401);
  const r = await readMenu({ request: req('/api/menu'), env });
  const data = await r.json();
  assert.equal(data.version, 'sha-menu');
  assert.equal(data.menu.categories.length, menu().categories.length);
});

test('save: an invalid menu is rejected and nothing is sent to GitHub', async t => {
  const calls = fakeGitHub(t);
  const m = menu(); m.categories[0].items[0].price = 'free';
  const r = await save({ request: req('/api/save', { method: 'POST', body: { menu: m } }), env });
  assert.equal(r.status, 422);
  assert.equal(calls.length, 0);
});

test('save: without the password nothing is sent to GitHub', async t => {
  const calls = fakeGitHub(t);
  const r = await save({ request: req('/api/save', { method: 'POST', password: 'nope', body: { menu: menu() } }), env });
  assert.equal(r.status, 401);
  assert.equal(calls.length, 0);
});

test('save: a price change becomes one commit of menu.js', async t => {
  const calls = fakeGitHub(t);
  const m = menu(); m.categories[0].items[0].price = 35;
  const r = await save({ request: req('/api/save', { method: 'POST', body: { menu: m, version: 'sha-menu' } }), env });
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true, commit: 'commit2', version: 'sha-menu-2', removed: [] });
  const tree = calls.find(c => c.method === 'POST' && c.u === '/git/trees').body;
  assert.equal(tree.base_tree, 'tree1');
  assert.equal(tree.tree.length, 1);
  assert.equal(tree.tree[0].path, 'menu.js');
  assert.equal(parseMenuJs(tree.tree[0].content).categories[0].items[0].price, 35);
  assert.deepEqual(calls.find(c => c.u === '/git/commits' && c.method === 'POST').body.parents, ['head1']);
  assert.equal(calls.at(-1).body.sha, 'commit2');
  assert.ok(calls.every(c => c.auth === 'Bearer fake-token'));
});

test('save: a replaced photo is uploaded and the old file deleted in the same commit', async t => {
  const calls = fakeGitHub(t);
  const m = menu(); const old = m.categories[0].photo;
  m.categories[0].photo = 'media/parathas-new1.jpg';
  const r = await save({ request: req('/api/save', { method: 'POST', body: { menu: m, version: 'sha-menu', images: [{ path: 'media/parathas-new1.jpg', data: b64('jpeg-bytes') }, { path: 'media/unused.jpg', data: b64('x') }] } }), env });
  assert.equal(r.status, 200);
  assert.deepEqual((await r.json()).removed, [old]);
  assert.equal(calls.filter(c => c.method === 'POST' && c.u === '/git/blobs').length, 1);
  const tree = calls.find(c => c.method === 'POST' && c.u === '/git/trees').body.tree;
  assert.deepEqual(tree.find(e => e.path === 'media/parathas-new1.jpg').sha, 'newblob');
  assert.equal(tree.find(e => e.path === old).sha, null);
  assert.equal(tree.some(e => e.path === 'media/unused.jpg'), false);
});

test('save: a photo that was never uploaded is refused', async t => {
  fakeGitHub(t);
  const m = menu(); m.categories[0].photo = 'media/ghost.jpg';
  const r = await save({ request: req('/api/save', { method: 'POST', body: { menu: m, version: 'sha-menu' } }), env });
  assert.equal(r.status, 422);
});

test('save: refuses to overwrite a menu changed by someone else', async t => {
  const calls = fakeGitHub(t, { menuSha: 'sha-newer' });
  const r = await save({ request: req('/api/save', { method: 'POST', body: { menu: menu(), version: 'sha-menu' } }), env });
  assert.equal(r.status, 409);
  assert.equal(calls.some(c => c.method !== 'GET'), false);
});

test('save: dry run checks the menu but never calls GitHub', async t => {
  const calls = fakeGitHub(t);
  const r = await save({ request: req('/api/save', { method: 'POST', body: { menu: menu() } }), env: { ADMIN_PASSWORD: PASS, DRY_RUN: '1' } });
  const data = await r.json();
  assert.equal(data.dryRun, true);
  assert.equal(data.menuJs, serializeMenu(menu()));
  assert.equal(calls.length, 0);
});

test('save: without a GitHub token publishing reports it is not set up', async () => {
  const r = await save({ request: req('/api/save', { method: 'POST', body: { menu: menu() } }), env: { ADMIN_PASSWORD: PASS } });
  assert.equal(r.status, 503);
});
