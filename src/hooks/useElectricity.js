import { useEffect, useState } from "react";

export function useElectricity() {
  const [elecStatus, setElecStatus] = useState(() => localStorage.getItem("elec_status") || "on");
  const [elecTime, setElecTime] = useState(null);
  const [elecTimer, setElecTimer] = useState("");
  const [elecReason, setElecReason] = useState("");

  useEffect(() => {
    if (!elecTime) return;
    const update = () => {
      const diff = Date.now() - new Date(elecTime).getTime();
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      setElecTimer(h > 0 ? `منذ ${h} ساعة و${m} دقيقة` : `منذ ${m} دقيقة`);
    };
    update();
    const iv = setInterval(update, 60000);
    return () => clearInterval(iv);
  }, [elecTime]);

  const applyElecChange = async (newStatus, reason, supabaseFn, sendNotificationFn) => {
    const now = new Date().toISOString();
    for (const [key, val] of [["electricity", newStatus], ["electricity_time", now], ["electricity_reason", reason]]) {
      const ex = await supabaseFn("settings", "GET", null, `?key=eq.${key}`);
      if (ex && ex.length > 0) await supabaseFn("settings", "PATCH", { value: val }, `?key=eq.${key}`);
      else await supabaseFn("settings", "POST", { key, value: val });
    }

    try {
      await supabaseFn("electricity_events", "POST", { status: newStatus, event_at: now, reason });
    } catch (e) {
      try {
        const local = JSON.parse(localStorage.getItem("elec_events") || "[]");
        local.push({ id: Date.now(), status: newStatus, event_at: now, reason });
        localStorage.setItem("elec_events", JSON.stringify(local));
      } catch (e2) {
        console.warn("Failed to save electricity event locally:", e2);
      }
      console.warn("Supabase insert failed for electricity_events:", e);
    }

    setElecStatus(newStatus);
    localStorage.setItem("elec_status", newStatus);
    setElecTime(now);
    setElecReason(reason);

    await sendNotificationFn(
      newStatus === "off" ? "⚡ انقطاع الكهرباء" : "✅ عادت الكهرباء",
      newStatus === "off" ? (reason ? `السبب: ${reason}` : "تم إيقاف التيار الكهربائي") : "تم استعادة التيار الكهربائي",
      "electricity"
    );
  };

  const toggleElectricity = async (showReasonModalFn, applyFn) => {
    if (elecStatus === "on") {
      showReasonModalFn();
      return;
    }
    await applyFn("on", "");
  };

  return {
    elecStatus,
    setElecStatus,
    elecTime,
    setElecTime,
    elecTimer,
    setElecTimer,
    elecReason,
    setElecReason,
    applyElecChange,
    toggleElectricity,
  };
}
