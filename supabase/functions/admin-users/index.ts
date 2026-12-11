import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { getEnv, getSessionFromRequest, hashPasswordSha256, jsonResponse, readJsonBody, requireManager, withCors } from '../_shared/session.ts';

const ALLOWED_ADMIN_ROLES = new Set(['manager', 'admin', 'editor']);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    const response = new Response(null, { status: 204, headers: { 'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'content-type, authorization, x-client-info, apikey' } });
    return withCors(req, response);
  }

  try {
    const session = await getSessionFromRequest(req);
    if (!session) return withCors(req, jsonResponse({ ok: false, error: 'UNAUTHORIZED', message: 'الجلسة غير موجودة أو منتهية' }, 401));
    requireManager(session);

    const supabase = createClient(getEnv('SUPABASE_URL'), getEnv('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('admins')
        .select('id, username, role, created_at')
        .order('id', { ascending: true });
      if (error) return withCors(req, jsonResponse({ ok: false, error: 'INTERNAL_ERROR', message: 'تعذر تحميل الحسابات' }, 500));
      return withCors(req, jsonResponse({ ok: true, users: data || [] }, 200));
    }

    const body = await readJsonBody(req);
    const action = String(body.action || '').trim();

    if (action === 'create') {
      const username = String(body.username || '').trim();
      const password = String(body.password ?? '');
      const role = String(body.role || 'manager').trim().toLowerCase();
      if (!username || !password.trim()) return withCors(req, jsonResponse({ ok: false, error: 'VALIDATION_ERROR', message: 'اسم المستخدم وكلمة المرور مطلوبان' }, 400));
      if (!ALLOWED_ADMIN_ROLES.has(role)) return withCors(req, jsonResponse({ ok: false, error: 'VALIDATION_ERROR', message: 'الدور غير مسموح به' }, 400));
      const passwordHash = await hashPasswordSha256(password);
      const { data, error } = await supabase.from('admins').insert({ username, password: passwordHash, role }).select('id, username, role, created_at').single();
      if (error) return withCors(req, jsonResponse({ ok: false, error: 'INTERNAL_ERROR', message: 'تعذر إنشاء الحساب' }, 500));
      return withCors(req, jsonResponse({ ok: true, user: data }, 201));
    }

    if (action === 'update') {
      const id = Number(body.id);
      const password = String(body.password ?? '');
      if (!Number.isFinite(id)) return withCors(req, jsonResponse({ ok: false, error: 'VALIDATION_ERROR', message: 'معرف الحساب غير صالح' }, 400));
      if (Number(id) === Number(session.user_id)) return withCors(req, jsonResponse({ ok: false, error: 'FORBIDDEN', message: 'لا يمكن تعديل الحساب الحالي من هنا' }, 403));
      const payload: Record<string, any> = {};
      if (password.trim()) payload.password = await hashPasswordSha256(password);
      if (body.role) {
        const nextRole = String(body.role).trim().toLowerCase();
        if (!ALLOWED_ADMIN_ROLES.has(nextRole)) return withCors(req, jsonResponse({ ok: false, error: 'VALIDATION_ERROR', message: 'الدور غير مسموح به' }, 400));
        payload.role = nextRole;
      }
      const { data, error } = await supabase.from('admins').update(payload).eq('id', id).select('id, username, role, created_at').single();
      if (error) return withCors(req, jsonResponse({ ok: false, error: 'INTERNAL_ERROR', message: 'تعذر تحديث الحساب' }, 500));
      return withCors(req, jsonResponse({ ok: true, user: data }, 200));
    }

    if (action === 'delete') {
      const id = Number(body.id);
      if (!Number.isFinite(id)) return withCors(req, jsonResponse({ ok: false, error: 'VALIDATION_ERROR', message: 'معرف الحساب غير صالح' }, 400));
      if (Number(id) === Number(session.user_id)) return withCors(req, jsonResponse({ ok: false, error: 'FORBIDDEN', message: 'لا يمكن حذف الحساب الحالي' }, 403));
      const { error } = await supabase.from('admins').delete().eq('id', id);
      if (error) return withCors(req, jsonResponse({ ok: false, error: 'INTERNAL_ERROR', message: 'تعذر حذف الحساب' }, 500));
      return withCors(req, jsonResponse({ ok: true }, 200));
    }

    return withCors(req, jsonResponse({ ok: false, error: 'VALIDATION_ERROR', message: 'action غير معروف' }, 400));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected error';
    const status = message === 'UNAUTHORIZED' || message === 'FORBIDDEN' ? 401 : 500;
    const code = message === 'UNAUTHORIZED' ? 'UNAUTHORIZED' : message === 'FORBIDDEN' ? 'FORBIDDEN' : 'INTERNAL_ERROR';
    return withCors(req, jsonResponse({ ok: false, error: code, message: message === 'UNAUTHORIZED' ? 'الجلسة غير موجودة أو غير مصرح بها' : 'حدث خطأ داخلي' }, status));
  }
});
