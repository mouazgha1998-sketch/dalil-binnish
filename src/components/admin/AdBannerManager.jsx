import React, { useEffect, useState } from "react";

export default function AdBannerManager({ darkMode, supabase }) {
  const [adData, setAdData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ is_active: false, title: "", description: "", phone: "", image_url: "" });

  useEffect(() => {
    loadAd();
  }, []);

  async function loadAd() {
    setLoading(true);
    const data = await supabase("ads_banner", "GET", null, "?limit=1");
    if (data && data[0]) {
      setAdData(data[0]);
      setForm(data[0]);
    }
    setLoading(false);
  }

  async function saveAd() {
    if (form.is_active && !form.title.trim()) return alert("يجب إدخال عنوان الإعلان!");
    setSaving(true);
    if (adData) {
      await supabase("ads_banner", "PATCH", { ...form, updated_at: new Date().toISOString() }, `?id=eq.${adData.id}`);
    } else {
      await supabase("ads_banner", "POST", { ...form, updated_at: new Date().toISOString() });
    }
    setSaving(false);
    alert(form.is_active ? "✅ تم تفعيل الإعلان!" : "⏸️ تم إيقاف الإعلان");
    loadAd();
  }

  if (loading) return <div style={{ textAlign: "center", padding: "20px", fontFamily: "'Cairo', sans-serif" }}>جاري التحميل...</div>;

  return (
    <div style={{ background: darkMode ? "#16213e" : "#fff", borderRadius: "14px", padding: "16px", marginBottom: "10px", border: `1.5px solid ${darkMode ? "#2a2a4a" : "#f0f0f0"}` }}>
      <div style={{ fontWeight: "800", fontSize: "14px", color: "#e67e22", marginBottom: "14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span>📢 إعلان بطاقة الكهرباء</span>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontSize: "12px", color: form.is_active ? "#27ae60" : "#aaa", fontFamily: "'Cairo', sans-serif" }}>{form.is_active ? "مفعّل" : "موقوف"}</span>
          <div onClick={() => setForm((p) => ({ ...p, is_active: !p.is_active }))} style={{ width: "44px", height: "24px", borderRadius: "20px", background: form.is_active ? "#27ae60" : "#ccc", position: "relative", cursor: "pointer", transition: "background 0.3s" }}>
            <div style={{ position: "absolute", top: "3px", right: form.is_active ? "3px" : "20px", width: "18px", height: "18px", borderRadius: "50%", background: "#fff", transition: "right 0.3s", boxShadow: "0 1px 4px rgba(0,0,0,.3)" }} />
          </div>
        </div>
      </div>
      {[ ["title", "عنوان الإعلان *"], ["description", "وصف مختصر (اختياري)"], ["phone", "رقم التواصل (اختياري)"], ["image_url", "رابط صورة الإعلان (اختياري)"] ].map(([k, ph]) => (
        <input key={k} value={form[k] || ""} onChange={(e) => setForm((p) => ({ ...p, [k]: e.target.value }))} placeholder={ph} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: `1.5px solid ${form.is_active ? "#f0b27a" : "#e8e8e8"}`, fontFamily: "'Cairo', sans-serif", fontSize: "13px", marginBottom: "8px", boxSizing: "border-box", background: darkMode ? "#0f3460" : "#fafafa", color: darkMode ? "#e0e0e0" : "#2c3e50" }} />
      ))}
      {form.title && (
        <div style={{ background: "linear-gradient(135deg,#f39c12,#e67e22)", borderRadius: "10px", padding: "10px 14px", marginBottom: "12px", display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "9px", color: "rgba(255,255,255,.7)", fontFamily: "'Cairo', sans-serif" }}>معاينة — إعلان مدفوع</div>
            <div style={{ color: "#fff", fontWeight: "800", fontSize: "13px", fontFamily: "'Cairo', sans-serif" }}>{form.title}</div>
            {form.description && <div style={{ color: "rgba(255,255,255,.85)", fontSize: "11px", fontFamily: "'Cairo', sans-serif" }}>{form.description}</div>}
          </div>
          {form.phone && <div style={{ background: "#fff", color: "#e67e22", borderRadius: "8px", padding: "6px 10px", fontSize: "11px", fontWeight: "800", fontFamily: "'Cairo', sans-serif" }}>📞 اتصل</div>}
        </div>
      )}
      <button onClick={saveAd} disabled={saving} style={{ width: "100%", padding: "12px", background: saving ? "#aaa" : "#e67e22", color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: saving ? "not-allowed" : "pointer" }}>
        {saving ? "جاري الحفظ..." : "💾 حفظ الإعلان"}
      </button>
    </div>
  );
}
