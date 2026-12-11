import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { getEnv, jsonResponse, readJsonBody, withCors } from '../_shared/session.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    const response = new Response(null, { status: 204, headers: { 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type, authorization, x-client-info, apikey' } });
    return withCors(req, response);
  }

  try {
    const body = await readJsonBody(req);
    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    const phone = String(body.phone || '').trim();
    const image_url = String(body.image_url || '').trim();
    const type = String(body.type || 'lost').trim();

    if (!title || !phone) {
      return withCors(req, jsonResponse({ ok: false, error: 'VALIDATION_ERROR', message: 'العنوان ورقم التواصل مطلوبان' }, 400));
    }

    const supabase = createClient(getEnv('SUPABASE_URL'), getEnv('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    const { data, error } = await supabase.from('lost_found').insert({
      title,
      description,
      phone,
      image_url: image_url || null,
      type: type === 'found' ? 'found' : 'lost',
      status: 'pending',
      created_at: new Date().toISOString(),
    }).select('id, title, description, phone, type, status, created_at').single();

    if (error) {
      console.error('lost_found insert failed', error);
      return withCors(req, jsonResponse({ ok: false, error: 'INTERNAL_ERROR', message: 'تعذر حفظ الطلب' }, 500));
    }

    return withCors(req, jsonResponse({ ok: true, item: data }, 201));
  } catch (error) {
    console.error(error);
    return withCors(req, jsonResponse({ ok: false, error: 'INTERNAL_ERROR', message: 'حدث خطأ داخلي' }, 500));
  }
});
