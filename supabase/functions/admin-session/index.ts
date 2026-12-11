import { getSessionFromRequest, jsonResponse, withCors } from '../_shared/session.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    const response = new Response(null, { status: 204, headers: { 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'content-type, authorization' } });
    return withCors(req, response);
  }

  try {
    const session = await getSessionFromRequest(req);
    if (!session) {
      return withCors(req, jsonResponse({ ok: false, error: 'UNAUTHORIZED', message: 'الجلسة غير موجودة أو منتهية' }, 401));
    }

    return withCors(req, jsonResponse({
      ok: true,
      session: {
        id: session.id,
        user_type: session.user_type,
        username: session.username,
        role: session.role,
        expires_at: session.expires_at,
      },
    }, 200));
  } catch (error) {
    console.error(error);
    return withCors(req, jsonResponse({ ok: false, error: 'INTERNAL_ERROR', message: 'حدث خطأ داخلي' }, 500));
  }
});
