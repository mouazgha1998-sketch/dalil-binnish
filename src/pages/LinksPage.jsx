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
// ==================== LINKS PAGE ====================
export default function LinksPage({ isAdmin, adminRole, editorPerms }) {
  const sectionColor = SECTION_COLORS.links;
  const [categories,   setCategories]  = useState([]);
  const [links,        setLinks]       = useState([]);
  const [loading,      setLoading]     = useState(true);
  const [showCatForm,  setShowCatForm] = useState(false);
  const [showLinkForm, setShowLinkForm]= useState(false);
  const [catForm,      setCatForm]     = useState({ name: "", icon: "🔗" });
  const [linkForm,     setLinkForm]    = useState({ title: "", url: "", category_id: "" });
  const [expandedCat,  setExpandedCat] = useState(null);

  const canEdit = canDo("links", isAdmin, adminRole, editorPerms);
  const ICONS = ["🔗","🏛️","🏥","🚒","📚","🏫","💼","🌐","📞","⚡","🏗️","🚜","💰","📋","🕌"];

  useEffect(() => { loadAll(); }, []);

  async function loadAll() {
    setLoading(true);
    const cc = getCache("link_categories"), cl = getCache("links");
    if (cc && cl) { setCategories(cc); setLinks(cl); if (cc.length > 0) setExpandedCat(cc[0].id); setLoading(false); return; }
    const cats = await supabase("link_categories", "GET", null, "?order=id");
    const lnks = await supabase("links", "GET", null, "?order=created_at.desc");
    setCategories(cats || []); setLinks(lnks || []);
if (cats && cats.length > 0) setExpandedCat(null);
    if (cats) setCache("link_categories", cats); if (lnks) setCache("links", lnks);
    setLoading(false);
  }

  async function addCategory() {
    if (!catForm.name.trim()) return alert("اسم الفئة مطلوب!");
    const res = await supabase("link_categories", "POST", catForm);
    if (res) { setCatForm({ name: "", icon: "🔗" }); setShowCatForm(false); clearCache("link_categories"); clearCache("links"); await loadAll(); }
    else alert("حدث خطأ.");
  }

  async function deleteCategory(id) {
    if (!confirm("سيتم حذف الفئة وجميع روابطها!")) return;
    await supabase("links", "DELETE", null, `?category_id=eq.${id}`);
    await supabase("link_categories", "DELETE", null, `?id=eq.${id}`);
    clearCache("link_categories"); clearCache("links"); await loadAll();
  }

  async function addLink() {
    if (!linkForm.title.trim() || !linkForm.url.trim() || !linkForm.category_id) return alert("جميع الحقول مطلوبة!");
    let url = linkForm.url.trim();
    if (!url.startsWith("http")) url = "https://" + url;
    const res = await supabase("links", "POST", { ...linkForm, url });
    if (res) { setLinkForm({ title: "", url: "", category_id: "" }); setShowLinkForm(false); clearCache("link_categories"); clearCache("links"); await loadAll(); }
    else alert("حدث خطأ.");
  }

  async function deleteLink(id) {
    if (!confirm("حذف الرابط؟")) return;
    await supabase("links", "DELETE", null, `?id=eq.${id}`); clearCache("link_categories"); clearCache("links"); await loadAll();
  }

  if (loading) return <div style={{ textAlign: "center", padding: "60px 20px", color: "#888", fontFamily: "'Cairo', sans-serif" }}>جاري التحميل...</div>;

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      {canEdit && (
        <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
          <button onClick={() => { setShowCatForm(!showCatForm); setShowLinkForm(false); }} style={{ flex: 1, padding: "11px", background: sectionColor.gradient, color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}><Icon name="plus" size={16} /> فئة جديدة</button>
          <button onClick={() => { setShowLinkForm(!showLinkForm); setShowCatForm(false); }} style={{ flex: 1, padding: "11px", background: sectionColor.gradient, color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}><Icon name="links" size={16} /> رابط جديد</button>
        </div>
      )}
      {canEdit && showCatForm && (
        <div style={{ background: "#f5eef8", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #d7bde2" }}>
          <input placeholder="اسم الفئة" value={catForm.name} onChange={e => setCatForm(p => ({ ...p, name: e.target.value }))} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1.5px solid #d7bde2", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box" }} />
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "10px" }}>
            {ICONS.map(ic => <button key={ic} onClick={() => setCatForm(p => ({ ...p, icon: ic }))} style={{ width: "36px", height: "36px", fontSize: "18px", border: catForm.icon === ic ? `2px solid ${sectionColor.primary}` : "2px solid #ddd", borderRadius: "8px", background: catForm.icon === ic ? "#f5eef8" : "#fff", cursor: "pointer" }}>{ic}</button>)}
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button onClick={addCategory} style={{ flex: 1, padding: "11px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>إضافة</button>
            <button onClick={() => setShowCatForm(false)} style={{ flex: 1, padding: "11px", background: "#f0f0f0", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
          </div>
        </div>
      )}
      {canEdit && showLinkForm && (
        <div style={{ background: "#fdedec", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #f1948a" }}>
          <select value={linkForm.category_id} onChange={e => setLinkForm(p => ({ ...p, category_id: e.target.value }))} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1.5px solid #f1948a", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box" }}>
            <option value="">-- اختر الفئة --</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
          </select>
          <input placeholder="عنوان الرابط" value={linkForm.title} onChange={e => setLinkForm(p => ({ ...p, title: e.target.value }))} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1.5px solid #f1948a", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box" }} />
          <input placeholder="الرابط" value={linkForm.url} onChange={e => setLinkForm(p => ({ ...p, url: e.target.value }))} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1.5px solid #f1948a", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box", direction: "ltr" }} />
          <div style={{ display: "flex", gap: "8px" }}>
            <button onClick={addLink} style={{ flex: 1, padding: "11px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>إضافة</button>
            <button onClick={() => setShowLinkForm(false)} style={{ flex: 1, padding: "11px", background: "#f0f0f0", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
          </div>
        </div>
      )}
      {categories.length === 0 && <div style={{ textAlign: "center", padding: "60px 20px", color: "#aaa" }}><div style={{ fontSize: "48px", marginBottom: "12px" }}>🔗</div><div style={{ fontWeight: "700" }}>لا توجد روابط بعد</div></div>}
      {categories.map(cat => {
        const catLinks = links.filter(l => String(l.category_id) === String(cat.id));
        const isOpen   = expandedCat === cat.id;
        return (
          <div key={cat.id} style={{ marginBottom: "12px", borderRadius: "14px", overflow: "hidden", border: "1.5px solid #e8e8e8", background: "#fff", boxShadow: "0 2px 8px rgba(0,0,0,.06)" }}>
            <div onClick={() => setExpandedCat(isOpen ? null : cat.id)} style={{ display: "flex", alignItems: "center", padding: "14px 16px", cursor: "pointer", background: isOpen ? sectionColor.gradient : "#f8f8f8" }}>
              <span style={{ fontSize: "22px", marginLeft: "10px" }}>{cat.icon}</span>
              <span style={{ flex: 1, fontWeight: "700", fontSize: "15px", color: isOpen ? "#fff" : "#333" }}>{cat.name}</span>
              <span style={{ fontSize: "12px", color: isOpen ? "rgba(255,255,255,.7)" : "#aaa", marginLeft: "8px" }}>{catLinks.length} رابط</span>
              <Icon name={isOpen ? "chevronUp" : "chevronDown"} size={18} color={isOpen ? "#fff" : "#999"} />
              {canEdit && <button onClick={e => { e.stopPropagation(); deleteCategory(cat.id); }} style={{ marginRight: "8px", background: "rgba(255,255,255,.2)", border: "none", borderRadius: "6px", padding: "4px 6px", cursor: "pointer" }}><Icon name="trash" size={14} color={isOpen ? "#fff" : "#e74c3c"} /></button>}
            </div>
            {isOpen && (
              <div style={{ padding: "8px" }}>
                {catLinks.length === 0 && <div style={{ textAlign: "center", padding: "16px", color: "#bbb", fontSize: "13px" }}>لا توجد روابط في هذه الفئة</div>}
                {catLinks.map(link => (
                  <div key={link.id} style={{ display: "flex", alignItems: "center", padding: "10px 12px", borderRadius: "10px", marginBottom: "6px", background: "#fafafa", border: "1px solid #f0f0f0" }}>
                    <a href={link.url} target="_blank" rel="noopener noreferrer" style={{ flex: 1, color: sectionColor.strong, fontWeight: "600", fontSize: "14px", textDecoration: "none" }}>🔗 {link.title}</a>
                    {canEdit && <button onClick={() => deleteLink(link.id)} style={{ background: "none", border: "none", cursor: "pointer", padding: "4px" }}><Icon name="trash" size={15} color="#e74c3c" /></button>}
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

