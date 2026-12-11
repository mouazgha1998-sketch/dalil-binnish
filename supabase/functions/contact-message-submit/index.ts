import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { getEnv, jsonResponse, readJsonBody } from '../_shared/session.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'content-type',
      },
    });
  }

  try {
    const body = await readJsonBody(req);
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const message = String(body.message || '').trim();

    if (!name || !phone || !message) {
      return jsonResponse({ ok: false, error: 'الاسم والهاتف والرسالة مطلوبان' }, 400);
    }

    const supabase = createClient(getEnv('SUPABASE_URL'), getEnv('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    const { data, error } = await supabase.from('contact_messages').insert({
      name,
      phone,
      message,
      created_at: new Date().toISOString(),
    }).select('*').single();

    if (error) {
      console.error('contact message insert failed', error);
      return jsonResponse({ ok: false, error: 'تعذر حفظ الرسالة' }, 500);
    }

    return jsonResponse({ ok: true, messageRecord: data }, 201);
  } catch (error) {
    console.error(error);
    return jsonResponse({ ok: false, error: error instanceof Error ? error.message : 'Unexpected error' }, 500);
  }
});
