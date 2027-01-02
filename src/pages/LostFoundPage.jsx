import React, { useEffect, useRef, useState } from "react";
import { SITE_URL } from "@/config/constants";
import { supabase } from "@/lib/supabase";
import { getCache, setCache, clearCache } from "@/lib/cache";
import { getErrorMessage } from "@/lib/errors";
import { canDo } from "@/lib/auth";
import { savePendingRequest } from "@/lib/pendingRequests";
import { relativeTime } from "@/lib/date";
import Icon from "@/components/common/Icon";
import { SECTION_COLORS } from "@/config/sectionColors";
// ==================== LOST & FOUND PAGE ====================
export default function LostFoundPage({ isAdmin, adminRole, editorPerms }) {
  const sectionColor = SECTION_COLORS.lost;
  const [items,      setItems]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [showForm,   setShowForm]   = useState(false);
  const [form,       setForm]       = useState({ title: "", description: "", image_url: "", phone: "", type: "lost" });
  const [tab,        setTab]        = useState("approved");
  const [typeFilter, setTypeFilter] = useState("all");

  const canEdit = canDo("lost", isAdmin, adminRole, editorPerms);

  useEffect(() => { loadItems(); }, []);

  async function loadItems() {
    setLoading(true);
    const cached = getCache("lost_found");
    if (cached) { setItems(cached); setLoading(false); return; }
    const data = await supabase("lost_found", "GET", null, "?order=created_at.desc");
    setItems(data || []); if (data) setCache("lost_found", data); setLoading(false);
  }

  async function submitItem() {
    if (!form.title.trim() || !form.phone.trim()) return alert("العنوان ورقم التواصل مطلوبان!");
    await supabase("lost_found", "POST", { ...form, status: "pending" });
    setForm({ title: "", description: "", image_url: "", phone: "", type: "lost" }); setShowForm(false);
    loadItems(); alert("تم إرسال طلبك! سيظهر بعد مراجعة الإدارة.");
  }

  async function updateStatus(id, status) {
    await supabase("lost_found", "PATCH", { status }, `?id=eq.${id}`); clearCache("lost_found"); loadItems();
  }

  async function deleteItem(id) {
    if (!confirm("حذف؟")) return;
    await supabase("lost_found", "DELETE", null, `?id=eq.${id}`); clearCache("lost_found"); loadItems();
  }

  const approved  = items.filter(i => i.status === "approved");
  const pending   = items.filter(i => i.status === "pending");
  const displayed = (isAdmin ? (tab === "approved" ? approved : pending) : approved).filter(i => typeFilter === "all" || i.type === typeFilter);

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <button onClick={() => setShowForm(!showForm)} style={{ width: "100%", padding: "12px", background: sectionColor.gradient, color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginBottom: "16px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
        <Icon name="plus" size={18} /> {showForm ? "إلغاء" : "أضف مفقود أو موجود"}
      </button>
      {showForm && (
        <div style={{ background: "#fdf2e9", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #f0b27a" }}>
          <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
            {[{ v: "lost", l: "🔍 مفقود" }, { v: "found", l: "✅ موجود" }].map(t => (
              <button key={t.v} onClick={() => setForm(p => ({ ...p, type: t.v }))} style={{ flex: 1, padding: "10px", borderRadius: "8px", border: "none", cursor: "pointer", background: form.type === t.v ? sectionColor.strong : "#f0f0f0", color: form.type === t.v ? "#fff" : "#555", fontFamily: "'Cairo', sans-serif", fontWeight: "700", fontSize: "13px" }}>{t.l}</button>
            ))}
          </div>
          <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="اسم أو وصف مختصر *" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f0b27a", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="تفاصيل إضافية" rows={3} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f0b27a", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", resize: "none", boxSizing: "border-box" }} />
          <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="رقم التواصل *" type="tel" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f0b27a", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <input value={form.image_url} onChange={e => setForm(p => ({ ...p, image_url: e.target.value }))} placeholder="رابط الصورة (اختياري)" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f0b27a", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box" }} />
          <button onClick={submitItem} style={{ width: "100%", padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>إرسال</button>
        </div>
      )}
      {isAdmin && (
        <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
          {[{ id: "approved", label: "المنشورة" }, { id: "pending", label: `انتظار (${pending.length})` }].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{ flex: 1, padding: "10px", borderRadius: "10px", border: "none", cursor: "pointer", background: tab === t.id ? sectionColor.strong : "#f0f0f0", color: tab === t.id ? "#fff" : "#555", fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "700" }}>{t.label}</button>
          ))}
        </div>
      )}
      <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
        {[{ v: "all", l: "الكل" }, { v: "lost", l: "🔍 مفقود" }, { v: "found", l: "✅ موجود" }].map(t => (
          <button key={t.v} onClick={() => setTypeFilter(t.v)} style={{ flex: 1, padding: "8px", borderRadius: "8px", border: "none", cursor: "pointer", background: typeFilter === t.v ? sectionColor.strong : "#f0f0f0", color: typeFilter === t.v ? "#fff" : "#555", fontFamily: "'Cairo', sans-serif", fontSize: "12px", fontWeight: "700" }}>{t.l}</button>
        ))}
      </div>
      {loading ? <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div> :
        displayed.length === 0 ? <div style={{ textAlign: "center", padding: "40px", color: "#aaa" }}> لا توجد سجلات</div> :
        displayed.map(item => (
          <div key={item.id} style={{ background: "#fff", borderRadius: "14px", marginBottom: "12px", overflow: "hidden", border: `2px solid ${item.type === "lost" ? "#f0b27a" : "#a9dfbf"}` }}>
            {item.image_url && <img src={item.image_url} alt={item.title} style={{ width: "100%", height: "150px", objectFit: "cover" }} onError={e => e.target.style.display = "none"} />}
            <div style={{ padding: "14px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                <span style={{ background: item.type === "lost" ? "#fdf2e9" : "#eafaf1", color: item.type === "lost" ? "#d35400" : "#27ae60", border: `1.5px solid ${item.type === "lost" ? "#f0b27a" : "#a9dfbf"}`, borderRadius: "20px", padding: "2px 10px", fontSize: "11px", fontWeight: "700" }}>{item.type === "lost" ? "🔍 مفقود" : "✅ موجود"}</span>
                <span style={{ fontWeight: "800", fontSize: "14px", color: "#2c3e50" }}>{item.title}</span>
              </div>
              {item.description && <div style={{ fontSize: "13px", color: "#666", lineHeight: "1.6", marginBottom: "10px" }}>{item.description}</div>}
              <div style={{ fontSize: "11px", color: "#aaa", marginBottom: "10px" }}>🕐 {new Date(item.created_at).toLocaleDateString("ar-SY", { year: "numeric", month: "long", day: "numeric" })}</div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <a href={`tel:${item.phone}`} style={{ display: "flex", alignItems: "center", gap: "6px", background: item.type === "lost" ? "#fdf2e9" : "#eafaf1", border: `1.5px solid ${item.type === "lost" ? "#f0b27a" : "#a9dfbf"}`, borderRadius: "8px", padding: "8px 12px", color: item.type === "lost" ? "#d35400" : "#27ae60", textDecoration: "none", fontSize: "13px", fontWeight: "700", fontFamily: "'Cairo', sans-serif" }}>
                  <Icon name="phone" size={14} color={item.type === "lost" ? "#65432c" : "#27ae60"} /> {item.phone}
                </a>
                <div style={{ display: "flex", gap: "6px" }}>
                  {canEdit && item.status === "pending" && <button onClick={() => updateStatus(item.id, "approved")} style={{ background: "#27ae60", color: "#fff", border: "none", borderRadius: "8px", padding: "8px 12px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", fontSize: "12px", fontWeight: "700" }}>✅ موافقة</button>}
                  {canEdit && <button onClick={() => deleteItem(item.id)} style={{ background: "#fdedec", border: "none", borderRadius: "8px", padding: "8px", cursor: "pointer" }}><Icon name="trash" size={14} color="#c0392b" /></button>}
                </div>
              </div>
            </div>
          </div>
        ))
      }
    </div>
  );
}

