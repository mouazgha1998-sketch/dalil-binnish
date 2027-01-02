import React, { useEffect, useRef, useState } from "react";
import { SITE_URL } from "@/config/constants";
import { supabase } from "@/lib/supabase";
import { getCache, setCache, clearCache } from "@/lib/cache";
import { getErrorMessage } from "@/lib/errors";
import { canDo } from "@/lib/auth";
import { savePendingRequest } from "@/lib/pendingRequests";
import { relativeTime } from "@/lib/date";
import Icon from "@/components/common/Icon";
import DriverLikeButton from "@/pages/DriverLikeButton";
import { SECTION_COLORS } from "@/config/sectionColors";
export default function TransportPage({ isAdmin, adminRole, editorPerms }) {
  const sectionColor = SECTION_COLORS.transport;
  const [categories,    setCategories]   = useState([]);
  const [drivers,       setDrivers]      = useState([]);
  const [loading,       setLoading]      = useState(true);
  const [showCatForm,   setShowCatForm]  = useState(false);
  const [showDrvForm,   setShowDrvForm]  = useState(false);
  const [catForm,       setCatForm]      = useState({ name: "", icon: "🚗", sort_order: 0 });
  const [driverForm,    setDriverForm]   = useState({ name: "", phone: "", image_url: "", category_id: "" });
  const [expandedCat,   setExpandedCat]  = useState(null);

  const canEdit = canDo("transport", isAdmin, adminRole, editorPerms);
  const ICONS   = ["🚗","🚐","🛻","🚌","🏍️","🚜","🚛","🚑","🔧","📦"];

  useEffect(() => { loadAll(); }, []);

  async function loadAll() {
  setLoading(true);
 

  const cats = await supabase("transport_categories", "GET", null, "?order=sort_order.asc,id.asc");
  const drvs = await supabase("transport_drivers", "GET", null, "?order=created_at.desc");
  const likesData = await supabase("driver_likes", "GET", null, "");

  setCategories(cats || []);

  if (drvs) {
    const drvsWithLikes = drvs.map(d => ({
      ...d,
      likes_count: likesData 
        ? likesData.filter(l => l.driver_id === String(d.id)).length 
        : 0
    }));
    drvsWithLikes.sort((a, b) => b.likes_count - a.likes_count);
    setDrivers(drvsWithLikes);
  }

if (cats && cats.length > 0) setExpandedCat(null);
  setLoading(false);
}

  async function addCategory() {
    if (!catForm.name.trim()) return alert("اسم الفئة مطلوب!");
    const res = await supabase("transport_categories", "POST", catForm);
    if (res) { setCatForm({ name: "", icon: "🚗", sort_order: 0 }); setShowCatForm(false); clearCache("transport_categories"); clearCache("transport_drivers"); await loadAll(); }
    else alert("حدث خطأ.");
  }

  async function deleteCategory(id) {
    if (!confirm("سيتم حذف الفئة وجميع سائقيها!")) return;
    await supabase("transport_drivers",    "DELETE", null, `?category_id=eq.${id}`);
    await supabase("transport_categories", "DELETE", null, `?id=eq.${id}`);
    clearCache("transport_categories"); clearCache("transport_drivers"); await loadAll();
  }

  async function addDriver() {
    if (!driverForm.name.trim() || !driverForm.phone.trim() || !driverForm.category_id) return alert("الاسم والهاتف والفئة مطلوبة!");
    const res = await supabase("transport_drivers", "POST", driverForm);
    if (res) { setDriverForm({ name: "", phone: "", image_url: "", category_id: "" }); setShowDrvForm(false); clearCache("transport_categories"); clearCache("transport_drivers"); await loadAll(); }
    else alert("حدث خطأ.");
  }

  async function deleteDriver(id) {
    if (!confirm("حذف السائق؟")) return;
    await supabase("transport_drivers", "DELETE", null, `?id=eq.${id}`); clearCache("transport_categories"); clearCache("transport_drivers"); await loadAll();
  }

  if (loading) return <div style={{ textAlign: "center", padding: "60px", color: "#888", fontFamily: "'Cairo', sans-serif" }}>جاري التحميل...</div>;

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      {canEdit && (
        <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
          <button onClick={() => { setShowCatForm(!showCatForm); setShowDrvForm(false); }} style={{ flex: 1, padding: "11px", background: sectionColor.gradient, color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}><Icon name="plus" size={16} /> فئة جديدة</button>
          <button onClick={() => { setShowDrvForm(!showDrvForm); setShowCatForm(false); }} style={{ flex: 1, padding: "11px", background: sectionColor.gradient, color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}><Icon name="plus" size={16} /> سائق جديد</button>
        </div>
      )}
      {canEdit && showCatForm && (
        <div style={{ background: "#eaf2ff", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #aed6f1" }}>
          <input placeholder="اسم الفئة" value={catForm.name} onChange={e => setCatForm(p => ({ ...p, name: e.target.value }))} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1.5px solid #aed6f1", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box" }} />
          <input placeholder="الترتيب" type="number" value={catForm.sort_order} onChange={e => setCatForm(p => ({ ...p, sort_order: parseInt(e.target.value) || 0 }))} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1.5px solid #aed6f1", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box" }} />
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "10px" }}>
            {ICONS.map(ic => <button key={ic} onClick={() => setCatForm(p => ({ ...p, icon: ic }))} style={{ width: "38px", height: "38px", fontSize: "20px", border: catForm.icon === ic ? `2px solid ${sectionColor.primary}` : "2px solid #ddd", borderRadius: "8px", background: catForm.icon === ic ? "#d6eaf8" : "#fff", cursor: "pointer" }}>{ic}</button>)}
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button onClick={addCategory} style={{ flex: 1, padding: "11px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>إضافة</button>
            <button onClick={() => setShowCatForm(false)} style={{ flex: 1, padding: "11px", background: "#f0f0f0", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
          </div>
        </div>
      )}
      {canEdit && showDrvForm && (
        <div style={{ background: "#fdedec", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #f1948a" }}>
          <select value={driverForm.category_id} onChange={e => setDriverForm(p => ({ ...p, category_id: e.target.value }))} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1.5px solid #f1948a", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box" }}>
            <option value="">-- اختر الفئة --</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
          </select>
          <input placeholder="الاسم" value={driverForm.name} onChange={e => setDriverForm(p => ({ ...p, name: e.target.value }))} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1.5px solid #f1948a", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box" }} />
          <input placeholder="رقم الهاتف" value={driverForm.phone} onChange={e => setDriverForm(p => ({ ...p, phone: e.target.value }))} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1.5px solid #f1948a", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box", direction: "ltr" }} />
          <input placeholder="رابط صورة (اختياري)" value={driverForm.image_url} onChange={e => setDriverForm(p => ({ ...p, image_url: e.target.value }))} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1.5px solid #f1948a", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box" }} />
          <div style={{ display: "flex", gap: "8px" }}>
            <button onClick={addDriver} style={{ flex: 1, padding: "11px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>إضافة</button>
            <button onClick={() => setShowDrvForm(false)} style={{ flex: 1, padding: "11px", background: "#f0f0f0", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
          </div>
        </div>
      )}
      {categories.length === 0 && <div style={{ textAlign: "center", padding: "60px 20px", color: "#aaa" }}><div style={{ fontSize: "48px", marginBottom: "12px" }}>🚗</div><div style={{ fontWeight: "700" }}>لا توجد فئات بعد</div></div>}
      {categories.map(cat => {
        const catDrivers = drivers
  .filter(d => String(d.category_id) === String(cat.id))
  .sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0));
        const isOpen     = expandedCat === cat.id;
        return (
          <div key={cat.id} style={{ marginBottom: "14px", borderRadius: "16px", overflow: "hidden", border: "1.5px solid #e8e8e8", background: "#fff", boxShadow: "0 2px 10px rgba(0,0,0,.07)" }}>
            <div onClick={() => setExpandedCat(isOpen ? null : cat.id)} style={{ display: "flex", alignItems: "center", padding: "14px 16px", cursor: "pointer", background: isOpen ? sectionColor.gradient : "#f8f8f8" }}>
              <span style={{ fontSize: "24px", marginLeft: "10px" }}>{cat.icon}</span>
              <span style={{ flex: 1, fontWeight: "800", fontSize: "15px", color: isOpen ? "#fff" : "#333" }}>{cat.name}</span>
              <span style={{ fontSize: "12px", color: isOpen ? "rgba(255,255,255,.7)" : "#aaa", marginLeft: "8px" }}>{catDrivers.length} سائق</span>
              <Icon name={isOpen ? "chevronUp" : "chevronDown"} size={18} color={isOpen ? "#fff" : "#999"} />
              {canEdit && <button onClick={e => { e.stopPropagation(); deleteCategory(cat.id); }} style={{ marginRight: "8px", background: "rgba(255,255,255,.2)", border: "none", borderRadius: "6px", padding: "4px 6px", cursor: "pointer" }}><Icon name="trash" size={14} color={isOpen ? "#fff" : "#e74c3c"} /></button>}
            </div>
            {isOpen && (
              <div style={{ padding: "12px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                {catDrivers.length === 0 && <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "20px", color: "#bbb", fontSize: "13px" }}>لا يوجد سائقون في هذه الفئة</div>}
                {catDrivers.map(driver => (
                  <div key={driver.id} style={{ borderRadius: "12px", border: "1.5px solid #f0f0f0", overflow: "hidden", background: "#fafafa", position: "relative" }}>
                    {driver.image_url ? <img src={driver.image_url} alt={driver.name} style={{ width: "100%", height: "100px", objectFit: "cover" }} onError={e => e.target.style.display = "none"} /> :
                      <div style={{ width: "100%", height: "100px", background: "linear-gradient(135deg,#2c3e50,#1a2634)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "40px" }}>{cat.icon}</div>}
                    <div style={{ padding: "8px" }}>
                      <div style={{ fontWeight: "700", fontSize: "13px", color: "#2c3e50", marginBottom: "6px" }}>{driver.name}</div>
                      <a href={`tel:${driver.phone}`} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", padding: "7px", background: "linear-gradient(135deg,#27ae60,#1e8449)", color: "#fff", borderRadius: "8px", textDecoration: "none", fontSize: "12px", fontWeight: "700", fontFamily: "'Cairo', sans-serif" }}>
                        <Icon name="phone" size={13} color="#fff" /> {driver.phone}
                      </a>
                    </div>
                    <DriverLikeButton driverId={driver.id} />
                    {canEdit && <button onClick={() => deleteDriver(driver.id)} style={{ position: "absolute", top: "6px", left: "6px", background: "rgba(231,76,60,.9)", border: "none", borderRadius: "6px", padding: "4px 6px", cursor: "pointer" }}><Icon name="trash" size={13} color="#fff" /></button>}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

