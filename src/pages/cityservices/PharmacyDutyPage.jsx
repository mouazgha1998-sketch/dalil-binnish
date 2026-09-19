import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { canDo } from "@/lib/auth";

export default function PharmacyDutyPage({ isAdmin, adminRole, editorPerms, onBack }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ image_url: "", note: "" });
  const [saving, setSaving] = useState(false);

  const canEdit = canDo("pharmacy", isAdmin, adminRole, editorPerms);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    const res = await supabase("pharmacy_duty", "GET", null, "?limit=1");
    if (res && res[0]) {
      setData(res[0]);
      setForm({ image_url: res[0].image_url || "", note: res[0].note || "" });
    }
    setLoading(false);
  }

  async function saveData() {
    if (!form.image_url.trim()) return alert("رابط الصورة مطلوب!");
    setSaving(true);
    if (data) {
      await supabase(
        "pharmacy_duty",
        "PATCH",
        { image_url: form.image_url, note: form.note, updated_at: new Date().toISOString() },
        `?id=eq.${data.id}`
      );
    } else {
      await supabase("pharmacy_duty", "POST", {
        image_url: form.image_url,
        note: form.note,
        updated_at: new Date().toISOString(),
      });
    }
    setSaving(false);
    setShowForm(false);
    loadData();
  }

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

      {canEdit && (
        <div style={{ position: "absolute", top: "12px", left: "12px", zIndex: 10 }}>
          <button onClick={() => setShowForm(true)} style={{ background: "rgba(8,145,178,0.85)", border: "none", borderRadius: "10px", padding: "8px 16px", color: "#fff", fontFamily: "'Cairo', sans-serif", fontWeight: "700", fontSize: "13px", cursor: "pointer", backdropFilter: "blur(8px)" }}>✏️ تعديل</button>
        </div>
      )}

      {loading ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", color: "#fff", fontSize: "16px" }}>جاري التحميل...</div>
      ) : !data?.image_url ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100vh", color: "#fff", textAlign: "center", padding: "20px" }}>
          <div style={{ fontSize: "64px", marginBottom: "16px" }}>💊</div>
          <div style={{ fontWeight: "800", fontSize: "18px", marginBottom: "8px" }}>لم يتم تحديث المناوبة بعد</div>
          <div style={{ fontSize: "13px", opacity: 0.7 }}>تواصل مع الإدارة للاستفسار</div>
        </div>
      ) : (
        <div style={{ position: "relative" }}>
          <img src={data.image_url} alt="مناوبة الصيدليات" onError={(e) => {
            e.target.style.display = "none";
          }} />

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

      {showForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", width: "100%" }}>
            <div style={{ fontWeight: "800", fontSize: "16px", color: "#0891b2", marginBottom: "16px" }}>💊 تحديث مناوبة الصيدليات</div>

            <input value={form.image_url} onChange={(e) => setForm((p) => ({ ...p, image_url: e.target.value }))} placeholder="رابط صورة جدول المناوبة *" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1.5px solid #0891b2", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box", fontSize: "13px" }} />

            <textarea value={form.note} onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))} placeholder="ملاحظة (اختياري) — مثال: الصيدليات المناوبة من 10م حتى 6ص" rows={3} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1.5px solid #0891b2", fontFamily: "'Cairo', sans-serif", marginBottom: "14px", boxSizing: "border-box", resize: "none", fontSize: "13px" }} />

            <div style={{ display: "flex", gap: "8px" }}>
              <button onClick={saveData} disabled={saving} style={{ flex: 1, padding: "12px", background: saving ? "#aaa" : "#0891b2", color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: saving ? "not-allowed" : "pointer" }}>
                {saving ? "جاري الحفظ..." : "💾 حفظ"}
              </button>
              <button onClick={() => setShowForm(false)} style={{ flex: 1, padding: "12px", background: "#f0f0f0", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
