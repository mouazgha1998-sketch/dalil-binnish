import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function ElectricityAnalyticsPage({ elecStatus, elecTimer, elecReason, onBack, isAdmin, onToggle }) {
  const [loading, setLoading] = useState(true);
  const [percentages, setPercentages] = useState(null);
  const [labels, setLabels] = useState([]);

  useEffect(() => {
    let cancelled = false;

    const fetchAndCompute = async () => {
      setLoading(true);

      const now = new Date();
      // last 7 days (including today)
      const days = 7;
      const dayStarts = [];
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - i);
        dayStarts.push(new Date(d));
      }

      const earliest = new Date(dayStarts[0]);
      const earliestFetch = new Date(earliest);
      earliestFetch.setDate(earliestFetch.getDate() - 1); // fetch one day earlier to know prior state

      // Helper to parse events from Supabase or localStorage
      let events = [];
      try {
        const resBefore = await supabase("electricity_events", "GET", null, `?event_at=lt.${earliest.toISOString()}&order=event_at.desc&limit=1`);
        const res = await supabase("electricity_events", "GET", null, `?event_at=gte.${earliestFetch.toISOString()}&order=event_at.asc`);
        // Combine: last before + events from earliestFetch..now
        if (resBefore && resBefore.length > 0) events.push(resBefore[0]);
        if (res && Array.isArray(res)) events = events.concat(res);
      } catch (e) {
        // fallback to localStorage
        try {
          const local = JSON.parse(localStorage.getItem("elec_events") || "[]");
          events = (local || []).map(ev => ({ ...ev, event_at: ev.event_at }));
          events.sort((a, b) => new Date(a.event_at) - new Date(b.event_at));
          // ensure we have at least a prior state marker
          // nothing else to do
        } catch (e2) {
          events = [];
        }
      }

      // Normalize events: ensure ascending order and ISO strings
      events = events.map(ev => ({ status: ev.status, event_at: new Date(ev.event_at).toISOString(), reason: ev.reason || null }));

      // If no events at all, assume stable current state for all days
      if (events.length === 0) {
        const vals = dayStarts.map(() => (elecStatus === "on" ? 100 : 0));
        if (!cancelled) {
          setPercentages(vals);
          setLabels(dayStarts.map(d => d.toLocaleDateString("ar-SA", { weekday: "short" })));
          setLoading(false);
        }
        return;
      }

      // For computation, build a timeline array with {ts: Date, status}
      const timeline = [];
      // If first event is after earliest start, we need to know prior status
      // Use first event before earliest if provided (we included it as first element when available)
      for (const ev of events) timeline.push({ ts: new Date(ev.event_at), status: ev.status });

      const results = [];
      for (let i = 0; i < dayStarts.length; i++) {
        const dayStart = new Date(dayStarts[i]);
        const dayEnd = new Date(dayStart);
        dayEnd.setDate(dayEnd.getDate() + 1);

        let onMillis = 0;

        // determine initial status at dayStart by looking at last timeline event before dayStart
        let currentStatus = elecStatus; // fallback to current status
        for (let j = timeline.length - 1; j >= 0; j--) {
          if (timeline[j].ts <= dayStart) { currentStatus = timeline[j].status; break; }
        }

        // iterate through timeline events that intersect this day
        let cursor = new Date(dayStart);
        for (let j = 0; j < timeline.length; j++) {
          const ev = timeline[j];
          if (ev.ts <= dayStart) continue;
          if (ev.ts >= dayEnd) break;

          const segEnd = new Date(ev.ts);
          if (currentStatus === "on") {
            onMillis += segEnd - cursor;
          }
          // advance
          cursor = new Date(ev.ts);
          currentStatus = ev.status;
        }

        // tail from last cursor to dayEnd
        if (cursor < dayEnd && currentStatus === "on") {
          onMillis += dayEnd - cursor;
        }

        const total = dayEnd - dayStart;
        const pct = Math.round((onMillis / total) * 100);
        results.push(isNaN(pct) ? 0 : pct);
      }

      if (!cancelled) {
        setPercentages(results);
        setLabels(dayStarts.map(d => d.toLocaleDateString("ar-SA", { weekday: "short" })));
        setLoading(false);
      }
    };

    fetchAndCompute();
    return () => { cancelled = true; };
  }, [elecStatus]);

  const themeColor = "#667eea";
  const secondaryColor = "#8b5cf6";

  const displayValues = percentages || [];

  return (
    <div style={{ padding: "16px", background: "linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%)", minHeight: "calc(100vh - 140px)" }}>
      <button
        onClick={onBack}
        style={{
          background: "#fff",
          border: "1px solid #dbeafe",
          color: "#4f46e5",
          borderRadius: "999px",
          padding: "8px 14px",
          cursor: "pointer",
          fontFamily: "'Cairo', sans-serif",
          fontWeight: "700",
          marginBottom: "12px",
          boxShadow: "0 4px 12px rgba(79,70,229,0.12)",
        }}
      >
        ↩ الرجوع
      </button>

      <div style={{ background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)", borderRadius: "20px", padding: "18px", color: "#fff", boxShadow: "0 10px 30px rgba(102, 126, 234, 0.25)" }}>
        <div style={{ fontSize: "14px", opacity: 0.9, marginBottom: "6px" }}>📈 مؤشر التوفر الأسبوعي</div>
        <div style={{ fontSize: "22px", fontWeight: "800" }}>
          {elecStatus === "on" ? "الكهرباء مستقرة هذا الأسبوع" : "تم تسجيل انخفاض مؤقت في التوفر"}
        </div>
        <div style={{ marginTop: "8px", fontSize: "13px", opacity: 0.95 }}>
          {elecTimer || "لا يوجد مؤقت متاح حالياً"}
          {elecReason ? ` • السبب: ${elecReason}` : ""}
        </div>
      </div>

      <div style={{ background: "#fff", borderRadius: "20px", padding: "16px", marginTop: "14px", boxShadow: "0 8px 24px rgba(15, 23, 42, 0.08)" }}>
        <div style={{ fontSize: "15px", fontWeight: "800", color: "#0f172a", marginBottom: "12px" }}>الاستقرار الأسبوعي</div>
        <svg viewBox="0 0 320 180" width="100%" height="180" role="img" aria-label="electricity chart">
          <line x1="20" y1="140" x2="300" y2="140" stroke="#cbd5e1" strokeWidth="2" />
          <line x1="20" y1="30" x2="20" y2="140" stroke="#cbd5e1" strokeWidth="2" />
          {[0, 1, 2, 3, 4].map((step) => (
            <line key={step} x1="20" y1={40 + step * 25} x2="300" y2={40 + step * 25} stroke="#e2e8f0" strokeWidth="1" />
          ))}
          {displayValues.length > 0 && (
            displayValues.map((value, index) => {
              const x = 40 + index * 36;
              const barHeight = (value / 100) * 90;
              const y = 140 - barHeight;
              return (
                <g key={index}>
                  <rect x={x} y={y} width="28" height={barHeight} rx="6" fill={themeColor} />
                  <text x={x + 14} y="162" textAnchor="middle" fontSize="10" fill="#64748b" fontFamily="Cairo, sans-serif">
                    {labels[index] || ""}
                  </text>
                  <text x={x + 14} y={y - 6} textAnchor="middle" fontSize="10" fill="#0f172a" fontFamily="Cairo, sans-serif">
                    {value}%
                  </text>
                </g>
              );
            })
          )}
          {loading && (
            <g>
              {/* show 7 gray placeholders */}
              {[...Array(7)].map((_, i) => {
                const x = 40 + i * 36;
                return <rect key={i} x={x} y={70} width="28" height={60} rx="6" fill="#f1f5f9" />;
              })}
            </g>
          )}
        </svg>
      </div>

      {isAdmin && (
        <button
          onClick={onToggle}
          style={{
            width: "100%",
            marginTop: "14px",
            padding: "12px",
            border: "none",
            borderRadius: "14px",
            background: elecStatus === "on" ? "#ef4444" : "#10b981",
            color: "#fff",
            fontFamily: "'Cairo', sans-serif",
            fontWeight: "800",
            cursor: "pointer",
          }}
        >
          {elecStatus === "on" ? "قطع الكهرباء الآن" : "تشغيل الكهرباء الآن"}
        </button>
      )}
    </div>
  );
}
