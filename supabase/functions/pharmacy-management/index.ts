import {
  getSessionFromRequest,
  getServiceClient,
  jsonResponse,
  readJsonBody,
  requireManager,
  withCors,
} from '../_shared/session.ts';

const PHARMACY_FIELDS = [
  'name',
  'phone',
  'whatsapp',
  'address',
  'neighborhood',
  'map_url',
  'working_hours',
  'notes',
] as const;

function validationError(message: string): Error {
  return new Error(`VALIDATION_ERROR:${message}`);
}

function requireUuid(value: unknown, field: string): string {
  const id = String(value || '');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    throw validationError(`معرّف ${field} غير صالح`);
  }
  return id;
}

function requireDate(value: unknown): string {
  const date = String(value || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw validationError('تاريخ المناوبة غير صالح');
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw validationError('تاريخ المناوبة غير صالح');
  }
  return date;
}

function parsePharmacy(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw validationError('بيانات الصيدلية غير صالحة');
  }
  const pharmacy = value as Record<string, unknown>;
  const result: Record<string, string> = {};
  for (const field of PHARMACY_FIELDS) {
    const text = String(pharmacy[field] ?? '').trim();
    if (text.length > 2000) throw validationError(`حقل ${field} يتجاوز الحد المسموح`);
    result[field] = text;
  }
  if (!result.name) throw validationError('اسم الصيدلية مطلوب');
  if (result.name.length > 200) throw validationError('اسم الصيدلية طويل جداً');
  return result;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return withCors(req, new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'content-type, authorization, x-client-info, apikey',
      },
    }));
  }

  if (req.method !== 'POST') {
    return withCors(req, jsonResponse({ ok: false, error: 'METHOD_NOT_ALLOWED', message: 'طريقة الطلب غير مدعومة' }, 405));
  }

  try {
    const session = await getSessionFromRequest(req);
    if (!session) return withCors(req, jsonResponse({ ok: false, error: 'UNAUTHORIZED', message: 'سجّل دخول المدير أولاً' }, 401));
    requireManager(session);

    const body = await readJsonBody(req);
    const supabase = await getServiceClient();
    let result: unknown;

    switch (body.action) {
      case 'create_pharmacy': {
        const { data, error } = await supabase
          .from('pharmacy_directory')
          .insert(parsePharmacy(body.pharmacy))
          .select()
          .single();
        if (error) throw error;
        result = data;
        break;
      }
      case 'update_pharmacy': {
        const id = requireUuid(body.id, 'الصيدلية');
        const { data, error } = await supabase
          .from('pharmacy_directory')
          .update({ ...parsePharmacy(body.pharmacy), updated_at: new Date().toISOString() })
          .eq('id', id)
          .select()
          .maybeSingle();
        if (error) throw error;
        if (!data) throw validationError('الصيدلية غير موجودة');
        result = data;
        break;
      }
      case 'delete_pharmacy': {
        const id = requireUuid(body.id, 'الصيدلية');
        const { data, error } = await supabase
          .from('pharmacy_directory')
          .delete()
          .eq('id', id)
          .select('id')
          .maybeSingle();
        if (error) throw error;
        if (!data) throw validationError('الصيدلية غير موجودة');
        result = data;
        break;
      }
      case 'add_duties': {
        if (!Array.isArray(body.assignments) || body.assignments.length === 0 || body.assignments.length > 500) {
          throw validationError('أضف مناوبة واحدة على الأقل، وبحد أقصى 500 مناوبة في الطلب');
        }
        const assignments = body.assignments.map((entry: unknown) => {
          if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
            throw validationError('بيانات المناوبة غير صالحة');
          }
          const item = entry as Record<string, unknown>;
          return {
            pharmacy_id: requireUuid(item.pharmacy_id, 'الصيدلية'),
            duty_date: requireDate(item.duty_date),
          };
        });
        const dates = assignments.map((item: { duty_date: string }) => item.duty_date);
        const firstDate = new Date(`${dates.sort()[0]}T00:00:00.000Z`);
        const lastDate = new Date(`${dates[dates.length - 1]}T00:00:00.000Z`);
        const spanDays = Math.floor((lastDate.getTime() - firstDate.getTime()) / 86400000) + 1;
        if (spanDays > 31) throw validationError('يمكن جدولة 31 يوماً كحد أقصى في الطلب');

        const { data, error } = await supabase
          .from('pharmacy_duty_assignments')
          .upsert(assignments, { onConflict: 'pharmacy_id,duty_date', ignoreDuplicates: true })
          .select();
        if (error) throw error;
        result = data;
        break;
      }
      case 'delete_duty': {
        const id = requireUuid(body.id, 'المناوبة');
        const { data, error } = await supabase
          .from('pharmacy_duty_assignments')
          .delete()
          .eq('id', id)
          .select('id')
          .maybeSingle();
        if (error) throw error;
        if (!data) throw validationError('المناوبة غير موجودة');
        result = data;
        break;
      }
      default:
        throw validationError('العملية المطلوبة غير معروفة');
    }

    return withCors(req, jsonResponse({ ok: true, result }));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected error';
    const status = message === 'UNAUTHORIZED' ? 401
      : message === 'FORBIDDEN' ? 403
        : message.startsWith('VALIDATION_ERROR:') ? 400 : 500;
    if (status === 500) console.error('pharmacy management failed', message);
    const publicMessage = status === 400 ? message.slice('VALIDATION_ERROR:'.length)
      : status === 401 ? 'سجّل دخول المدير أولاً'
        : status === 403 ? 'ليس لديك صلاحية إدارة الصيدليات'
          : 'تعذر تنفيذ طلب إدارة الصيدليات';
    return withCors(req, jsonResponse({
      ok: false,
      error: status === 401 ? 'UNAUTHORIZED' : status === 403 ? 'FORBIDDEN' : status === 400 ? 'VALIDATION_ERROR' : 'INTERNAL_ERROR',
      message: publicMessage,
    }, status));
  }
});
