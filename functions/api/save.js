/*
 * POST /api/save: publishes a menu edited in the admin panel.
 * Body: { menu, version, images: [{ path: 'media/x.jpg', data: '<base64>' }] }
 *
 * The menu is checked, then menu.js and any new photos are written to the
 * GitHub repo as ONE commit on the main branch. Photos the menu no longer
 * uses are deleted in the same commit. Cloudflare Pages then redeploys the
 * site from GitHub by itself (about a minute).
 */
import { json, requireAdmin, github, repoOf } from '../../shared/server.mjs';
import { validateMenu, serializeMenu, parseMenuJs, photoPaths, PHOTO_PATH } from '../../shared/menu-core.mjs';

const MAX_IMAGES = 12;
const MAX_IMAGE_BASE64 = 2_000_000;      /* about 1.5 MB per photo */

export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  let body;
  try { body = await request.json(); } catch { return json({ error: 'The request was not valid JSON.' }, 400); }

  const checked = validateMenu(body && body.menu);
  if (!checked.ok) return json({ error: 'The menu has problems.', errors: checked.errors }, 422);
  const menu = checked.menu;

  /* photos sent along: only ones the menu actually uses, with safe names and sizes */
  const used = new Set(photoPaths(menu));
  const images = [];
  for (const img of Array.isArray(body.images) ? body.images : []) {
    if (!img || typeof img.path !== 'string' || typeof img.data !== 'string') continue;
    if (!used.has(img.path)) continue;
    if (!PHOTO_PATH.test(img.path)) return json({ error: 'Bad photo name: ' + img.path }, 422);
    if (img.data.length > MAX_IMAGE_BASE64) return json({ error: 'The photo ' + img.path + ' is too large.' }, 413);
    if (!/^[A-Za-z0-9+/]+=*$/.test(img.data)) return json({ error: 'The photo ' + img.path + ' is damaged.' }, 422);
    images.push({ path: img.path, data: img.data });
  }
  if (images.length > MAX_IMAGES) return json({ error: 'Too many new photos in one save (' + MAX_IMAGES + ' at most).' }, 413);

  const text = serializeMenu(menu);

  if (env.DRY_RUN === '1') {
    /* local testing: show what would be committed, change nothing */
    return json({ ok: true, dryRun: true, version: 'deployed', menuJs: text, images: images.map(i => i.path) });
  }
  if (!env.GITHUB_TOKEN) return json({ error: 'Publishing is not set up yet (GITHUB_TOKEN secret).' }, 503);

  const { repo, branch } = repoOf(env);
  try {
    const ref = await github(env, `/repos/${repo}/git/ref/heads/${encodeURIComponent(branch)}`);
    const head = ref.object.sha;
    const commit = await github(env, `/repos/${repo}/git/commits/${head}`);
    const tree = await github(env, `/repos/${repo}/git/trees/${commit.tree.sha}?recursive=1`);
    const files = new Map(tree.tree.filter(e => e.type === 'blob').map(e => [e.path, e.sha]));

    /* refuse to overwrite a menu somebody else changed since this one was loaded */
    const current = files.get('menu.js');
    if (body.version && body.version !== 'deployed' && current && body.version !== current) {
      return json({ error: 'The menu was changed by someone else since you opened it. Reload the page and make your changes again.' }, 409);
    }

    /* photos that the old menu used, the new one does not, and that exist in media/ */
    let oldMenu = null;
    try {
      const blob = await github(env, `/repos/${repo}/git/blobs/${current}`);
      const bytes = Uint8Array.from(atob(blob.content.replace(/\s/g, '')), c => c.charCodeAt(0));
      oldMenu = parseMenuJs(new TextDecoder().decode(bytes));
    } catch { /* unreadable old menu: just do not delete anything */ }
    const removed = photoPaths(oldMenu).filter(p => !used.has(p) && files.has(p));

    for (const p of used) {
      if (!files.has(p) && !images.some(i => i.path === p)) return json({ error: 'The photo ' + p + ' is missing. Upload it again.' }, 422);
    }

    const entries = [{ path: 'menu.js', mode: '100644', type: 'blob', content: text }];
    for (const img of images) {
      const blob = await github(env, `/repos/${repo}/git/blobs`, { method: 'POST', body: JSON.stringify({ content: img.data, encoding: 'base64' }) });
      entries.push({ path: img.path, mode: '100644', type: 'blob', sha: blob.sha });
    }
    for (const p of removed) entries.push({ path: p, mode: '100644', type: 'blob', sha: null });

    const newTree = await github(env, `/repos/${repo}/git/trees`, { method: 'POST', body: JSON.stringify({ base_tree: commit.tree.sha, tree: entries }) });
    const message = 'Menu update from the admin panel' +
      (images.length ? '\n\nNew photos: ' + images.map(i => i.path).join(', ') : '') +
      (removed.length ? '\n\nRemoved photos: ' + removed.join(', ') : '');
    const made = await github(env, `/repos/${repo}/git/commits`, { method: 'POST', body: JSON.stringify({ message, tree: newTree.sha, parents: [head] }) });
    await github(env, `/repos/${repo}/git/refs/heads/${encodeURIComponent(branch)}`, { method: 'PATCH', body: JSON.stringify({ sha: made.sha }) });

    const saved = newTree.tree ? newTree.tree.find(e => e.path === 'menu.js') : null;
    return json({ ok: true, commit: made.sha, version: saved ? saved.sha : null, removed });
  } catch (e) {
    const status = e.status === 401 || e.status === 403 ? 502 : e.status === 409 || e.status === 422 ? 409 : 502;
    return json({ error: 'Could not publish. ' + e.message }, status);
  }
}
