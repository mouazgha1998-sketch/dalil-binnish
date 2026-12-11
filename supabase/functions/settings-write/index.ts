import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { getEnv, getSessionFromRequest, jsonResponse, readJsonBody, requireManager, withCors } from '../_shared/session.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    const response = new Response(null, { status: 204, headers: { 'Access-Control-Allow-Methods': 'POST, PATCH, OPTIONS', 'Access-Control-Allow-Headers': 'content-type, authorization, x-client-info, apikey' } });
    return withCors(req, response);
  }

  try {
    const session = await getSessionFromRequest(req);
    if (!session) return withCors(req, jsonResponse({ ok: false, error: 'UNAUTHORIZED', message: 'الجلسة غير موجودة أو منتهية' }, 401));
    requireManager(session);

    const body = await readJsonBody(req);
    const key = String(body.key || '').trim();
    const value = body.value;

    if (!key) return withCors(req, jsonResponse({ ok: false, error: 'VALIDATION_ERROR', message: 'اسم الإعداد مطلوب' }, 400));

    const supabase = createClient(getEnv('SUPABASE_URL'), getEnv('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    const { data: existing } = await supabase.from('settings').select('id').eq('key', key).maybeSingle();
    const payload = { key, value: typeof value === 'string' ? value : JSON.stringify(value), updated_at: new Date().toISOString() };

    const { data, error } = existing
      ? await supabase.from('settings').update(payload).eq('id', existing.id).select('id, key, value, updated_at').single()
      : await supabase.from('settings').insert(payload).select('id, key, value, updated_at').single();

    if (error) {
      console.error('settings write failed', error);
      return withCors(req, jsonResponse({ ok: false, error: 'INTERNAL_ERROR', message: 'تعذر حفظ الإعداد' }, 500));
    }

    return withCors(req, jsonResponse({ ok: true, setting: data }, 200));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected error';
    const status = message === 'UNAUTHORIZED' || message === 'FORBIDDEN' ? 401 : 500;
    return withCors(req, jsonResponse({ ok: false, error: message === 'UNAUTHORIZED' ? 'UNAUTHORIZED' : message === 'FORBIDDEN' ? 'FORBIDDEN' : 'INTERNAL_ERROR', message: 'تعذر حفظ الإعداد' }, status));
  }
});
