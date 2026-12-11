import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { getEnv, getSessionFromRequest, jsonResponse, readJsonBody, requireManager, sanitizeStatus, withCors } from '../_shared/session.ts';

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
    const id = Number(body.id);
    const nextStatus = sanitizeStatus(body.status, 'pending');

    if (!Number.isFinite(id) || (nextStatus !== 'approved' && nextStatus !== 'rejected')) {
      return withCors(req, jsonResponse({ ok: false, error: 'VALIDATION_ERROR', message: 'معرف الطلب أو الحالة غير صالح' }, 400));
    }

    const supabase = createClient(getEnv('SUPABASE_URL'), getEnv('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    const { data: existing } = await supabase.from('lost_found').select('id').eq('id', id).maybeSingle();
    if (!existing) {
      return withCors(req, jsonResponse({ ok: false, error: 'NOT_FOUND', message: 'الطلب غير موجود' }, 404));
    }

    const { data, error } = await supabase.from('lost_found').update({ status: nextStatus }).eq('id', id).select('id, title, status, updated_at').single();
    if (error) {
      console.error('lost_found review failed', error);
      return withCors(req, jsonResponse({ ok: false, error: 'INTERNAL_ERROR', message: 'تعذر تحديث حالة الطلب' }, 500));
    }

    return withCors(req, jsonResponse({ ok: true, item: data }, 200));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected error';
    const status = message === 'UNAUTHORIZED' || message === 'FORBIDDEN' ? 401 : 500;
    return withCors(req, jsonResponse({ ok: false, error: message === 'UNAUTHORIZED' ? 'UNAUTHORIZED' : message === 'FORBIDDEN' ? 'FORBIDDEN' : 'INTERNAL_ERROR', message: message === 'UNAUTHORIZED' ? 'غير مصرح' : 'تعذر تحديث حالة الطلب' }, status));
  }
});
