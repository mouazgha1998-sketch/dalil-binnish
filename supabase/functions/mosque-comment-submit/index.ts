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
    const mosque_id = Number(body.mosque_id);
    const author = String(body.author || '').trim();
    const text = String(body.text || '').trim();

    if (!Number.isFinite(mosque_id) || !author || !text) {
      return jsonResponse({ ok: false, error: 'معرف المسجد والاسم والتعليق مطلوبان' }, 400);
    }

    const supabase = createClient(getEnv('SUPABASE_URL'), getEnv('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    const { data, error } = await supabase.from('mosque_comments').insert({
      mosque_id,
      author,
      text,
      created_at: new Date().toISOString(),
    }).select('*').single();

    if (error) {
      console.error('mosque_comment insert failed', error);
      return jsonResponse({ ok: false, error: 'تعذر حفظ التعليق' }, 500);
    }

    return jsonResponse({ ok: true, comment: data }, 201);
  } catch (error) {
    console.error(error);
    return jsonResponse({ ok: false, error: error instanceof Error ? error.message : 'Unexpected error' }, 500);
  }
});
