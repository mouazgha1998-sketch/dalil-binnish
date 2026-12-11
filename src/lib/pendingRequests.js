import { supabase } from "./supabase";

export function savePendingRequest(req) {
  try {
    const key = "pending_requests";
    const list = JSON.parse(localStorage.getItem(key) || "[]");
    list.push({ ...req, _ts: new Date().toISOString() });
    localStorage.setItem(key, JSON.stringify(list));
    console.log("Saved pending request locally", req);
  } catch (e) {
    console.error("Failed to save pending request locally", e);
  }
}

export async function retryPendingRequests() {
  try {
    const key = "pending_requests";
    const list = JSON.parse(localStorage.getItem(key) || "[]");
    if (!list || list.length === 0) return;
    const remaining = [];
    for (const req of list) {
      try {
        console.log("Retrying pending request", req);
        await supabase(req.table, req.method, req.body, req.filter || "");
        console.log("Pending request succeeded", req);
      } catch (e) {
        console.warn("Pending request failed again", e, req);
        remaining.push(req);
      }
    }
    localStorage.setItem(key, JSON.stringify(remaining));
  } catch (e) {
    console.error("Error while retrying pending requests", e);
  }
}
