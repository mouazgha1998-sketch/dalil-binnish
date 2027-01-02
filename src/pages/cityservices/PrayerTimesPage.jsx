/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import Icon from "@/components/common/Icon";
import { SECTION_COLORS } from "@/config/sectionColors";

export default function PrayerTimesPage({ isAdmin, adminRole, onBack }) {
  const sectionColor = SECTION_COLORS.prayer;
  const [times, setTimes] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showDuas, setShowDuas] = useState(false);

  useEffect(() => {
    fetch("https://api.aladhan.com/v1/timingsByCity?city=Idlib&country=Syria&method=3&school=1")
      .then(r => r.json())
      .then(d => {
        setTimes(d.data.timings);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const prayers = [
    { name: "الفجر", key: "Fajr", icon: "🌙" },
    { name: "الشروق", key: "Sunrise", icon: "🌅" },
    { name: "الظهر", key: "Dhuhr", icon: "☀️" },
    { name: "العصر", key: "Asr", icon: "🌤️" },
    { name: "المغرب", key: "Maghrib", icon: "🌇" },
    { name: "العشاء", key: "Isha", icon: "🌃" },
  ];

  if (showDuas) return <DuasPage isAdmin={isAdmin} adminRole={adminRole} onBack={() => setShowDuas(false)} />;

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <button onClick={onBack} style={{ background: "#f0f0f0", border: "none", borderRadius: "10px", padding: "8px 16px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", marginBottom: "16px", fontWeight: "700" }}>← رجوع</button>
      <div style={{ background: sectionColor.gradient, borderRadius: "14px", padding: "16px", marginBottom: "16px", color: "#fff", textAlign: "center" }}>
        <div style={{ fontSize: "13px", opacity: .8 }}>{new Date().toLocaleDateString("ar-SY", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</div>
        <div style={{ fontWeight: "800", fontSize: "18px", marginTop: "4px" }}>🕌 أوقات الصلاة - بنش</div>
      </div>
      {loading ? <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div> :
        !times ? <div style={{ textAlign: "center", padding: "40px", color: "#e74c3c" }}>تعذر تحميل الأوقات، تحقق من الاتصال</div> :
        prayers.map(p => (
          <div key={p.key} style={{ background: "#fff", borderRadius: "12px", padding: "14px 16px", marginBottom: "10px", display: "flex", alignItems: "center", justifyContent: "space-between", border: "1.5px solid #f0f0f0", boxShadow: "0 2px 8px rgba(0,0,0,.05)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <span style={{ fontSize: "24px" }}>{p.icon}</span>
              <span style={{ fontWeight: "700", fontSize: "15px", color: "#2c3e50" }}>{p.name}</span>
            </div>
            <span style={{ fontWeight: "800", fontSize: "18px", color: sectionColor.strong, direction: "ltr" }}>{times[p.key]}</span>
          </div>
        ))
      }
      <button onClick={() => setShowDuas(true)} style={{ width: "100%", marginTop: "16px", padding: "14px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "14px", fontFamily: "'Cairo', sans-serif", fontSize: "15px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", boxShadow: `0 4px 15px ${sectionColor.strong}55` }}>
        <span style={{ fontSize: "22px" }}>🤲</span> أدعية
      </button>
    </div>
  );
}

function DuasPage({ isAdmin, adminRole, onBack }) {
  const sectionColor = SECTION_COLORS.prayer;
  const [duas, setDuas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", text: "", source: "" });
  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [expanded, setExpanded] = useState(null);

  const isSuper = adminRole === "super";

  useEffect(() => { loadDuas(); }, []);

  async function loadDuas() {
    setLoading(true);
    const data = await supabase("duas", "GET", null, "?order=created_at.asc");
    setDuas(data || []);
    setLoading(false);
  }

  async function addDua() {
    if (!form.title.trim() || !form.text.trim()) return alert("العنوان والنص مطلوبان!");
    await supabase("duas", "POST", form);
    setForm({ title: "", text: "", source: "" });
    setShowForm(false);
    loadDuas();
  }

  async function deleteDua(id) {
    if (!confirm("حذف الدعاء؟")) return;
    await supabase("duas", "DELETE", null, `?id=eq.${id}`);
    loadDuas();
  }

  async function saveEdit() {
    await supabase("duas", "PATCH", editForm, `?id=eq.${editingItem}`);
    setEditingItem(null);
    loadDuas();
  }

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <button onClick={onBack} style={{ background: "#f0f0f0", border: "none", borderRadius: "10px", padding: "8px 16px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", marginBottom: "16px", fontWeight: "700" }}>← رجوع</button>
      <div style={{ background: sectionColor.gradient, borderRadius: "14px", padding: "16px", marginBottom: "16px", color: "#fff", textAlign: "center" }}>
        <div style={{ fontSize: "32px", marginBottom: "4px" }}>🤲</div>
        <div style={{ fontWeight: "800", fontSize: "18px" }}>الأدعية</div>
        <div style={{ fontSize: "12px", opacity: .8, marginTop: "4px" }}>ادعُ الله وهو يستجيب</div>
      </div>
      {isAdmin && (
        <button onClick={() => setShowForm(!showForm)} style={{ width: "100%", padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginBottom: "16px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
          <Icon name="plus" size={18} /> {showForm ? "إلغاء" : "إضافة دعاء جديد"}
        </button>
      )}
      {showForm && (
        <div style={{ background: "#eafaf1", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #a9dfbf" }}>
          <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="عنوان الدعاء *" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #a9dfbf", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <textarea value={form.text} onChange={e => setForm(p => ({ ...p, text: e.target.value }))} placeholder="نص الدعاء *" rows={5} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #a9dfbf", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", resize: "vertical", boxSizing: "border-box", fontSize: "15px", lineHeight: "1.9" }} />
          <input value={form.source} onChange={e => setForm(p => ({ ...p, source: e.target.value }))} placeholder="المصدر (مثال: رواه البخاري)" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #a9dfbf", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box" }} />
          <button onClick={addDua} style={{ width: "100%", padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>حفظ الدعاء</button>
        </div>
      )}
      {loading ? <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div> :
        duas.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>
            <div style={{ fontSize: "48px", marginBottom: "12px" }}>🤲</div>
            <div style={{ fontWeight: "700" }}>لا توجد أدعية بعد</div>
            {isAdmin && <div style={{ fontSize: "13px", marginTop: "6px" }}>ابدأ بإضافة أدعية</div>}
          </div>
        ) :
        duas.map(dua => (
          <div key={dua.id} style={{ background: "#fff", borderRadius: "14px", marginBottom: "12px", border: "1.5px solid #a9dfbf22", overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,.06)" }}>
            <div style={{ background: sectionColor.strong, padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }}
              onClick={() => setExpanded(expanded === dua.id ? null : dua.id)}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "18px" }}>🤲</span>
                <span style={{ color: "#fff", fontWeight: "700", fontSize: "14px" }}>{dua.title}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                {isSuper && <>
                  <button onClick={e => { e.stopPropagation(); setEditingItem(dua.id); setEditForm({ title: dua.title, text: dua.text, source: dua.source }); }} style={{ background: "rgba(255,255,255,.2)", border: "none", borderRadius: "6px", padding: "4px 6px", cursor: "pointer" }}><Icon name="edit" size={13} color="#fff" /></button>
                  <button onClick={e => { e.stopPropagation(); deleteDua(dua.id); }} style={{ background: "rgba(255,255,255,.2)", border: "none", borderRadius: "6px", padding: "4px 6px", cursor: "pointer" }}><Icon name="trash" size={13} color="#fff" /></button>
                </>}
                <Icon name={expanded === dua.id ? "chevronUp" : "chevronDown"} size={16} color="#fff" />
              </div>
            </div>
            {expanded === dua.id && (
              <div style={{ padding: "16px" }}>
                <div style={{ fontSize: "17px", color: "#2c3e50", lineHeight: "2.2", fontFamily: "'Cairo', sans-serif", textAlign: "right", marginBottom: "12px", background: "#f8fdf8", padding: "16px", borderRadius: "10px", border: "1px solid #a9dfbf44" }}>{dua.text}</div>
                {dua.source && <div style={{ fontSize: "12px", color: "#888", textAlign: "left", marginBottom: "10px" }}>— {dua.source}</div>}
                <button onClick={() => { navigator.clipboard.writeText(dua.text); alert("تم نسخ الدعاء!"); }}
                  style={{ background: "#eafaf1", border: "1.5px solid #a9dfbf", borderRadius: "8px", padding: "8px 14px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "700", color: sectionColor.strong }}>📋 نسخ الدعاء</button>
              </div>
            )}
          </div>
        ))
      }
      {editingItem && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", width: "100%", maxHeight: "85vh", overflowY: "auto" }}>
            <div style={{ fontWeight: "800", fontSize: "16px", marginBottom: "14px", color: sectionColor.strong }}>✏️ تعديل الدعاء</div>
            <input value={editForm.title || ""} onChange={e => setEditForm(p => ({ ...p, title: e.target.value }))} placeholder="العنوان" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
            <textarea value={editForm.text || ""} onChange={e => setEditForm(p => ({ ...p, text: e.target.value }))} placeholder="نص الدعاء" rows={5} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", resize: "vertical", boxSizing: "border-box", fontSize: "15px" }} />
            <input value={editForm.source || ""} onChange={e => setEditForm(p => ({ ...p, source: e.target.value }))} placeholder="المصدر" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "12px", boxSizing: "border-box" }} />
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

