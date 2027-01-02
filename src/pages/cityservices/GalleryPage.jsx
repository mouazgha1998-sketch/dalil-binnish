import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { canDo } from "@/lib/auth";
import Icon from "@/components/common/Icon";
import { SECTION_COLORS } from "@/config/sectionColors";

export default function GalleryPage({ isAdmin, adminRole, editorPerms, onBack }) {
  const sectionColor = SECTION_COLORS.gallery;
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", image_url: "" });
  const [selected, setSelected] = useState(null);

  const canEdit = canDo("gallery", isAdmin, adminRole, editorPerms);

  useEffect(() => {
    loadPhotos();
  }, []);

  async function loadPhotos() {
    setLoading(true);
    const data = await supabase("gallery", "GET", null, "?order=created_at.desc");
    setPhotos(data || []);
    setLoading(false);
  }

  async function addPhoto() {
    if (!form.image_url.trim()) return alert("رابط الصورة مطلوب!");
    await supabase("gallery", "POST", form);
    setForm({ title: "", image_url: "" });
    setShowForm(false);
    loadPhotos();
  }

  async function deletePhoto(id) {
    if (!confirm("حذف الصورة؟")) return;
    await supabase("gallery", "DELETE", null, `?id=eq.${id}`);
    loadPhotos();
  }

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <button onClick={onBack} style={{ background: "#f0f0f0", border: "none", borderRadius: "10px", padding: "8px 16px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", marginBottom: "16px", fontWeight: "700" }}>← رجوع</button>
      <div style={{ background: sectionColor.strong, borderRadius: "14px", padding: "16px", marginBottom: "16px", color: "#fff", textAlign: "center" }}>
        <div style={{ fontWeight: "800", fontSize: "18px" }}>📸 معرض صور بنش</div>
      </div>
      {canEdit && (
        <button onClick={() => setShowForm(!showForm)} style={{ width: "100%", padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginBottom: "16px" }}>
          + إضافة صورة
        </button>
      )}
      {showForm && (
        <div style={{ background: "#fdedec", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #f1948a" }}>
          <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="عنوان الصورة" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f1948a", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <input value={form.image_url} onChange={e => setForm(p => ({ ...p, image_url: e.target.value }))} placeholder="رابط الصورة *" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f1948a", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box" }} />
          <button onClick={addPhoto} style={{ width: "100%", padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>حفظ</button>
        </div>
      )}
      {loading ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div>
      ) : photos.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>لا توجد صور بعد</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
          {photos.map((p) => (
            <div key={p.id} style={{ borderRadius: "12px", overflow: "hidden", position: "relative", cursor: "pointer" }} onClick={() => setSelected(p)}>
              <img src={p.image_url} alt={p.title} style={{ width: "100%", height: "130px", objectFit: "cover" }} onError={(e) => (e.target.style.display = "none")} />
              {p.title && <div style={{ position: "absolute", bottom: 0, right: 0, left: 0, background: "linear-gradient(transparent,rgba(0,0,0,.7))", padding: "8px", color: "#fff", fontSize: "11px", fontWeight: "700" }}>{p.title}</div>}
              {canEdit && (
                <button onClick={(e) => { e.stopPropagation(); deletePhoto(p.id); }} style={{ position: "absolute", top: "6px", left: "6px", background: "rgba(231,76,60,.9)", border: "none", borderRadius: "6px", padding: "4px 6px", cursor: "pointer" }}>
                  <Icon name="trash" size={13} color="#fff" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {selected && (
        <div onClick={() => setSelected(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.9)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: "400px" }}>
            <img src={selected.image_url} alt={selected.title} style={{ width: "100%", borderRadius: "14px", maxHeight: "70vh", objectFit: "contain" }} />
            {selected.title && <div style={{ color: "#fff", textAlign: "center", marginTop: "12px", fontWeight: "700", fontSize: "15px" }}>{selected.title}</div>}
            <button onClick={() => setSelected(null)} style={{ width: "100%", marginTop: "12px", padding: "12px", background: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>إغلاق</button>
          </div>
        </div>
      )}
    </div>
  );
}
