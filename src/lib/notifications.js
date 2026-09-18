import { SITE_URL, ONESIGNAL_APP_ID, ONESIGNAL_API_KEY } from "../config/constants";
import { supabase } from "./supabase";
import { ErrorLogger } from "./errors";

export async function cleanOldNotifications() {
  try {
    const data = await supabase("notifications", "GET", null, "?order=created_at.asc");
    if (data && Array.isArray(data) && data.length > 10) {
      const toDelete = data.slice(0, data.length - 10);
      for (const n of toDelete) {
        if (n?.id) {
          await supabase("notifications", "DELETE", null, `?id=eq.${n.id}`);
        }
      }
    }
  } catch (e) {
    ErrorLogger.log(e, "cleanOldNotifications");
  }
}

export async function sendNotification(title, body, section) {
  try {
    if (!title || !body) {
      throw new Error("العنوان والمحتوى مطلوبان");
    }

    await supabase("notifications", "POST", { title, body, section });
    await cleanOldNotifications();

    if (ONESIGNAL_APP_ID && ONESIGNAL_API_KEY) {
      await fetch("https://onesignal.com/api/v1/notifications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${ONESIGNAL_API_KEY}`,
        },
        body: JSON.stringify({
          app_id: ONESIGNAL_APP_ID,
          included_segments: ["All"],
          headings: { ar: title, en: title },
          contents: { ar: body, en: body },
          url: SITE_URL,
        }),
      });
    }
  } catch (e) {
    ErrorLogger.log(e, "sendNotification");
    console.warn("تحذير في الإشعارات:", e.message);
  }
}

export async function logVisitor() {
  try {
    const lastVisit = localStorage.getItem("last_visit_date");
    const today = new Date().toDateString();
    if (lastVisit !== today) {
      await supabase("visitor_logs", "POST", { visited_at: new Date().toISOString() });
      localStorage.setItem("last_visit_date", today);
    }
  } catch (e) {
    ErrorLogger.log(e, "logVisitor");
  }
}
