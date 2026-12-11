import { SUPABASE_URL, SUPABASE_KEY } from "../config/constants";
import { ErrorLogger, getErrorMessage } from "./errors";

const FUNCTIONS_BASE = import.meta.env.DEV ? "" : SUPABASE_URL;

export async function invokeEdgeFunction(functionName, body = null, method = "POST") {
  const response = await fetch(`${FUNCTIONS_BASE}/functions/v1/${functionName}`, {    method,
    credentials: "include",
    headers: {
      apikey: SUPABASE_KEY,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : null
  });

  const responseText = await response.text();
  let data = {};
  try {
    data = responseText ? JSON.parse(responseText) : {};
  } catch {
    data = {};
  }

  if (!response.ok) {
    const error = new Error(data.message || data.error || `Edge Function Error [${response.status}]`);
    error.status = response.status;
    error.code = data.error;
    throw error;
  }

  return data;
}

export async function supabase(table, method = "GET", body = null, filter = "", authToken = null) {
  try {
    const url = `${SUPABASE_URL}/rest/v1/${table}${filter}`;
    const headers = {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${authToken || SUPABASE_KEY}`,
      "Content-Type": "application/json",
      Prefer: method === "POST" ? "return=representation" : "return=minimal",
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : null,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const respText = await res.text();
    if (!res.ok) {
      const errorMsg = `Supabase Error [${res.status}]: ${respText}`;
      ErrorLogger.log(new Error(errorMsg), `Supabase:${table}`);
      throw new Error(getErrorMessage(new Error(errorMsg)));
    }

    return respText ? JSON.parse(respText) : true;
  } catch (e) {
    ErrorLogger.log(e, `Supabase:${table}`);

    if (e.name === "AbortError") {
      throw new Error("انتهت مهلة الطلب. حاول مجدداً");
    }

    throw new Error(getErrorMessage(e));
  }
}
