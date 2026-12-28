/*
 * GET /api/menu: the menu as it is in the GitHub repo right now (which can be
 * a minute ahead of the live site), plus a version the save call sends back so
 * two people cannot overwrite each other's changes.
 */
import { json, requireAdmin, github, repoOf } from '../../shared/server.mjs';
import { parseMenuJs } from '../../shared/menu-core.mjs';

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  try {
    if (env.GITHUB_TOKEN && env.DRY_RUN !== '1') {
      const { repo, branch } = repoOf(env);
      const file = await github(env, `/repos/${repo}/contents/menu.js?ref=${encodeURIComponent(branch)}`);
      const bytes = Uint8Array.from(atob(file.content.replace(/\s/g, '')), c => c.charCodeAt(0));
      return json({ menu: parseMenuJs(new TextDecoder().decode(bytes)), version: file.sha });
    }
    /* no GitHub token (or a local dry run): read the copy deployed with the site */
    const res = await env.ASSETS.fetch(new URL('/menu.js', request.url));
    return json({ menu: parseMenuJs(await res.text()), version: 'deployed' });
  } catch (e) {
    return json({ error: 'Could not read the menu. ' + e.message }, 502);
  }
}
