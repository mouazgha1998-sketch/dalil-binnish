import React, { useEffect, useState } from "react";

export default function VisitorStats({ darkMode, supabase }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    setLoading(true);
    const data = await supabase("visitor_logs", "GET", null, "");
    if (!data) {
      setLoading(false);
      return;
    }

    const now = new Date();
    const today = data.filter((v) => new Date(v.visited_at).toDateString() === now.toDateString()).length;
    const month = data.filter((v) => {
      const d = new Date(v.visited_at);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;
    const year = data.filter((v) => new Date(v.visited_at).getFullYear() === now.getFullYear()).length;

    setStats({ today, month, year, total: data.length });
    setLoading(false);
  }

  if (loading) {
    return <div style={{ textAlign: "center", padding: "20px", fontFamily: "'Cairo', sans-serif" }}>جاري التحميل...</div>;
  }

  if (!stats) {
    return <div style={{ textAlign: "center", padding: "20px", color: "#e74c3c", fontFamily: "'Cairo', sans-serif" }}>تعذر تحميل البيانات</div>;
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
      {[ ["📅", "اليوم", stats.today, "#27ae60"], ["🗓️", "هذا الشهر", stats.month, "#2980b9"], ["📆", "هذه السنة", stats.year, "#8e44ad"], ["👥", "إجمالي الكل", stats.total, "#c0392b"] ].map(([icon, label, val, color]) => (
        <div key={label} style={{ background: `${color}12`, border: `1.5px solid ${color}33`, borderRadius: "12px", padding: "14px", textAlign: "center" }}>
          <div style={{ fontSize: "22px", marginBottom: "4px" }}>{icon}</div>
          <div style={{ fontWeight: "900", fontSize: "22px", color }}>{val}</div>
          <div style={{ fontSize: "11px", color: darkMode ? "#e0e0e0" : "#666", fontFamily: "'Cairo', sans-serif", marginTop: "2px" }}>{label}</div>
        </div>
      ))}
      <button onClick={loadStats} style={{ gridColumn: "1 / -1", padding: "10px", background: "#2980b9", color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", fontWeight: "700", fontSize: "13px" }}>
        🔄 تحديث الإحصائيات
      </button>
    </div>
  );
}
