import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { getEnv, getSessionFromRequest, jsonResponse, readJsonBody, requireManager, withCors } from '../_shared/session.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    const response = new Response(null, { status: 204, headers: { 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type, authorization, x-client-info, apikey' } });
    return withCors(req, response);
  }

  try {
    const session = await getSessionFromRequest(req);
    if (!session) return withCors(req, jsonResponse({ ok: false, error: 'UNAUTHORIZED', message: 'الجلسة غير موجودة أو منتهية' }, 401));
    requireManager(session);

    const body = await readJsonBody(req);
    const title = String(body.title || '').trim();
    const bodyText = String(body.body || '').trim();
    const section = String(body.section || '').trim();

    if (!title || !bodyText) return withCors(req, jsonResponse({ ok: false, error: 'VALIDATION_ERROR', message: 'العنوان والنص مطلوبان' }, 400));

    const supabase = createClient(getEnv('SUPABASE_URL'), getEnv('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    const { data, error } = await supabase.from('notifications').insert({
      title,
      body: bodyText,
      section: section || 'general',
      created_at: new Date().toISOString(),
    }).select('id, title, body, section, created_at').single();

    if (error) {
      console.error('notification insert failed', error);
      return withCors(req, jsonResponse({ ok: false, error: 'INTERNAL_ERROR', message: 'تعذر إرسال الإشعار' }, 500));
    }

    return withCors(req, jsonResponse({ ok: true, notification: data }, 201));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected error';
    const status = message === 'UNAUTHORIZED' || message === 'FORBIDDEN' ? 401 : 500;
    return withCors(req, jsonResponse({ ok: false, error: message === 'UNAUTHORIZED' ? 'UNAUTHORIZED' : message === 'FORBIDDEN' ? 'FORBIDDEN' : 'INTERNAL_ERROR', message: 'تعذر إرسال الإشعار' }, status));
  }
});
