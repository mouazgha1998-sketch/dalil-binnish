import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { createCookieString, getCookieValue, getEnv, getSecureMode, jsonResponse, readJsonBody, withCors } from '../_shared/session.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    const response = new Response(null, { status: 204, headers: { 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type, authorization, x-client-info, apikey' } });
    return withCors(req, response);
  }

  try {
    const body = await readJsonBody(req);
    const driverId = String(body.driver_id || '').trim();
    if (!driverId) {
      return withCors(req, jsonResponse({ ok: false, error: 'VALIDATION_ERROR', message: 'driver_id غير صالح' }, 400));
    }

    const likeCookieName = `driver_like_${encodeURIComponent(driverId)}`;
    const userTokenCookieName = 'driver_user_token';
    let userToken = getCookieValue(req, userTokenCookieName);
    if (!userToken) {
      const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
      userToken = Array.from(tokenBytes).map((byte) => byte.toString(16).padStart(2, '0')).join('');
    }
    const cookieValue = getCookieValue(req, likeCookieName);
    const supabase = createClient(getEnv('SUPABASE_URL'), getEnv('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    if (cookieValue) {
      const response = jsonResponse({ ok: true, liked: false, driver_id: driverId, message: 'already_liked' }, 200);
      response.headers.set('Set-Cookie', createCookieString(userTokenCookieName, userToken, 365 * 24 * 60 * 60, getSecureMode()));
      return withCors(req, response);
    }

    const { data: existingRows, error: selectError } = await supabase
      .from('driver_likes')
      .select('id')
      .eq('driver_id', driverId)
      .eq('user_token', userToken)
      .limit(1);
    if (selectError) {
      console.error('driver like select failed', selectError);
      return withCors(req, jsonResponse({ ok: false, error: 'INTERNAL_ERROR', message: 'تعذر قراءة الإعجابات' }, 500));
    }

    if (existingRows && existingRows.length > 0) {
      const response = jsonResponse({ ok: true, liked: false, driver_id: driverId, message: 'already_liked' }, 200);
      response.headers.set('Set-Cookie', createCookieString(likeCookieName, '1', 365 * 24 * 60 * 60, getSecureMode()));
      response.headers.append('Set-Cookie', createCookieString(userTokenCookieName, userToken, 365 * 24 * 60 * 60, getSecureMode()));
      return withCors(req, response);
    }

    const { data, error } = await supabase
      .from('driver_likes')
      .insert({ driver_id: driverId, user_token: userToken, created_at: new Date().toISOString() })
      .select('id, driver_id, user_token, created_at')
      .single();
    if (error) {
      console.error('driver like failed', error);
      return withCors(req, jsonResponse({ ok: false, error: 'INTERNAL_ERROR', message: 'تعذر تحديث الإعجاب' }, 500));
    }

    const response = jsonResponse({ ok: true, liked: true, driver_id: driverId, like: data }, 200);
    response.headers.set('Set-Cookie', createCookieString(likeCookieName, '1', 365 * 24 * 60 * 60, getSecureMode()));
  response.headers.append('Set-Cookie', createCookieString(userTokenCookieName, userToken, 365 * 24 * 60 * 60, getSecureMode()));
    return withCors(req, response);
  } catch (error) {
    console.error(error);
    return withCors(req, jsonResponse({ ok: false, error: 'INTERNAL_ERROR', message: 'حدث خطأ داخلي' }, 500));
  }
});
