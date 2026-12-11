export function getAllowedOrigin(): string | null {
  const value = (Deno.env.get('APP_ORIGIN') ?? '').trim();
  return value || null;
}

export function getCorsHeadersForRequest(req: Request): Record<string, string> {
  const allowedOrigin = getAllowedOrigin();
  const requestOrigin = req.headers.get('Origin');

  if (!allowedOrigin || !requestOrigin || requestOrigin !== allowedOrigin) {
    return {};
  }

  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-forwarded-for, user-agent',
  };
}

export function withCors(req: Request, response: Response): Response {
  const headers = getCorsHeadersForRequest(req);
  for (const [key, value] of Object.entries(headers)) {
    response.headers.set(key, value);
  }
  return response;
}

export function jsonResponse(data: unknown, status = 200, extraHeaders: Record<string, string> = {}) {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  for (const [key, value] of Object.entries(extraHeaders)) {
    headers.set(key, value);
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export async function readJsonBody(req: Request): Promise<Record<string, any>> {
  if (req.method === 'GET') return {};
  const text = await req.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('VALIDATION_ERROR');
  }
}

export function getEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

export function createCookieString(name: string, value: string, maxAgeSeconds: number, _secure: boolean) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=None; Max-Age=${maxAgeSeconds}; Secure`;
}

export function getCookieValue(req: Request, name: string): string | null {
  const cookieHeader = req.headers.get('Cookie');
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) {
      return decodeURIComponent(rest.join('='));
    }
  }

  return null;
}

export async function hashPasswordSha256(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const hash = await crypto.subtle.digest('SHA-256', encoder.encode(token));
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function getSecureMode() {
  return (Deno.env.get('APP_ENV') ?? '').toLowerCase() === 'production';
}

export async function getServiceClient() {
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
  return createClient(getEnv('SUPABASE_URL'), getEnv('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export async function getSessionFromRequest(req: Request) {
  const token = getCookieValue(req, 'session_id');
  if (!token) return null;

  const tokenHash = await hashToken(token);
  const supabase = await getServiceClient();
  const { data, error } = await supabase
    .from('sessions')
    .select('*')
    .eq('token_hash', tokenHash)
    .is('revoked_at', null)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle();

  if (error || !data) {
    console.error('session lookup error', error?.message || 'no session');
    return null;
  }

  const lastSeen = data.last_seen_at ? new Date(data.last_seen_at).getTime() : 0;
  const now = Date.now();
  if (!data.last_seen_at || now - lastSeen > 5 * 60 * 1000) {
    await supabase
      .from('sessions')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('id', data.id);
  }

  return data;
}

export function requireManager(session: any) {
  if (!session) throw new Error('UNAUTHORIZED');
  const role = String(session.role || '').toLowerCase();
  if (role !== 'super') {
    throw new Error('FORBIDDEN');
  }
}

export function requireEditor(session: any) {
  if (!session) throw new Error('UNAUTHORIZED');
  const role = String(session.role || '').toLowerCase();
  if (role !== 'editor' && role !== 'manager' && role !== 'super' && role !== 'admin') {
    throw new Error('FORBIDDEN');
  }
}

export function sanitizeStatus(value: string | null | undefined, fallback = 'pending'): string {
  const safe = String(value || '').trim().toLowerCase();
  if (safe === 'pending' || safe === 'approved' || safe === 'rejected') {
    return safe;
  }
  return fallback;
}
