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
// ==================== ADS PAGE ====================
export default function AdsPage({ isAdmin, adminRole, editorPerms }) {
  const sectionColor = SECTION_COLORS.ads;
  const [ads,          setAds]         = useState([]);
  const [loading,      setLoading]     = useState(true);
  const [showForm,     setShowForm]    = useState(false);
  const [form,         setForm]        = useState({ title: "", description: "", image_url: "", phone: "" });
  const [tab,          setTab]         = useState("approved");
  const [selectedAd,   setSelectedAd]  = useState(null);
  const [editingItem,  setEditingItem]  = useState(null);
  const [editForm,     setEditForm]    = useState({});

  const canEdit = canDo("ads", isAdmin, adminRole, editorPerms);
  const isSuper = adminRole === "super";

  useEffect(() => { loadAds(); }, []);

  async function loadAds() {
    setLoading(true);
    const cached = getCache("ads");
    if (cached) {
      setAds(cached);
      if (isAdmin && cached.filter(a => a.status === "pending").length > 0) setTab("pending");
      setLoading(false); return;
    }
    const data = await supabase("ads", "GET", null, "?order=created_at.desc");
    const loaded = data || []; setAds(loaded); if (data) setCache("ads", loaded);
    if (isAdmin && loaded.filter(a => a.status === "pending").length > 0) setTab("pending");
    setLoading(false);
  }

  async function submitAd() {
    if (!form.title.trim() || !form.phone.trim()) return alert("العنوان ورقم التواصل مطلوبان!");
    const res = await supabase("ads", "POST", { ...form, status: "pending" });
    if (res) { setForm({ title: "", description: "", image_url: "", phone: "" }); setShowForm(false); await loadAds(); alert("تم إرسال إعلانك! سيظهر بعد مراجعة الإدارة ✅"); }
    else alert("حدث خطأ في الإرسال.");
  }

  async function updateStatus(id, status) {
    await supabase("ads", "PATCH", { status }, `?id=eq.${id}`); clearCache("ads"); loadAds();
  }

  async function deleteAd(id) {
    if (!confirm("حذف الإعلان؟")) return;
    await supabase("ads", "DELETE", null, `?id=eq.${id}`); clearCache("ads"); loadAds();
  }

  async function saveEdit() {
    await supabase("ads", "PATCH", editForm, `?id=eq.${editingItem}`);
    setEditingItem(null); clearCache("ads"); loadAds();
  }

  const approved = ads.filter(a => a.status === "approved");
  const pending  = ads.filter(a => a.status === "pending");
  const displayed = isAdmin ? (tab === "approved" ? approved : pending) : approved;

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <button onClick={() => setShowForm(!showForm)} style={{ width: "100%", padding: "12px", background: sectionColor.gradient, color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginBottom: "16px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
        <Icon name="plus" size={18} /> {showForm ? "إلغاء" : "أضف إعلانك مجاناً"}
      </button>
      {showForm && (
        <div style={{ background: "#eafaf1", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #a9dfbf" }}>
          <div style={{ fontSize: "12px", color: "#888", marginBottom: "12px", textAlign: "center" }}>سيظهر إعلانك بعد مراجعة الإدارة ✅</div>
          <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="عنوان الإعلان *" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #a9dfbf", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="وصف الإعلان" rows={3} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #a9dfbf", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", resize: "none", boxSizing: "border-box" }} />
          <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="رقم التواصل *" type="tel" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #a9dfbf", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <input value={form.image_url} onChange={e => setForm(p => ({ ...p, image_url: e.target.value }))} placeholder="رابط الصورة (اختياري)" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #a9dfbf", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box" }} />
          <button onClick={submitAd} style={{ width: "100%", padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>إرسال الإعلان</button>
        </div>
      )}
      {isAdmin && (
        <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
          {[{ id: "approved", label: "المنشورة" }, { id: "pending", label: `بانتظار الموافقة (${pending.length})` }].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{ flex: 1, padding: "10px", borderRadius: "10px", border: "none", cursor: "pointer", background: tab === t.id ? sectionColor.strong : "#f0f0f0", color: tab === t.id ? "#fff" : "#555", fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "700" }}>{t.label}</button>
          ))}
        </div>
      )}
      {loading ? <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div> :
        displayed.map(ad => (
          <div key={ad.id} onClick={() => setSelectedAd(ad)} style={{ background: "#fff", borderRadius: "14px", marginBottom: "12px", overflow: "hidden", border: "1.5px solid #f0f0f0", cursor: "pointer" }}>
            {ad.image_url && <img src={ad.image_url} alt={ad.title} style={{ width: "100%", height: "160px", objectFit: "cover" }} onError={e => e.target.style.display = "none"} />}
            <div style={{ padding: "14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ fontWeight: "800", fontSize: "15px", color: "#2c3e50", flex: 1 }}>{ad.title}</div>
                <div style={{ display: "flex", gap: "6px" }} onClick={e => e.stopPropagation()}>
                  {isSuper && <button onClick={() => { setEditingItem(ad.id); setEditForm({ title: ad.title, description: ad.description, phone: ad.phone, image_url: ad.image_url }); }} style={{ background: "#ebf5fb", border: "none", borderRadius: "8px", padding: "5px 7px", cursor: "pointer" }}><Icon name="edit" size={14} color="#2980b9" /></button>}
                  {canEdit && <button onClick={() => deleteAd(ad.id)} style={{ background: "#fdedec", border: "none", borderRadius: "8px", padding: "5px 7px", cursor: "pointer" }}><Icon name="trash" size={14} color="#c0392b" /></button>}
                </div>
              </div>
              {ad.description && <div style={{ fontSize: "13px", color: "#666", marginTop: "6px", lineHeight: "1.6", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{ad.description}</div>}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "10px" }} onClick={e => e.stopPropagation()}>
                <a href={`tel:${ad.phone}`} style={{ display: "flex", alignItems: "center", gap: "6px", background: "#eafaf1", border: "1.5px solid #a9dfbf", borderRadius: "8px", padding: "8px 12px", color: "#27ae60", textDecoration: "none", fontSize: "13px", fontWeight: "700", fontFamily: "'Cairo', sans-serif" }}>
                  <Icon name="phone" size={14} color="#27ae60" /> {ad.phone}
                </a>
                {canEdit && ad.status === "pending" && <button onClick={() => updateStatus(ad.id, "approved")} style={{ background: "#27ae60", color: "#fff", border: "none", borderRadius: "8px", padding: "8px 14px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "700" }}>✅ موافقة</button>}
              </div>
              <div style={{ fontSize: "12px", color: "#27ae60", marginTop: "8px", fontWeight: "700" }}>اضغط لعرض التفاصيل ▼</div>
            </div>
          </div>
        ))
      }
      {!loading && displayed.length === 0 && <div style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>{tab === "pending" ? "لا توجد إعلانات بانتظار الموافقة" : "لا توجد إعلانات حالياً"}</div>}

      {/* Ad Detail Modal */}
      {selectedAd && (
        <div onClick={() => setSelectedAd(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", zIndex: 2000, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: "20px 20px 0 0", width: "100%", maxWidth: "430px", maxHeight: "85vh", overflowY: "auto" }}>
            {selectedAd.image_url && <img src={selectedAd.image_url} alt={selectedAd.title} style={{ width: "100%", height: "220px", objectFit: "cover" }} onError={e => e.target.style.display = "none"} />}
            <div style={{ padding: "20px" }}>
              <div style={{ fontWeight: "800", fontSize: "17px", color: "#2c3e50", marginBottom: "12px" }}>{selectedAd.title}</div>
              {selectedAd.description && <div style={{ fontSize: "14px", color: "#555", lineHeight: "1.9", marginBottom: "16px" }}>{selectedAd.description}</div>}
              <a href={`tel:${selectedAd.phone}`} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", background: "#eafaf1", border: "1.5px solid #a9dfbf", borderRadius: "12px", padding: "12px", color: "#27ae60", textDecoration: "none", fontSize: "15px", fontWeight: "700", fontFamily: "'Cairo', sans-serif", marginBottom: "10px" }}>
                <Icon name="phone" size={18} color="#27ae60" /> {selectedAd.phone}
              </a>
              <a href={`https://wa.me/?text=${encodeURIComponent(`📢 ${selectedAd.title}\n\n${selectedAd.description || ""}\n📞 ${selectedAd.phone}\n\n🔗 ${SITE_URL}`)}`} target="_blank" rel="noopener noreferrer"
                style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", background: "#25D366", color: "#fff", borderRadius: "10px", padding: "10px 16px", textDecoration: "none", fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "700", marginBottom: "12px" }}>
                <span>📤</span> مشاركة على واتساب
              </a>
              <button onClick={() => setSelectedAd(null)} style={{ width: "100%", padding: "12px", background: "#f0f0f0", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>إغلاق</button>
            </div>
          </div>
        </div>
      )}
      {/* Edit Modal */}
      {editingItem && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", width: "100%" }}>
            <div style={{ fontWeight: "800", fontSize: "16px", marginBottom: "14px", color: sectionColor.strong }}>✏️ تعديل الإعلان</div>
            <input value={editForm.title || ""} onChange={e => setEditForm(p => ({ ...p, title: e.target.value }))} placeholder="العنوان" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
            <textarea value={editForm.description || ""} onChange={e => setEditForm(p => ({ ...p, description: e.target.value }))} placeholder="الوصف" rows={3} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", resize: "none", boxSizing: "border-box" }} />
            <input value={editForm.phone || ""} onChange={e => setEditForm(p => ({ ...p, phone: e.target.value }))} placeholder="رقم التواصل" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
            <input value={editForm.image_url || ""} onChange={e => setEditForm(p => ({ ...p, image_url: e.target.value }))} placeholder="رابط الصورة" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "12px", boxSizing: "border-box" }} />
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

