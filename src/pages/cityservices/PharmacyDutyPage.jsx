import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function PharmacyDutyPage({ onBack }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  async function loadData() {
    try {
      const res = await supabase("pharmacy_duty", "GET", null, "?order=updated_at.desc&limit=1");
      if (res && res[0]) {
        setData(res[0]);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const formatDate = (d) => {
    if (!d) return "";
    return new Date(d).toLocaleString("ar-SY", {
      weekday: "long",
      day: "numeric",
      month: "long",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div style={{ fontFamily: "'Cairo', sans-serif", minHeight: "100vh", background: "#000" }}>
      <div style={{ position: "absolute", top: "12px", right: "12px", zIndex: 10 }}>
        <button onClick={onBack} style={{ background: "rgba(0,0,0,0.5)", border: "none", borderRadius: "10px", padding: "8px 16px", color: "#fff", fontFamily: "'Cairo', sans-serif", fontWeight: "700", fontSize: "13px", cursor: "pointer", backdropFilter: "blur(8px)" }}>← رجوع</button>
      </div>

      {loading ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", color: "#fff", fontSize: "16px" }}>جاري التحميل...</div>
      ) : !data?.image_url ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100vh", color: "#fff", textAlign: "center", padding: "20px" }}>
          <div style={{ fontSize: "64px", marginBottom: "16px" }}>💊</div>
          <div style={{ fontWeight: "800", fontSize: "18px", marginBottom: "8px" }}>لم يتم تحديث المناوبة بعد</div>
          <div style={{ fontSize: "13px", opacity: 0.7 }}>تواصل مع الإدارة للاستفسار</div>
        </div>
      ) : (
        <div style={{ position: "relative", minHeight: "100svh", display: "flex", alignItems: "center", justifyContent: "center", padding: "56px 8px 100px" }}>
          <img
            src={data.image_url}
            alt="مناوبة الصيدليات"
            style={{ display: "block", width: "auto", height: "auto", maxWidth: "100%", maxHeight: "calc(100svh - 160px)", objectFit: "contain" }}
            onError={(e) => {
              e.target.style.display = "none";
            }}
          />

          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "linear-gradient(transparent, rgba(0,0,0,0.85))", padding: "30px 16px 16px" }}>
            {data.note && (
              <div style={{ background: "rgba(8,145,178,0.9)", borderRadius: "12px", padding: "12px 16px", marginBottom: "10px", color: "#fff", fontSize: "14px", fontWeight: "600", lineHeight: "1.7", backdropFilter: "blur(8px)" }}>
                📝 {data.note}
              </div>
            )}
            <div style={{ color: "rgba(255,255,255,0.75)", fontSize: "12px", textAlign: "center" }}>🕐 آخر تحديث: {formatDate(data.updated_at)}</div>
          </div>
        </div>
      )}

    </div>
  );
}
