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

export default function RealEstatePage({ isAdmin, adminRole, editorPerms }) {
  const sectionColor = SECTION_COLORS.realestate;
  const [items,     setItems]    = useState([]);
  const [loading,   setLoading]  = useState(true);
  const [showForm,  setShowForm] = useState(false);
  const [tab,       setTab]      = useState("approved");
  const [typeFilter,setTypeFilter]= useState("all");
  const [selected,  setSelected] = useState(null);
  const [form, setForm] = useState({
    title: "", type: "sale", neighborhood: "",
    phone: "", image_url: "", description: ""
  });

  const canEdit = canDo("realestate", isAdmin, adminRole, editorPerms);

  useEffect(() => { loadItems(); }, []);

  async function loadItems() {
    setLoading(true);
    const cached = getCache("real_estate");
    if (cached) { setItems(cached); setLoading(false); return; }
    const data = await supabase("real_estate", "GET", null, "?order=created_at.desc");
    setItems(data || []);
    if (data) setCache("real_estate", data);
    setLoading(false);
  }

  async function submitItem() {
    if (!form.title.trim() || !form.phone.trim())
      return alert("العنوان ورقم التواصل مطلوبان!");
    await supabase("real_estate", "POST", { ...form, status: "pending" });
    setForm({ title: "", type: "sale", neighborhood: "", phone: "", image_url: "", description: "" });
    setShowForm(false);
    clearCache("real_estate");
    loadItems();
    alert("تم إرسال إعلانك! سيظهر بعد مراجعة الإدارة ✅");
  }

  async function updateStatus(id, status) {
    await supabase("real_estate", "PATCH", { status }, `?id=eq.${id}`);
    clearCache("real_estate"); loadItems();
  }

  async function deleteItem(id) {
    if (!confirm("حذف الإعلان؟")) return;
    await supabase("real_estate", "DELETE", null, `?id=eq.${id}`);
    clearCache("real_estate"); loadItems();
  }

  const approved = items.filter(i => i.status === "approved");
  const pending  = items.filter(i => i.status === "pending");
  const displayed = (isAdmin ? (tab === "approved" ? approved : pending) : approved)
    .filter(i => typeFilter === "all" || i.type === typeFilter);

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>

      {/* زر الإضافة */}
      <button onClick={() => setShowForm(!showForm)} style={{
        width: "100%", padding: "12px",
        background: sectionColor.gradient,
        color: "#fff", border: "none", borderRadius: "12px",
        fontFamily: "'Cairo', sans-serif", fontSize: "14px",
        fontWeight: "700", cursor: "pointer", marginBottom: "16px",
        display: "flex", alignItems: "center", justifyContent: "center", gap: "8px"
      }}>
        <Icon name="plus" size={18} />
        {showForm ? "إلغاء" : "أضف إعلانك العقاري مجاناً"}
      </button>

      {/* نموذج الإضافة */}
      {showForm && (
        <div style={{
          background: "#f5eef8", borderRadius: "12px",
          padding: "16px", marginBottom: "16px", border: "2px solid #d2b4de"
        }}>
          <div style={{ fontSize: "12px", color: "#888", marginBottom: "12px", textAlign: "center" }}>
            سيظهر إعلانك بعد مراجعة الإدارة ✅
          </div>

          {/* نوع العقار */}
          <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
            {[{ v: "sale", l: "🏠 للبيع" }, { v: "rent", l: "🔑 للإيجار" }].map(t => (
              <button key={t.v} onClick={() => setForm(p => ({ ...p, type: t.v }))} style={{
                flex: 1, padding: "10px", borderRadius: "8px", border: "none",
                cursor: "pointer",
                background: form.type === t.v ? sectionColor.strong : "#f0f0f0",
                color: form.type === t.v ? "#fff" : "#555",
                fontFamily: "'Cairo', sans-serif", fontWeight: "700", fontSize: "13px"
              }}>{t.l}</button>
            ))}
          </div>

          <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
            placeholder="عنوان الإعلان *"
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #d2b4de", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />

          <input value={form.neighborhood} onChange={e => setForm(p => ({ ...p, neighborhood: e.target.value }))}
            placeholder="الحي أو الموقع"
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #d2b4de", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />

          <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
            placeholder="رقم التواصل *" type="tel"
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #d2b4de", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />

          <input value={form.image_url} onChange={e => setForm(p => ({ ...p, image_url: e.target.value }))}
            placeholder="رابط الصورة (اختياري)"
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #d2b4de", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />

          <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
            placeholder="وصف العقار (اختياري)" rows={3}
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #d2b4de", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", resize: "none", boxSizing: "border-box" }} />

          <button onClick={submitItem} style={{
            width: "100%", padding: "12px", background: sectionColor.strong,
            color: "#fff", border: "none", borderRadius: "8px",
            fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer"
          }}>إرسال الإعلان</button>
        </div>
      )}

      {/* تبويبات الإدارة */}
      {isAdmin && (
        <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
          {[{ id: "approved", label: "المنشورة" }, { id: "pending", label: `انتظار (${pending.length})` }].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              flex: 1, padding: "10px", borderRadius: "10px", border: "none",
              cursor: "pointer",
              background: tab === t.id ? sectionColor.strong : "#f0f0f0",
              color: tab === t.id ? "#fff" : "#555",
              fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "700"
            }}>{t.label}</button>
          ))}
        </div>
      )}

      {/* فلتر النوع */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
        {[{ v: "all", l: "الكل" }, { v: "sale", l: "🏠 للبيع" }, { v: "rent", l: "🔑 للإيجار" }].map(t => (
          <button key={t.v} onClick={() => setTypeFilter(t.v)} style={{
            flex: 1, padding: "8px", borderRadius: "8px", border: "none",
            cursor: "pointer",
            background: typeFilter === t.v ? sectionColor.strong : "#f0f0f0",
            color: typeFilter === t.v ? "#fff" : "#555",
            fontFamily: "'Cairo', sans-serif", fontSize: "12px", fontWeight: "700"
          }}>{t.l}</button>
        ))}
      </div>

      {/* القائمة */}
      {loading
        ? <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div>
        : displayed.length === 0
          ? <div style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>لا توجد إعلانات حالياً</div>
          : displayed.map(item => (
            <div key={item.id} onClick={() => setSelected(item)} style={{
              background: "#fff", borderRadius: "14px", marginBottom: "12px",
              overflow: "hidden", border: "1.5px solid #d2b4de", cursor: "pointer"
            }}>
              {item.image_url && (
                <img src={item.image_url} alt={item.title}
                  style={{ width: "100%", height: "170px", objectFit: "cover" }}
                  onError={e => e.target.style.display = "none"} />
              )}
              <div style={{ padding: "14px" }}>

                {/* الباج + العنوان */}
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                  <span style={{
                    background: item.type === "sale" ? "#f5eef8" : "#eafaf1",
                    color: item.type === "sale" ? "#8e44ad" : "#27ae60",
                    border: `1.5px solid ${item.type === "sale" ? "#d2b4de" : "#a9dfbf"}`,
                    borderRadius: "20px", padding: "2px 10px",
                    fontSize: "11px", fontWeight: "700", flexShrink: 0
                  }}>
                    {item.type === "sale" ? "🏠 للبيع" : "🔑 للإيجار"}
                  </span>
                  <span style={{ fontWeight: "800", fontSize: "14px", color: "#2c3e50" }}>
                    {item.title}
                  </span>
                </div>

                {item.neighborhood && (
                  <div style={{ fontSize: "13px", color: "#666", marginBottom: "8px" }}>
                    📍 {item.neighborhood}
                  </div>
                )}

                {item.description && (
                  <div style={{
                    fontSize: "13px", color: "#777", lineHeight: "1.6", marginBottom: "10px",
                    display: "-webkit-box", WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical", overflow: "hidden"
                  }}>{item.description}</div>
                )}

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}
                  onClick={e => e.stopPropagation()}>
                  <a href={`tel:${item.phone}`} style={{
                    display: "flex", alignItems: "center", gap: "6px",
                    background: "#f5eef8", border: "1.5px solid #d2b4de",
                    borderRadius: "8px", padding: "8px 12px",
                    color: "#8e44ad", textDecoration: "none",
                    fontSize: "13px", fontWeight: "700", fontFamily: "'Cairo', sans-serif"
                  }}>
                    <Icon name="phone" size={14} color="#8e44ad" /> {item.phone}
                  </a>
                  <div style={{ display: "flex", gap: "6px" }}>
                    {canEdit && item.status === "pending" && (
                      <button onClick={() => updateStatus(item.id, "approved")} style={{
                        background: "#27ae60", color: "#fff", border: "none",
                        borderRadius: "8px", padding: "8px 12px", cursor: "pointer",
                        fontFamily: "'Cairo', sans-serif", fontSize: "12px", fontWeight: "700"
                      }}>✅ موافقة</button>
                    )}
                    {canEdit && (
                      <button onClick={() => deleteItem(item.id)} style={{
                        background: "#fdedec", border: "none", borderRadius: "8px",
                        padding: "8px", cursor: "pointer"
                      }}>
                        <Icon name="trash" size={14} color="#c0392b" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
      }

      {/* Modal التفاصيل */}
      {selected && (
        <div onClick={() => setSelected(null)} style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,.7)",
          zIndex: 2000, display: "flex", alignItems: "flex-end", justifyContent: "center"
        }}>
          <div onClick={e => e.stopPropagation()} style={{
            background: "#fff", borderRadius: "20px 20px 0 0",
            width: "100%", maxWidth: "430px", maxHeight: "85vh", overflowY: "auto"
          }}>
            {selected.image_url && (
              <img src={selected.image_url} alt={selected.title}
                style={{ width: "100%", height: "220px", objectFit: "cover" }}
                onError={e => e.target.style.display = "none"} />
            )}
            <div style={{ padding: "20px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                <span style={{
                  background: selected.type === "sale" ? "#f5eef8" : "#eafaf1",
                  color: selected.type === "sale" ? "#8e44ad" : "#27ae60",
                  border: `1.5px solid ${selected.type === "sale" ? "#d2b4de" : "#a9dfbf"}`,
                  borderRadius: "20px", padding: "3px 12px", fontSize: "12px", fontWeight: "700"
                }}>
                  {selected.type === "sale" ? "🏠 للبيع" : "🔑 للإيجار"}
                </span>
              </div>
              <div style={{ fontWeight: "800", fontSize: "17px", color: "#2c3e50", marginBottom: "10px" }}>
                {selected.title}
              </div>
              {selected.neighborhood && (
                <div style={{ fontSize: "14px", color: "#555", marginBottom: "8px" }}>
                  📍 {selected.neighborhood}
                </div>
              )}
              {selected.description && (
                <div style={{ fontSize: "14px", color: "#444", lineHeight: "1.9", marginBottom: "16px" }}>
                  {selected.description}
                </div>
              )}
              <a href={`tel:${selected.phone}`} style={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
                background: "#f5eef8", border: "1.5px solid #d2b4de",
                borderRadius: "12px", padding: "12px",
                color: "#8e44ad", textDecoration: "none",
                fontSize: "15px", fontWeight: "700", fontFamily: "'Cairo', sans-serif", marginBottom: "10px"
              }}>
                <Icon name="phone" size={18} color="#8e44ad" /> {selected.phone}
              </a>
              <a href={`https://wa.me/?text=${encodeURIComponent(`🏠 ${selected.title}\n📍 ${selected.neighborhood || ""}\n\n${selected.description || ""}\n📞 ${selected.phone}\n\n🔗 ${SITE_URL}`)}`}
                target="_blank" rel="noopener noreferrer" style={{
                  display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
                  background: "#25D366", color: "#fff", borderRadius: "10px",
                  padding: "10px 16px", textDecoration: "none",
                  fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "700", marginBottom: "12px"
                }}>
                <span>📤</span> مشاركة على واتساب
              </a>
              <button onClick={() => setSelected(null)} style={{
                width: "100%", padding: "12px", background: "#f0f0f0",
                border: "none", borderRadius: "10px",
                fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer"
              }}>إغلاق</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

