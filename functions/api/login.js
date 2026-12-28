/* POST /api/login: tells the admin page whether the password is right. */
import { json, requireAdmin } from '../../shared/server.mjs';

export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  return json({ ok: true, canPublish: !!env.GITHUB_TOKEN || env.DRY_RUN === '1' });
}
