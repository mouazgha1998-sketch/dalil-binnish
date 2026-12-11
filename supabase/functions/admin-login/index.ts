import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { createCookieString, getEnv, getSecureMode, hashPasswordSha256, hashToken, jsonResponse, readJsonBody, withCors } from '../_shared/session.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    const response = new Response(null, { status: 204, headers: { 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type, authorization, x-client-info, apikey' } });
    return withCors(req, response);
  }

  try {
    const body = await readJsonBody(req);
    const username = String(body.username || '').trim();
    // Passwords are hashed exactly as entered when admin accounts are created.
    // Do not trim here or valid passwords containing surrounding spaces will fail.
    const password = String(body.password ?? '');

    if (!username || !password) {
      return withCors(req, jsonResponse({ ok: false, error: 'VALIDATION_ERROR', message: 'اسم المستخدم وكلمة المرور مطلوبان' }, 400));
    }

    const supabase = createClient(getEnv('SUPABASE_URL'), getEnv('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    const { data: adminRow, error: adminError } = await supabase
      .from('admins')
      .select('id, username, password, role')
      .eq('username', username)
      .maybeSingle();

    if (adminError || !adminRow) {
      return withCors(req, jsonResponse({ ok: false, error: 'UNAUTHORIZED', message: 'اسم المستخدم أو كلمة المرور خاطئة' }, 401));
    }

    const passwordHash = await hashPasswordSha256(password);
    if (adminRow.password !== passwordHash) {
      return withCors(req, jsonResponse({ ok: false, error: 'UNAUTHORIZED', message: 'اسم المستخدم أو كلمة المرور خاطئة' }, 401));
    }

    const sessionToken = crypto.getRandomValues(new Uint8Array(32));
    const sessionTokenHex = Array.from(sessionToken).map((b) => b.toString(16).padStart(2, '0')).join('');
    const sessionHash = await hashToken(sessionTokenHex);
    const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();

    const { error: sessionError } = await supabase.from('sessions').insert({
      token_hash: sessionHash,
      user_type: 'admin',
      user_id: adminRow.id,
      username: adminRow.username,
      role: adminRow.role || 'manager',
      expires_at: expiresAt,
      last_seen_at: new Date().toISOString(),
      revoked_at: null,
      metadata: { source: 'admin-login' },
    });

    if (sessionError) {
      console.error('session insert failed', sessionError);
      return withCors(req, jsonResponse({ ok: false, error: 'INTERNAL_ERROR', message: 'تعذر إنشاء الجلسة' }, 500));
    }

    const sessionCookie = createCookieString('session_id', sessionTokenHex, 8 * 60 * 60, getSecureMode());
    const response = jsonResponse({
      ok: true,
      user: {
        id: adminRow.id,
        username: adminRow.username,
        role: adminRow.role || 'manager',
      },
      session: {
        expires_at: expiresAt,
        role: adminRow.role || 'manager',
        user_type: 'admin',
      },
    }, 200);

    response.headers.set('Set-Cookie', sessionCookie);
    return withCors(req, response);
  } catch (error) {
    console.error(error);
    const message = error instanceof Error ? error.message : 'Unexpected error';
    return withCors(req, jsonResponse({ ok: false, error: message === 'VALIDATION_ERROR' ? 'VALIDATION_ERROR' : 'INTERNAL_ERROR', message: message === 'VALIDATION_ERROR' ? 'بيانات الطلب غير صالحة' : 'حدث خطأ داخلي' }, 500));
  }
});
