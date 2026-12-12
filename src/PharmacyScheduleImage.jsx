import { useEffect, useState } from "react";

export default function PharmacyScheduleImage({ supabase, darkMode = false }) {
  const [duty, setDuty] = useState(null);
  const [form, setForm] = useState({ image_url: "", note: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    async function fetchDuty() {
      try {
        const records = await supabase("pharmacy_duty", "GET", null, "?order=updated_at.desc&limit=1");
        if (!active) return;

        const currentDuty = records?.[0] || null;
        setDuty(currentDuty);
        setForm({
          image_url: currentDuty?.image_url || "",
          note: currentDuty?.note || "",
        });
        setError("");
      } catch (loadError) {
        if (active) setError(loadError.message || "تعذر تحميل مناوبة الصيدليات.");
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchDuty();
    return () => {
      active = false;
    };
  }, [supabase, loadAttempt]);

  async function saveDuty() {
    if (!form.image_url.trim()) {
      return alert("رابط صورة جدول المناوبة مطلوب!");
    }

    setSaving(true);
    setError("");

    const updated_at = new Date().toISOString();
    const dutyData = {
      image_url: form.image_url.trim(),
      note: form.note.trim(),
      updated_at,
    };

    try {
      if (duty?.id) {
        await supabase("pharmacy_duty", "PATCH", dutyData, `?id=eq.${duty.id}`);
        setDuty({ ...duty, ...dutyData });
      } else {
        const created = await supabase("pharmacy_duty", "POST", dutyData);
        setDuty(Array.isArray(created) ? created[0] : null);
      }

      alert("✅ تم حفظ مناوبة الصيدليات!");
    } catch (saveError) {
      setError(saveError.message || "تعذر حفظ مناوبة الصيدليات.");
    } finally {
      setSaving(false);
    }
  }

  const inputStyle = {
    width: "100%",
    padding: "10px",
    borderRadius: "8px",
    border: `1.5px solid ${darkMode ? "#455a64" : "#ddd"}`,
    fontFamily: "'Cairo', sans-serif",
    fontSize: "13px",
    marginBottom: "10px",
    boxSizing: "border-box",
    background: darkMode ? "#2c3e50" : "#fff",
    color: darkMode ? "#ecf0f1" : "#000",
  };

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "20px", fontFamily: "'Cairo', sans-serif", color: darkMode ? "#ecf0f1" : "#666" }}>
        جاري تحميل مناوبة الصيدليات...
      </div>
    );
  }

  return (
    <div style={{
      background: darkMode ? "#2c3e50" : "#fff",
      borderRadius: "12px",
      padding: "16px",
      marginBottom: "16px",
      fontFamily: "'Cairo', sans-serif",
    }}>
      <div style={{ fontSize: "16px", fontWeight: "800", color: "#c0392b", marginBottom: "16px" }}>
        💊 مناوبة الصيدليات
      </div>

      {error && (
        <div role="alert" style={{ background: "#fee2e2", color: "#991b1b", borderRadius: "8px", padding: "10px", marginBottom: "12px", fontSize: "13px" }}>
          {error}
          <button onClick={() => { setLoading(true); setLoadAttempt((attempt) => attempt + 1); }} style={{ marginInlineStart: "10px", border: "none", background: "transparent", color: "inherit", cursor: "pointer", fontWeight: "700" }}>
            إعادة المحاولة
          </button>
        </div>
      )}

      <div style={{
        background: darkMode ? "#34495e" : "#f8f9fa",
        borderRadius: "10px",
        padding: "14px",
        border: `1.5px solid ${darkMode ? "#455a64" : "#e0e0e0"}`,
      }}>
        <div style={{ fontWeight: "700", fontSize: "13px", color: darkMode ? "#ecf0f1" : "#2c3e50", marginBottom: "12px" }}>
          {duty ? "تعديل المناوبة الحالية" : "إضافة المناوبة"}
        </div>

        <input
          type="url"
          value={form.image_url}
          onChange={(event) => setForm((current) => ({ ...current, image_url: event.target.value }))}
          placeholder="رابط صورة جدول المناوبة *"
          style={inputStyle}
        />

        <textarea
          value={form.note}
          onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
          placeholder="ملاحظة (اختياري) — مثال: المناوبة من 10م حتى 6ص"
          rows={3}
          style={{ ...inputStyle, resize: "vertical" }}
        />

        {form.image_url && (
          <img
            src={form.image_url}
            alt="معاينة جدول مناوبة الصيدليات"
            style={{ width: "100%", maxHeight: "220px", objectFit: "contain", borderRadius: "8px", marginBottom: "10px" }}
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        )}

        <button
          onClick={saveDuty}
          disabled={saving}
          style={{
            width: "100%",
            padding: "10px",
            background: saving ? "#bdc3c7" : "#27ae60",
            color: "#fff",
            border: "none",
            borderRadius: "8px",
            fontFamily: "'Cairo', sans-serif",
            fontWeight: "700",
            fontSize: "13px",
            cursor: saving ? "not-allowed" : "pointer",
          }}
        >
          {saving ? "جاري الحفظ..." : "💾 حفظ المناوبة"}
        </button>
      </div>
    </div>
  );
}
