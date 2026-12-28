/* Helpers for the Cloudflare Pages Functions in functions/api/. */

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return new Uint8Array(buf);
}

/* Compares two strings without leaking where they differ. */
export async function sameSecret(a, b) {
  const [x, y] = await Promise.all([sha256(String(a)), sha256(String(b))]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

/*
 * Returns null when the request carries the admin password, otherwise the
 * Response to send back. The password is the ADMIN_PASSWORD secret of the
 * Cloudflare project; the admin page sends it as "Authorization: Bearer ...".
 */
export async function requireAdmin(request, env) {
  if (!env.ADMIN_PASSWORD) return json({ error: 'The admin password has not been set up yet (ADMIN_PASSWORD secret).' }, 503);
  if (request.method !== 'GET') {
    /* only accept writes sent by our own pages */
    const origin = request.headers.get('Origin');
    if (origin && origin !== new URL(request.url).origin) return json({ error: 'Wrong origin.' }, 403);
  }
  const header = request.headers.get('Authorization') || '';
  const given = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!given || !(await sameSecret(given, env.ADMIN_PASSWORD))) {
    await new Promise(r => setTimeout(r, 600));     /* slows down password guessing */
    return json({ error: 'Wrong password.' }, 401);
  }
  return null;
}

export function repoOf(env) {
  return { repo: env.GITHUB_REPO || 'pmurtaza/JameelsKitchen', branch: env.GITHUB_BRANCH || 'main' };
}

/* One call to the GitHub API with the GITHUB_TOKEN secret. Throws on an error status. */
export async function github(env, path, init = {}) {
  const res = await fetch('https://api.github.com' + path, {
    ...init,
    headers: {
      'Authorization': 'Bearer ' + env.GITHUB_TOKEN,
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'jameels-kitchen-admin',
      ...(init.body ? { 'Content-Type': 'application/json' } : {})
    }
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 200);
    const err = new Error('GitHub answered ' + res.status + ' for ' + path.split('?')[0] + ': ' + detail);
    err.status = res.status;
    throw err;
  }
  return res.json();
}
