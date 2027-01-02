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
// ==================== MOSQUES PAGE ====================
export default function MosquesPage({ isAdmin, adminRole, editorPerms }) {
  const sectionColor = SECTION_COLORS.mosques;
  const [mosques,     setMosques]     = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [selected,    setSelected]    = useState(null);
  const [showForm,    setShowForm]    = useState(false);
  const [form,        setForm]        = useState({ name: "", image_url: "", imam: "", khatib: "", location: "", notes: "" });
  const [editingItem, setEditingItem] = useState(null);
  const [editForm,    setEditForm]    = useState({});
  const [comments,    setComments]    = useState([]);
  const [commLoading, setCommLoading] = useState(false);
  const [newComment,  setNewComment]  = useState({ author: "", text: "" });
  const [submitting,  setSubmitting]  = useState(false);
  const [deletingId,  setDeletingId]  = useState(null);
  const [orderChanged, setOrderChanged] = useState(false);
  const [saving,      setSaving]      = useState(false);

  const canEdit = canDo("mosques", isAdmin, adminRole, editorPerms);
  const isSuper = adminRole === "super";

  useEffect(() => { loadMosques(); }, []);

  async function loadMosques() {
    setLoading(true);
    const cached = getCache("mosques");
    if (cached) { setMosques(cached); setLoading(false); return; }
    const data = await supabase("mosques", "GET", null, "?order=display_order.asc,created_at.desc");
    setMosques(data || []); if (data) setCache("mosques", data); setLoading(false);
  }

  async function moveUp(index) {
    if (index === 0) return;
    const newMosques = [...mosques];
    [newMosques[index], newMosques[index - 1]] = [newMosques[index - 1], newMosques[index]];
    setMosques(newMosques);
    setOrderChanged(true);
  }

  async function moveDown(index) {
    if (index === mosques.length - 1) return;
    const newMosques = [...mosques];
    [newMosques[index], newMosques[index + 1]] = [newMosques[index + 1], newMosques[index]];
    setMosques(newMosques);
    setOrderChanged(true);
  }

  async function confirmSaveOrder() {
    if (!orderChanged) return;
    setSaving(true);
    try {
      for (let i = 0; i < mosques.length; i++) {
        await supabase("mosques", "PATCH", { display_order: i }, `?id=eq.${mosques[i].id}`);
      }
      clearCache("mosques");
      await loadMosques();
      setOrderChanged(false);
      alert("✅ تم حفظ ترتيب المساجد بنجاح!");
    } catch (err) {
      alert("❌ حدث خطأ في حفظ الترتيب");
    } finally {
      setSaving(false);
    }
  }

  async function addMosque() {
    if (!form.name.trim()) return alert("اسم المسجد مطلوب!");
    await supabase("mosques", "POST", form);
    setForm({ name: "", image_url: "", imam: "", khatib: "", location: "", notes: "" });
    setShowForm(false); clearCache("mosques"); loadMosques();
  }

  async function deleteMosque(id) {
    if (!confirm("حذف المسجد؟")) return;
    await supabase("mosques", "DELETE", null, `?id=eq.${id}`);
    clearCache("mosques"); loadMosques();
  }

  async function saveEdit() {
    await supabase("mosques", "PATCH", editForm, `?id=eq.${editingItem}`);
    setEditingItem(null); clearCache("mosques"); loadMosques();
  }

  async function openMosque(m) {
    setSelected(m);
    setComments([]);
    setCommLoading(true);
    const data = await supabase("mosque_comments", "GET", null, `?mosque_id=eq.${m.id}&order=created_at.asc`);
    setComments(data || []);
    setCommLoading(false);
  }

  async function submitComment() {
    if (!newComment.author.trim() || !newComment.text.trim()) return alert("الاسم والتعليق مطلوبان!");
    setSubmitting(true);
    await supabase("mosque_comments", "POST", {
      mosque_id: selected.id,
      author: newComment.author,
      text: newComment.text
    });
    setNewComment({ author: "", text: "" });
    const data = await supabase("mosque_comments", "GET", null, `?mosque_id=eq.${selected.id}&order=created_at.asc`);
    setComments(data || []);
    setSubmitting(false);
  }

  async function deleteComment(id) {
    if (!confirm("حذف التعليق؟")) return;
    setDeletingId(id);
    await supabase("mosque_comments", "DELETE", null, `?id=eq.${id}`);
    setComments(prev => prev.filter(c => c.id !== id));
    setDeletingId(null);
  }

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      {canEdit && (
        <button onClick={() => setShowForm(!showForm)}
          style={{ width: "100%", padding: "12px", background: sectionColor.gradient, color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginBottom: "16px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
          <Icon name="plus" size={18} /> {showForm ? "إلغاء" : "إضافة مسجد جديد"}
        </button>
      )}

      {orderChanged && isSuper && (
        <button onClick={confirmSaveOrder} disabled={saving}
          style={{ width: "100%", padding: "12px", background: saving ? `${sectionColor.strong}80` : sectionColor.strong, color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "700", cursor: saving ? "not-allowed" : "pointer", marginBottom: "16px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
          💾 {saving ? "جاري الحفظ..." : "حفظ الترتيب الجديد"}
        </button>
      )}

      {showForm && (
        <div style={{ background: "#eafaf1", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #a9dfbf" }}>
          {[["name","اسم المسجد *"],["image_url","رابط صورة المسجد"],["imam","اسم الإمام"],["khatib","اسم الخطيب"],["location","موقع المسجد أو الحي"]].map(([k,ph]) => (
            <input key={k} value={form[k]} onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))} placeholder={ph}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #a9dfbf", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          ))}
          <textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} placeholder="ملاحظات إضافية" rows={3}
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #a9dfbf", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", resize: "none", boxSizing: "border-box" }} />
          <button onClick={addMosque}
            style={{ width: "100%", padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>
            حفظ المسجد
          </button>
        </div>
      )}

      {loading
        ? <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div>
        : mosques.length === 0
          ? <div style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>
              <div style={{ fontSize: "48px", marginBottom: "12px" }}>🕌</div>
              <div style={{ fontWeight: "700" }}>لا توجد مساجد مضافة بعد</div>
            </div>
          : <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              {mosques.map((m, idx) => (
                <div key={m.id}
                  style={{ borderRadius: "14px", overflow: "hidden", border: "1.5px solid #e8e8e8", background: "#fff", boxShadow: "0 2px 8px rgba(0,0,0,.07)", cursor: "pointer", position: "relative" }}
                  onClick={() => openMosque(m)}>
                  {m.image_url
                    ? <img src={m.image_url} alt={m.name} style={{ width: "100%", height: "120px", objectFit: "cover" }} onError={e => e.target.style.display = "none"} />
                    : <div style={{ width: "100%", height: "120px", background: sectionColor.gradient, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "48px" }}>🕌</div>
                  }
                  <div style={{ padding: "10px" }}>
                    <div style={{ fontWeight: "800", fontSize: "13px", color: "#2c3e50", textAlign: "center" }}>{m.name}</div>
                    {m.location && <div style={{ fontSize: "11px", color: "#888", textAlign: "center", marginTop: "4px" }}>📍 {m.location}</div>}
                  </div>
                  <div style={{ position: "absolute", top: "6px", left: "6px", display: "flex", gap: "4px", flexWrap: "wrap" }}>
                    {isSuper && (
                      <>
                        <button onClick={e => { e.stopPropagation(); moveUp(idx); }} disabled={idx === 0}
                          style={{ background: idx === 0 ? "rgba(0,0,0,.2)" : sectionColor.strong, border: "none", borderRadius: "6px", padding: "4px 6px", cursor: idx === 0 ? "not-allowed" : "pointer" }}>
                          <Icon name="arrow" size={13} color="#fff" /> ⬆️
                        </button>
                        <button onClick={e => { e.stopPropagation(); moveDown(idx); }} disabled={idx === mosques.length - 1}
                          style={{ background: idx === mosques.length - 1 ? "rgba(0,0,0,.2)" : sectionColor.strong, border: "none", borderRadius: "6px", padding: "4px 6px", cursor: idx === mosques.length - 1 ? "not-allowed" : "pointer" }}>
                          ⬇️
                        </button>
                        <button onClick={e => { e.stopPropagation(); setEditingItem(m.id); setEditForm({ name: m.name, image_url: m.image_url || "", imam: m.imam || "", khatib: m.khatib || "", location: m.location || "", notes: m.notes || "" }); }}
                          style={{ background: sectionColor.strong, border: "none", borderRadius: "6px", padding: "4px 6px", cursor: "pointer" }}>
                          <Icon name="edit" size={13} color="#fff" />
                        </button>
                      </>
                    )}
                    {canEdit && (
                      <button onClick={e => { e.stopPropagation(); deleteMosque(m.id); }}
                        style={{ background: "rgba(231,76,60,.9)", border: "none", borderRadius: "6px", padding: "4px 6px", cursor: "pointer" }}>
                        <Icon name="trash" size={13} color="#fff" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
      }

      {/* ── تفاصيل المسجد + التعليقات ── */}
      {selected && (
        <div onClick={() => setSelected(null)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div onClick={e => e.stopPropagation()}
            style={{ background: "#fff", borderRadius: "20px", width: "100%", maxWidth: "390px", overflow: "hidden", maxHeight: "90vh", overflowY: "auto" }}>

            {selected.image_url
              ? <img src={selected.image_url} alt={selected.name} style={{ width: "100%", height: "200px", objectFit: "cover" }} />
              : <div style={{ width: "100%", height: "200px", background: sectionColor.gradient, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "80px" }}>🕌</div>
            }

            <div style={{ padding: "18px" }}>
              <div style={{ fontWeight: "800", fontSize: "18px", color: "#2c3e50", marginBottom: "14px", textAlign: "center" }}>{selected.name}</div>

              {selected.location && (
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px", background: "#f8f9fa", borderRadius: "10px", padding: "10px" }}>
                  <span>📍</span>
                  <div>
                    <div style={{ fontSize: "11px", color: "#888" }}>الموقع</div>
                    <div style={{ fontWeight: "700", fontSize: "13px" }}>{selected.location}</div>
                  </div>
                </div>
              )}
              {selected.imam && (
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px", background: "#eafaf1", borderRadius: "10px", padding: "10px" }}>
                  <span>👳</span>
                  <div>
                    <div style={{ fontSize: "11px", color: "#888" }}>الإمام</div>
                    <div style={{ fontWeight: "700", fontSize: "13px" }}>{selected.imam}</div>
                  </div>
                </div>
              )}
              {selected.khatib && (
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px", background: "#ebf5fb", borderRadius: "10px", padding: "10px" }}>
                  <span>🎙️</span>
                  <div>
                    <div style={{ fontSize: "11px", color: "#888" }}>الخطيب</div>
                    <div style={{ fontWeight: "700", fontSize: "13px" }}>{selected.khatib}</div>
                  </div>
                </div>
              )}
              {selected.notes && (
                <div style={{ background: "#fdf2e9", borderRadius: "10px", padding: "12px", marginBottom: "10px" }}>
                  <div style={{ fontSize: "11px", color: "#888", marginBottom: "4px" }}>معلومات</div>
                  <div style={{ fontSize: "13px", color: "#555", lineHeight: "1.7" }}>{selected.notes}</div>
                </div>
              )}

              {/* ── التعليقات ── */}
              <div style={{ marginTop: "16px", borderTop: "1.5px solid #f0f0f0", paddingTop: "14px" }}>
                <div style={{ fontWeight: "800", fontSize: "14px", color: sectionColor.strong, marginBottom: "12px" }}>
                  💬 التعليقات {comments.length > 0 && `(${comments.length})`}
                </div>

                {commLoading
                  ? <div style={{ textAlign: "center", padding: "16px", color: "#aaa", fontSize: "13px" }}>جاري تحميل التعليقات...</div>
                  : comments.length === 0
                    ? <div style={{ textAlign: "center", padding: "16px", color: "#bbb", fontSize: "13px" }}>لا توجد تعليقات — كن أول من يعلّق!</div>
                    : comments.map(c => (
                      <div key={c.id} style={{ background: "#f8f9fa", borderRadius: "10px", padding: "10px 12px", marginBottom: "8px", border: "1px solid #eee" }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
                          <span style={{ fontWeight: "700", fontSize: "13px", color: "#2c3e50" }}>👤 {c.author}</span>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <span style={{ fontSize: "11px", color: "#aaa" }}>{relativeTime(c.created_at)}</span>
                            {isSuper && (
                              <button onClick={() => deleteComment(c.id)} disabled={deletingId === c.id}
                                style={{ background: "#fdedec", border: "none", borderRadius: "6px", padding: "3px 6px", cursor: "pointer" }}>
                                <Icon name="trash" size={12} color="#c0392b" />
                              </button>
                            )}
                          </div>
                        </div>
                        <div style={{ fontSize: "13px", color: "#555", lineHeight: "1.6" }}>{c.text}</div>
                      </div>
                    ))
                }

                {/* نموذج تعليق جديد */}
                <div style={{ marginTop: "12px", background: "#eafaf1", borderRadius: "12px", padding: "12px", border: "1.5px solid #a9dfbf" }}>
                  <div style={{ fontWeight: "700", fontSize: "13px", color: sectionColor.strong, marginBottom: "8px" }}>✍️ أضف تعليقاً</div>
                  <input value={newComment.author} onChange={e => setNewComment(p => ({ ...p, author: e.target.value }))} placeholder="اسمك *"
                    style={{ width: "100%", padding: "9px", borderRadius: "8px", border: "1px solid #a9dfbf", fontFamily: "'Cairo', sans-serif", fontSize: "13px", marginBottom: "8px", boxSizing: "border-box" }} />
                  <textarea value={newComment.text} onChange={e => setNewComment(p => ({ ...p, text: e.target.value }))} placeholder="تعليقك *" rows={3}
                    style={{ width: "100%", padding: "9px", borderRadius: "8px", border: "1px solid #a9dfbf", fontFamily: "'Cairo', sans-serif", fontSize: "13px", marginBottom: "8px", resize: "none", boxSizing: "border-box" }} />
                  <button onClick={submitComment} disabled={submitting}
                    style={{ width: "100%", padding: "10px", background: submitting ? "#aaa" : sectionColor.strong, color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", fontSize: "13px", cursor: submitting ? "not-allowed" : "pointer" }}>
                    {submitting ? "جاري الإرسال..." : "إرسال التعليق 💬"}
                  </button>
                </div>
              </div>

              <button onClick={() => setSelected(null)}
                style={{ width: "100%", marginTop: "14px", padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", fontSize: "14px", cursor: "pointer" }}>
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── تعديل المسجد (المدير الرئيسي) ── */}
      {editingItem && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", width: "100%", maxHeight: "85vh", overflowY: "auto" }}>
            <div style={{ fontWeight: "800", fontSize: "16px", marginBottom: "14px", color: sectionColor.strong }}>✏️ تعديل المسجد</div>

            {editForm.image_url ? (
              <img src={editForm.image_url} alt="معاينة"
                style={{ width: "100%", height: "140px", objectFit: "cover", borderRadius: "10px", marginBottom: "10px" }}
                onError={e => e.target.style.display = "none"} />
            ) : (
              <div style={{ width: "100%", height: "100px", background: "#eafaf1", borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "40px", marginBottom: "10px" }}>🕌</div>
            )}

            {[["name","اسم المسجد"],["image_url","رابط الصورة"],["imam","الإمام"],["khatib","الخطيب"],["location","الموقع"]].map(([k,ph]) => (
              <input key={k} value={editForm[k] || ""} onChange={e => setEditForm(p => ({ ...p, [k]: e.target.value }))} placeholder={ph}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
            ))}
            <textarea value={editForm.notes || ""} onChange={e => setEditForm(p => ({ ...p, notes: e.target.value }))} placeholder="ملاحظات" rows={3}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "12px", resize: "none", boxSizing: "border-box" }} />

            <div style={{ display: "flex", gap: "8px" }}>
              <button onClick={saveEdit}
                style={{ flex: 1, padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>
                حفظ
              </button>
              <button onClick={() => setEditingItem(null)}
                style={{ flex: 1, padding: "12px", background: "#f0f0f0", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

