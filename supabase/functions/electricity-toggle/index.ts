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
    const status = String(body.status || '').trim().toLowerCase();
    const reason = String(body.reason || '').trim();
    if (!['on', 'off'].includes(status)) return withCors(req, jsonResponse({ ok: false, error: 'VALIDATION_ERROR', message: 'status غير صالح' }, 400));

    const supabase = createClient(getEnv('SUPABASE_URL'), getEnv('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    const now = new Date().toISOString();
    const { data: electricityRecord } = await supabase.from('settings').select('id').eq('key', 'electricity').maybeSingle();
    const { data: reasonRecord } = await supabase.from('settings').select('id').eq('key', 'electricity_reason').maybeSingle();

    if (electricityRecord) {
      await supabase.from('settings').update({ value: status, updated_at: now }).eq('id', electricityRecord.id);
    } else {
      await supabase.from('settings').insert({ key: 'electricity', value: status, updated_at: now });
    }

    if (reasonRecord) {
      await supabase.from('settings').update({ value: reason, updated_at: now }).eq('id', reasonRecord.id);
    } else {
      await supabase.from('settings').insert({ key: 'electricity_reason', value: reason, updated_at: now });
    }

    const { data, error } = await supabase.from('electricity_events').insert({
      status,
      event_at: now,
      reason,
    }).select('id, status, event_at, reason, created_at').single();

    if (error) {
      console.error('electricity event failed', error);
      return withCors(req, jsonResponse({ ok: false, error: 'INTERNAL_ERROR', message: 'تعذر تسجيل الحدث' }, 500));
    }

    return withCors(req, jsonResponse({ ok: true, event: data }, 200));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected error';
    const status = message === 'UNAUTHORIZED' || message === 'FORBIDDEN' ? 401 : 500;
    return withCors(req, jsonResponse({ ok: false, error: message === 'UNAUTHORIZED' ? 'UNAUTHORIZED' : message === 'FORBIDDEN' ? 'FORBIDDEN' : 'INTERNAL_ERROR', message: 'تعذر تسجيل الحدث' }, status));
  }
});
