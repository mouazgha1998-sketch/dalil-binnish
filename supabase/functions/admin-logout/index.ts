import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { createCookieString, getCookieValue, getEnv, getSecureMode, hashToken, jsonResponse, withCors } from '../_shared/session.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    const response = new Response(null, { status: 204, headers: { 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type, authorization, x-client-info, apikey' } });
    return withCors(req, response);
  }

  try {
    const token = getCookieValue(req, 'session_id');
    const supabase = createClient(getEnv('SUPABASE_URL'), getEnv('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    if (token) {
      const tokenHash = await hashToken(token);
      await supabase
        .from('sessions')
        .update({ revoked_at: new Date().toISOString() })
        .eq('token_hash', tokenHash);
    }

    const response = jsonResponse({ ok: true }, 200);
    response.headers.set('Set-Cookie', createCookieString('session_id', '', 0, getSecureMode()));
    return withCors(req, response);
  } catch (error) {
    console.error(error);
    return withCors(req, jsonResponse({ ok: false, error: 'INTERNAL_ERROR', message: 'تعذر إنهاء الجلسة' }, 500));
  }
});
