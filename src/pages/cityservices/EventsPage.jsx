import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { canDo } from "@/lib/auth";
import Icon from "@/components/common/Icon";
import { SECTION_COLORS } from "@/config/sectionColors";

export default function EventsPage({ isAdmin, adminRole, editorPerms, onBack }) {
  const sectionColor = SECTION_COLORS.events;
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", date: "", time: "", location: "", description: "" });
  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState({});

  const canEdit = canDo("events", isAdmin, adminRole, editorPerms);
  const isSuper = adminRole === "super";

  useEffect(() => {
    loadEvents();
  }, []);

  async function loadEvents() {
    setLoading(true);
    const data = await supabase("events", "GET", null, "?order=date.asc");
    setEvents(data || []);
    setLoading(false);
  }

  async function addEvent() {
    if (!form.title.trim() || !form.date) return alert("العنوان والتاريخ مطلوبان!");
    await supabase("events", "POST", form);
    setForm({ title: "", date: "", time: "", location: "", description: "" });
    setShowForm(false);
    loadEvents();
  }

  async function deleteEvent(id) {
    if (!confirm("حذف الفعالية؟")) return;
    await supabase("events", "DELETE", null, `?id=eq.${id}`);
    loadEvents();
  }

  async function saveEdit() {
    await supabase("events", "PATCH", editForm, `?id=eq.${editingItem}`);
    setEditingItem(null);
    loadEvents();
  }

  const fmt = d => new Date(d).toLocaleDateString("ar-SY", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <button onClick={onBack} style={{ background: "#f0f0f0", border: "none", borderRadius: "10px", padding: "8px 16px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", marginBottom: "16px", fontWeight: "700" }}>← رجوع</button>
      <div style={{ background: sectionColor.strong, borderRadius: "14px", padding: "16px", marginBottom: "16px", color: "#fff", textAlign: "center" }}>
        <div style={{ fontWeight: "800", fontSize: "18px" }}>🗓️ الفعاليات والمناسبات</div>
      </div>
      {canEdit && (
        <button onClick={() => setShowForm(!showForm)} style={{ width: "100%", padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginBottom: "16px" }}>
          + إضافة فعالية
        </button>
      )}
      {showForm && (
        <div style={{ background: "#fdf2e9", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #f0b27a" }}>
          <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="عنوان الفعالية *" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f0b27a", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f0b27a", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <input value={form.time} onChange={e => setForm(p => ({ ...p, time: e.target.value }))} placeholder="الوقت" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f0b27a", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <input value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} placeholder="المكان" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f0b27a", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="وصف الفعالية" rows={3} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f0b27a", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", resize: "none", boxSizing: "border-box" }} />
          <button onClick={addEvent} style={{ width: "100%", padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>حفظ</button>
        </div>
      )}
      {loading ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div>
      ) : events.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>لا توجد فعاليات قادمة</div>
      ) : (
        events.map(ev => (
          <div key={ev.id} style={{ background: "#fff", borderRadius: "14px", marginBottom: "12px", overflow: "hidden", border: "1.5px solid #f0b27a" }}>
            <div style={{ background: sectionColor.strong, padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ color: "#fff", fontWeight: "800", fontSize: "15px" }}>{ev.title}</div>
              <div style={{ display: "flex", gap: "6px" }}>
                {isSuper && (
                  <button onClick={() => { setEditingItem(ev.id); setEditForm({ title: ev.title, date: ev.date, time: ev.time, location: ev.location, description: ev.description }); }} style={{ background: "rgba(255,255,255,.2)", border: "none", borderRadius: "8px", padding: "5px 7px", cursor: "pointer" }}>
                    <Icon name="edit" size={14} color="#fff" />
                  </button>
                )}
                {canEdit && (
                  <button onClick={() => deleteEvent(ev.id)} style={{ background: "rgba(255,255,255,.2)", border: "none", borderRadius: "8px", padding: "5px 7px", cursor: "pointer" }}>
                    <Icon name="trash" size={14} color="#fff" />
                  </button>
                )}
              </div>
            </div>
            <div style={{ padding: "12px 16px" }}>
              <div style={{ fontSize: "13px", color: "#555", marginBottom: "4px" }}>📅 {fmt(ev.date)}</div>
              {ev.time && <div style={{ fontSize: "13px", color: "#555", marginBottom: "4px" }}>🕐 {ev.time}</div>}
              {ev.location && <div style={{ fontSize: "13px", color: "#555", marginBottom: "4px" }}>📍 {ev.location}</div>}
              {ev.description && <div style={{ fontSize: "13px", color: "#777", marginTop: "8px", lineHeight: "1.6" }}>{ev.description}</div>}
            </div>
          </div>
        ))
      )}
      {editingItem && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", width: "100%", maxHeight: "85vh", overflowY: "auto" }}>
            <div style={{ fontWeight: "800", fontSize: "16px", marginBottom: "14px", color: sectionColor.strong }}>✏️ تعديل الفعالية</div>
            <input value={editForm.title || ""} onChange={e => setEditForm(p => ({ ...p, title: e.target.value }))} placeholder="العنوان" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
            <input type="date" value={editForm.date || ""} onChange={e => setEditForm(p => ({ ...p, date: e.target.value }))} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
            <input value={editForm.time || ""} onChange={e => setEditForm(p => ({ ...p, time: e.target.value }))} placeholder="الوقت" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
            <input value={editForm.location || ""} onChange={e => setEditForm(p => ({ ...p, location: e.target.value }))} placeholder="المكان" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
            <textarea value={editForm.description || ""} onChange={e => setEditForm(p => ({ ...p, description: e.target.value }))} placeholder="الوصف" rows={3} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "12px", resize: "none", boxSizing: "border-box" }} />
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
