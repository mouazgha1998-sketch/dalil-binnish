import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { createCookieString, getCookieValue, getEnv, getSecureMode, jsonResponse, readJsonBody, withCors } from '../_shared/session.ts';

function normalizeVoteData(raw: unknown): number[] {
  if (Array.isArray(raw)) return raw.map((value) => Number(value) || 0);
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return normalizeVoteData(parsed);
    } catch {
      return [];
    }
  }
  if (raw && typeof raw === 'object') {
    const entries = Object.values(raw as Record<string, unknown>);
    return entries.map((value) => Number(value) || 0);
  }
  return [];
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    const response = new Response(null, { status: 204, headers: { 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type, authorization, x-client-info, apikey' } });
    return withCors(req, response);
  }

  try {
    const body = await readJsonBody(req);
    const pollId = Number(body.poll_id);
    const optionIndex = Number(body.option_index);
    const cookieKey = `poll_vote_${pollId}`;
    const alreadyVoted = getCookieValue(req, cookieKey);

    if (!Number.isFinite(pollId) || !Number.isInteger(optionIndex) || optionIndex < 0) {
      return withCors(req, jsonResponse({ ok: false, error: 'VALIDATION_ERROR', message: 'poll_id أو option_index غير صحيح' }, 400));
    }

    if (alreadyVoted) {
      return withCors(req, jsonResponse({ ok: false, error: 'CONFLICT', message: 'لقد قمت بالتصويت بالفعل على هذا الاستطلاع' }, 409));
    }

    const supabase = createClient(getEnv('SUPABASE_URL'), getEnv('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    const { data: poll, error: pollError } = await supabase
      .from('polls')
      .select('*')
      .eq('id', pollId)
      .maybeSingle();

    if (pollError || !poll) {
      return withCors(req, jsonResponse({ ok: false, error: 'NOT_FOUND', message: 'الاستطلاع غير موجود' }, 404));
    }

    const statusText = String(poll.status || '').toLowerCase();
    const isActiveField = poll.is_active;
    if (typeof isActiveField === 'boolean' && !isActiveField) {
      return withCors(req, jsonResponse({ ok: false, error: 'FORBIDDEN', message: 'هذا الاستطلاع مغلق' }, 403));
    }
    if (statusText && !['active', 'open', 'published', 'live'].includes(statusText)) {
      return withCors(req, jsonResponse({ ok: false, error: 'FORBIDDEN', message: 'هذا الاستطلاع غير مفتوح للتصويت' }, 403));
    }

    const votes = normalizeVoteData(poll.votes ?? []);
    if (optionIndex >= votes.length) {
      return withCors(req, jsonResponse({ ok: false, error: 'VALIDATION_ERROR', message: 'الخيار غير موجود' }, 400));
    }

    votes[optionIndex] = Number(votes[optionIndex] || 0) + 1;
    const { data, error } = await supabase.from('polls').update({ votes: JSON.stringify(votes) }).eq('id', pollId).select('*').single();

    if (error) {
      console.error('poll vote failed', error);
      return withCors(req, jsonResponse({ ok: false, error: 'INTERNAL_ERROR', message: 'تعذر تسجيل التصويت' }, 500));
    }

    const response = jsonResponse({ ok: true, poll: data }, 200);
    response.headers.set('Set-Cookie', createCookieString(cookieKey, '1', 365 * 24 * 60 * 60, getSecureMode()));
    return withCors(req, response);
  } catch (error) {
    console.error(error);
    return withCors(req, jsonResponse({ ok: false, error: 'INTERNAL_ERROR', message: 'حدث خطأ داخلي' }, 500));
  }
});
