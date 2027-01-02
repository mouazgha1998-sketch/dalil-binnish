import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { canDo } from "@/lib/auth";
import Icon from "@/components/common/Icon";
import { SECTION_COLORS } from "@/config/sectionColors";

export default function WaterSchedulePage({ isAdmin, adminRole, editorPerms, onBack }) {
  const sectionColor = SECTION_COLORS.water;
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ neighborhood: "", days: "", time: "", notes: "" });
  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState({});

  const canEdit = canDo("water", isAdmin, adminRole, editorPerms);
  const isSuper = adminRole === "super";

  useEffect(() => {
    loadSchedule();
  }, []);

  async function loadSchedule() {
    setLoading(true);
    const data = await supabase("water_schedule", "GET", null, "?order=created_at.asc");
    setSchedule(data || []);
    setLoading(false);
  }

  async function addEntry() {
    if (!form.neighborhood.trim()) return alert("اسم الحي مطلوب!");
    await supabase("water_schedule", "POST", form);
    setForm({ neighborhood: "", days: "", time: "", notes: "" });
    setShowForm(false);
    loadSchedule();
  }

  async function deleteEntry(id) {
    if (!confirm("حذف؟")) return;
    await supabase("water_schedule", "DELETE", null, `?id=eq.${id}`);
    loadSchedule();
  }

  async function saveEdit() {
    await supabase("water_schedule", "PATCH", editForm, `?id=eq.${editingItem}`);
    setEditingItem(null);
    loadSchedule();
  }

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <button onClick={onBack} style={{ background: "#f0f0f0", border: "none", borderRadius: "10px", padding: "8px 16px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", marginBottom: "16px", fontWeight: "700" }}>← رجوع</button>
      <div style={{ background: sectionColor.strong, borderRadius: "14px", padding: "16px", marginBottom: "16px", color: "#fff", textAlign: "center" }}>
        <div style={{ fontWeight: "800", fontSize: "18px" }}>💧 جدول توزيع المياه</div>
      </div>
      {canEdit && (
        <button onClick={() => setShowForm(!showForm)} style={{ width: "100%", padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginBottom: "16px" }}>
          + إضافة موعد
        </button>
      )}
      {showForm && (
        <div style={{ background: "#ebf5fb", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #aed6f1" }}>
          {[ ["neighborhood", "اسم الحي *"], ["days", "أيام الوصول"], ["time", "وقت الوصول"], ["notes", "ملاحظات"] ].map(([k, ph]) => (
            <input key={k} value={form[k]} onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))} placeholder={ph} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #aed6f1", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          ))}
          <button onClick={addEntry} style={{ width: "100%", padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>حفظ</button>
        </div>
      )}
      {loading ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div>
      ) : schedule.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>لا يوجد جدول بعد</div>
      ) : (
        schedule.map(s => (
          <div key={s.id} style={{ background: "#fff", borderRadius: "12px", padding: "14px 16px", marginBottom: "10px", border: "1.5px solid #aed6f1", boxShadow: "0 2px 8px rgba(0,0,0,.05)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ fontWeight: "800", fontSize: "15px", color: sectionColor.strong }}>📍 {s.neighborhood}</div>
              <div style={{ display: "flex", gap: "6px" }}>
                {isSuper && (
                  <button onClick={() => { setEditingItem(s.id); setEditForm({ neighborhood: s.neighborhood, days: s.days, time: s.time, notes: s.notes }); }} style={{ background: "#ebf5fb", border: "none", borderRadius: "8px", padding: "5px 7px", cursor: "pointer" }}>
                    <Icon name="edit" size={14} color={sectionColor.strong} />
                  </button>
                )}
                {canEdit && (
                  <button onClick={() => deleteEntry(s.id)} style={{ background: "#fdedec", border: "none", borderRadius: "8px", padding: "5px 7px", cursor: "pointer" }}>
                    <Icon name="trash" size={14} color="#c0392b" />
                  </button>
                )}
              </div>
            </div>
            {s.days && <div style={{ fontSize: "13px", color: "#555", marginTop: "6px" }}>📅 {s.days}</div>}
            {s.time && <div style={{ fontSize: "13px", color: "#555", marginTop: "4px" }}>🕐 {s.time}</div>}
            {s.notes && <div style={{ fontSize: "12px", color: "#888", marginTop: "4px" }}>📝 {s.notes}</div>}
          </div>
        ))
      )}
      {editingItem && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", width: "100%" }}>
            <div style={{ fontWeight: "800", fontSize: "16px", marginBottom: "14px", color: sectionColor.strong }}>✏️ تعديل جدول المياه</div>
            {[["neighborhood", "الحي"], ["days", "أيام الوصول"], ["time", "وقت الوصول"], ["notes", "ملاحظات"]].map(([k, ph]) => (
              <input key={k} value={editForm[k] || ""} onChange={e => setEditForm(p => ({ ...p, [k]: e.target.value }))} placeholder={ph} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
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
