import React, { useEffect, useRef, useState } from "react";
import { SITE_URL } from "@/config/constants";
import { supabase } from "@/lib/supabase";
import { getCache, setCache, clearCache } from "@/lib/cache";
import { getErrorMessage } from "@/lib/errors";
import { canDo } from "@/lib/auth";
import { savePendingRequest } from "@/lib/pendingRequests";
import { relativeTime } from "@/lib/date";
import Icon from "@/components/common/Icon";
import { sendNotification } from "@/lib/notifications";
import { SECTION_COLORS } from "@/config/sectionColors";
// ==================== OBITUARY PAGE ====================
export default function ObituaryPage({ isAdmin, adminRole, editorPerms }) {
  const sectionColor = SECTION_COLORS.obituary;
  const [records,     setRecords]     = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [showForm,    setShowForm]    = useState(false);
  const [form,        setForm]        = useState({ name: "", death_date: "", funeral_time: "", condolence_place: "", image_url: "" });
  const [editingItem, setEditingItem] = useState(null);
  const [editForm,    setEditForm]    = useState({});

  const canEdit = canDo("obituary", isAdmin, adminRole, editorPerms);
  const isSuper = adminRole === "super";

  useEffect(() => { loadRecords(); }, []);

  async function loadRecords() {
    setLoading(true);
    const cached = getCache("obituaries");
    if (cached) { setRecords(cached); setLoading(false); return; }
    const data = await supabase("obituaries", "GET", null, "?order=created_at.desc");
    setRecords(data || []); if (data) setCache("obituaries", data); setLoading(false);
  }

  async function addRecord() {
    if (!form.name.trim()) return;
    const res = await supabase("obituaries", "POST", { name: form.name, death_date: form.death_date || null, funeral_time: form.funeral_time, condolence_place: form.condolence_place, image_url: form.image_url });
    if (res) {
      const s = window.confirm(`هل تريد إرسال إشعار بوفاة: "${form.name}"؟`);
      if (s) await sendNotification(`ببالغ الأسى: وفاة ${form.name}`, `إنا لله وإنا إليه راجعون. الدفن: ${form.funeral_time || ""}`, "obituary");
    }
    setForm({ name: "", death_date: "", funeral_time: "", condolence_place: "", image_url: "" });
    clearCache("obituaries"); loadRecords();
  }

  async function deleteRecord(id) {
    if (!confirm("حذف السجل؟")) return;
    await supabase("obituaries", "DELETE", null, `?id=eq.${id}`); clearCache("obituaries"); loadRecords();
  }

  async function saveEdit() {
    await supabase("obituaries", "PATCH", editForm, `?id=eq.${editingItem}`);
    setEditingItem(null); clearCache("obituaries"); loadRecords();
  }

  const fmt = d => d ? new Date(d).toLocaleDateString("ar-SY", { year: "numeric", month: "long", day: "numeric" }) : "";

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <div style={{ background: sectionColor.strong, borderRadius: "12px", padding: "14px 16px", marginBottom: "16px", color: "#fff", textAlign: "center" }}>
        <div style={{ fontSize: "13px", opacity: .85, lineHeight: "1.8" }}>إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ</div>
      </div>
      {canEdit && (
        <button onClick={() => setShowForm(!showForm)} style={{ width: "100%", padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginBottom: "16px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
          <Icon name="plus" size={18} /> {showForm ? "إلغاء" : "إضافة سجل وفاة"}
        </button>
      )}
      {showForm && (
        <div style={{ background: "#eaecee", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #bdc3c7" }}>
          {[["name","اسم المتوفى *","text"],["death_date","","date"],["funeral_time","موعد الدفن","text"],["condolence_place","مكان التعزية","text"],["image_url","رابط الصورة (اختياري)","text"]].map(([k,ph,t]) => (
            <input key={k} type={t} value={form[k]} onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))} placeholder={ph}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #bdc3c7", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          ))}
          <button onClick={addRecord} style={{ width: "100%", padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>حفظ</button>
        </div>
      )}
      {loading ? <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div> :
        records.length === 0 ? <div style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>لا توجد سجلات</div> :
        records.map(r => (
          <div key={r.id} style={{ background: "#fff", borderRadius: "14px", marginBottom: "12px", overflow: "hidden", border: "2px solid #eaecee", animation: "fadeInUp .3s ease" }}>
            <div style={{ background: sectionColor.strong, padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                {r.image_url ? <img src={r.image_url} alt={r.name} style={{ width: "40px", height: "40px", borderRadius: "50%", objectFit: "cover", border: "2px solid rgba(255,255,255,.3)" }} onError={e => e.target.style.display = "none"} /> :
                  <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "rgba(255,255,255,.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px" }}>🕊️</div>}
                <div>
                  <div style={{ color: "#fff", fontWeight: "800", fontSize: "15px" }}>{r.name}</div>
                  {r.death_date && <div style={{ color: "rgba(255,255,255,.7)", fontSize: "11px", marginTop: "2px" }}>{fmt(r.death_date)}</div>}
                </div>
              </div>
              <div style={{ display: "flex", gap: "6px" }}>
                {isSuper && <button onClick={() => { setEditingItem(r.id); setEditForm({ name: r.name, death_date: r.death_date, funeral_time: r.funeral_time, condolence_place: r.condolence_place, image_url: r.image_url }); }} style={{ background: "rgba(255,255,255,.15)", border: "none", borderRadius: "8px", padding: "6px 8px", cursor: "pointer" }}><Icon name="edit" size={14} color="#fff" /></button>}
                {isSuper && <button onClick={() => deleteRecord(r.id)} style={{ background: "rgba(255,255,255,.15)", border: "none", borderRadius: "8px", padding: "6px 8px", cursor: "pointer" }}><Icon name="trash" size={14} color="#fff" /></button>}
              </div>
            </div>
            <div style={{ padding: "12px 16px" }}>
              {r.funeral_time    && <div style={{ fontSize: "13px", color: "#555", marginBottom: "6px" }}>🕐 موعد الدفن: <strong>{r.funeral_time}</strong></div>}
              {r.condolence_place && <div style={{ fontSize: "13px", color: "#555", marginBottom: "10px" }}>📍 مكان التعزية: <strong>{r.condolence_place}</strong></div>}
              <a href={`https://wa.me/?text=${encodeURIComponent(`🕊️ إنا لله وإنا إليه راجعون\n\nانتقل إلى رحمة الله: ${r.name}\n${r.funeral_time ? `الدفن: ${r.funeral_time}\n` : ""}${r.condolence_place ? `التعزية: ${r.condolence_place}` : ""}\n\n🔗 ${SITE_URL}`)}`} target="_blank" rel="noopener noreferrer"
                style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#25D366", color: "#fff", borderRadius: "8px", padding: "7px 12px", textDecoration: "none", fontFamily: "'Cairo', sans-serif", fontSize: "12px", fontWeight: "700" }}>
                <span>📤</span> مشاركة على واتساب
              </a>
            </div>
          </div>
        ))
      }
      {editingItem && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", width: "100%", maxHeight: "85vh", overflowY: "auto" }}>
            <div style={{ fontWeight: "800", fontSize: "16px", marginBottom: "14px", color: sectionColor.strong }}>✏️ تعديل سجل الوفاة</div>
            {[["name","الاسم","text"],["death_date","","date"],["funeral_time","موعد الدفن","text"],["condolence_place","مكان التعزية","text"],["image_url","رابط الصورة","text"]].map(([k,ph,t]) => (
              <input key={k} type={t} value={editForm[k] || ""} onChange={e => setEditForm(p => ({ ...p, [k]: e.target.value }))} placeholder={ph}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
            ))}
            <div style={{ display: "flex", gap: "8px" }}>
              <button onClick={saveEdit} style={{ flex: 1, padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>حفظ</button>
              <button onClick={() => setEditingItem(null)} style={{ flex: 1, padding: "12px", background: "#f0f0f0", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

