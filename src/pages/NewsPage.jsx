import React, { useEffect, useRef, useState } from "react";
import { SITE_URL } from "@/config/constants";
import { supabase } from "@/lib/supabase";
import { getCache, setCache, clearCache } from "@/lib/cache";
import { getErrorMessage } from "@/lib/errors";
import { canDo } from "@/lib/auth";
import { savePendingRequest } from "@/lib/pendingRequests";
import { relativeTime } from "@/lib/date";
import Icon from "@/components/common/Icon";
import { sendNotification } from "@/lib/notifications";
import { SECTION_COLORS } from "@/config/sectionColors";

export default function NewsPage({ isAdmin, adminRole, editorPerms }) {
  const sectionColor = SECTION_COLORS.news;
  const [news,         setNews]         = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [showForm,     setShowForm]     = useState(false);
  const [form,         setForm]         = useState({ title: "", content: "", image_url: "" });
  const [selectedNewsId, setSelectedNewsId] = useState(null);
  const [editingItem,  setEditingItem]  = useState(null);
  const [editForm,     setEditForm]     = useState({});
  const [externalNews, setExternalNews] = useState([]);
  const [externalLoading, setExternalLoading] = useState(false);
  const [newsTab, setNewsTab] = useState("local");

  const canEdit = canDo("news", isAdmin, adminRole, editorPerms);
  const isSuper = adminRole === "super";
  const selectedItem = news.find(n => n.id === selectedNewsId);

 const RSS_SOURCES = [
 { name: "عنب بلدي", url: "https://api.rss2json.com/v1/api.json?rss_url=https://www.enabbaladi.net/feed/&count=50" },
];

  async function loadExternalNews() {
    setExternalLoading(true);
    let all = [];

   for (let page = 1; page <= 5; page++) {
     try {
       const res = await fetch(`https://sana.sy/feed/?paged=${page}`);
       if (!res.ok) break;
       const xmlText = await res.text();
       const xml = new DOMParser().parseFromString(xmlText, "application/xml");
       const items = [...xml.getElementsByTagName("item")];
       all = [...all, ...items.map(item => {
         const getText = tag => item.getElementsByTagName(tag)[0]?.textContent?.trim() || "";
         const thumbnail = item.getElementsByTagName("media:thumbnail")[0]?.getAttribute("url") || "";
         return {
           title: getText("title"),
           link: getText("link"),
           pubDate: getText("pubDate"),
           thumbnail,
           source: "سانا",
         };
       })];
     } catch {
       break;
     }
   }

   try {
     const res = await fetch("https://alikhbariah.com/wp-json/wp/v2/posts?per_page=50&page=1&_fields=id,date,link,title,excerpt,jetpack_featured_media_url");
     const data = await res.json();
     if (Array.isArray(data)) {
       all = [...all, ...data.map(item => ({
         title: item.title?.rendered || "",
         link: item.link || "",
         pubDate: item.date || "",
         thumbnail: item.jetpack_featured_media_url || "",
         source: "الإخبارية السورية",
       }))];
     }
   } catch {}

    for (const src of RSS_SOURCES) {
      try {
        const res = await fetch(src.url);
        const data = await res.json();
        if (data.items) {
          all = [...all, ...data.items.map(i => ({ ...i, source: src.name }))];
        }
      } catch {}
    }
    all.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
    setExternalNews(all.slice(0, 50));
    setExternalLoading(false);
  }

  useEffect(() => {
    if (newsTab === "external" && externalNews.length === 0) loadExternalNews();
  }, [newsTab]);

  useEffect(() => { loadNews(); }, []);

  async function loadNews() {
    setLoading(true);
    const cached = getCache("news");
    if (cached) { setNews(cached); setLoading(false); return; }
    const data = await supabase("news", "GET", null, "?order=created_at.desc");
    setNews(data || []); if (data) setCache("news", data); setLoading(false);
  }

  async function addNews() {
    if (!form.title.trim()) return;
    await supabase("news", "POST", { title: form.title, content: form.content, image_url: form.image_url });
    const sendNotif = window.confirm(`هل تريد إرسال إشعار بخصوص: "${form.title}"؟`);
    if (sendNotif) await sendNotification(`📰 خبر جديد: ${form.title}`, form.content?.substring(0, 80) + "...", "news");
    setForm({ title: "", content: "", image_url: "" }); setShowForm(false);
    clearCache("news"); loadNews();
  }

  async function deleteNews(id) {
    if (!confirm("حذف الخبر؟")) return;
    await supabase("news", "DELETE", null, `?id=eq.${id}`); clearCache("news"); loadNews();
  }

  async function saveEdit() {
    await supabase("news", "PATCH", editForm, `?id=eq.${editingItem}`);
    setEditingItem(null); clearCache("news"); loadNews();
  }

  const formatDate = d => new Date(d).toLocaleDateString("ar-SY", { year: "numeric", month: "long", day: "numeric" });

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>

      {/* Tabs */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
        {[{ id: "local", label: "📰 أخبار بنش" }, { id: "external", label: "🌐 أخبار سوريا" }].map(t => (
          <button key={t.id} onClick={() => setNewsTab(t.id)}
            style={{ flex: 1, padding: "10px", borderRadius: "10px", border: "none", cursor: "pointer",
              background: newsTab === t.id ? sectionColor.strong : "#f0f0f0",
              color: newsTab === t.id ? "#fff" : "#555",
              fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "700" }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Local News ── */}
      {newsTab === "local" && (
        <>
          {canEdit && (
            <button onClick={() => setShowForm(!showForm)} style={{ width: "100%", padding: "12px", background: sectionColor.gradient, color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginBottom: "16px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
              <Icon name="plus" size={18} /> {showForm ? "إلغاء" : "إضافة خبر جديد"}
            </button>
          )}
          {showForm && (
            <div style={{ background: "#f5eef8", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #d2b4de" }}>
              <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="عنوان الخبر *" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #d2b4de", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
              <textarea value={form.content} onChange={e => setForm(p => ({ ...p, content: e.target.value }))} placeholder="تفاصيل الخبر" rows={4} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #d2b4de", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", resize: "none", boxSizing: "border-box" }} />
              <input value={form.image_url} onChange={e => setForm(p => ({ ...p, image_url: e.target.value }))} placeholder="رابط الصورة (اختياري)" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #d2b4de", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box" }} />
              <button onClick={addNews} style={{ width: "100%", padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>نشر الخبر</button>
            </div>
          )}
          {loading
            ? <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div>
            : news.length === 0
              ? <div style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>لا توجد أخبار حالياً</div>
              : news.map(item => (
                <div key={item.id} onClick={() => setSelectedNewsId(item.id)} style={{ background: "#fff", borderRadius: "14px", marginBottom: "12px", overflow: "hidden", border: "1.5px solid #f0f0f0", cursor: "pointer", animation: "fadeInUp .3s ease" }}>
                  {item.image_url && <img src={item.image_url} alt={item.title} style={{ width: "100%", height: "160px", objectFit: "cover" }} onError={e => e.target.style.display = "none"} />}
                  <div style={{ padding: "14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div style={{ fontWeight: "800", fontSize: "15px", color: "#2c3e50", flex: 1, lineHeight: "1.4" }}>{item.title}</div>
                      <div style={{ display: "flex", gap: "6px" }} onClick={e => e.stopPropagation()}>
                        {isSuper && <button onClick={() => { setEditingItem(item.id); setEditForm({ title: item.title, content: item.content, image_url: item.image_url }); }} style={{ background: "#ebf5fb", border: "none", borderRadius: "8px", padding: "5px 7px", cursor: "pointer" }}><Icon name="edit" size={14} color="#2980b9" /></button>}
                        {isSuper && <button onClick={() => deleteNews(item.id)} style={{ background: "#fdedec", border: "none", borderRadius: "8px", padding: "5px 7px", cursor: "pointer" }}><Icon name="trash" size={14} color="#c0392b" /></button>}
                      </div>
                    </div>
                    <div style={{ fontSize: "11px", color: "#aaa", marginTop: "6px" }}>{formatDate(item.created_at)}</div>
                    {item.content && <div style={{ fontSize: "13px", color: "#555", marginTop: "8px", lineHeight: "1.7", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{item.content}</div>}
                    <div style={{ fontSize: "12px", color: sectionColor.strong, marginTop: "8px", fontWeight: "700" }}>اضغط لقراءة المزيد ▼</div>
                  </div>
                </div>
              ))
          }
        </>
      )}

      {/* ── External News ── */}
      {newsTab === "external" && (
        <div>
          <button onClick={loadExternalNews}
            style={{ width: "100%", padding: "10px", background: "#f5eef8", border: `1.5px solid ${sectionColor.primary}`,
              borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700",
              color: sectionColor.strong, cursor: "pointer", marginBottom: "14px" }}>
            🔄 تحديث الأخبار
          </button>
          {externalLoading
            ? <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري تحميل الأخبار...</div>
            : externalNews.length === 0
              ? <div style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>لا توجد أخبار حالياً</div>
              : externalNews.map((item, i) => (
                <a key={i} href={item.link} target="_blank" rel="noopener noreferrer"
                  style={{ display: "block", background: "#fff", borderRadius: "14px", marginBottom: "12px",
                    overflow: "hidden", border: "1.5px solid #f0f0f0", textDecoration: "none" }}>
                  {item.thumbnail && (
                    <img src={item.thumbnail} alt={item.title}
                      style={{ width: "100%", height: "160px", objectFit: "cover" }}
                      onError={e => e.target.style.display = "none"} />
                  )}
                  <div style={{ padding: "14px" }}>
                    <div style={{ fontWeight: "800", fontSize: "14px", color: "#2c3e50", lineHeight: "1.5", marginBottom: "8px" }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: "11px", color: "#aaa", marginBottom: "8px" }}>
                      {new Date(item.pubDate).toLocaleDateString("ar-SY", { year: "numeric", month: "long", day: "numeric" })}
                    </div>
                    <div style={{ background: "#f5eef8", borderRadius: "8px", padding: "6px 10px",
                      fontSize: "11px", color: sectionColor.strong, fontWeight: "700", display: "inline-flex",
                      alignItems: "center", gap: "4px" }}>
                      {item.source}
                    </div>
                  </div>
                </a>
              ))
          }
        </div>
      )}

      {/* ── News Detail Page ── */}
      {selectedItem && (
        <div style={{ position: "fixed", inset: 0, background: "#fff", zIndex: 2000, overflowY: "auto", fontFamily: "'Cairo', sans-serif" }}>
          {/* Header */}
          <div style={{ position: "sticky", top: 0, background: "#fff", borderBottom: "1px solid #e5e7eb", padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", zIndex: 2001 }}>
            <button onClick={() => setSelectedNewsId(null)} style={{ background: "none", border: "none", fontSize: "24px", cursor: "pointer", color: sectionColor.strong }}>←</button>
            <div style={{ fontWeight: "700", fontSize: "16px", color: "#1f2937" }}>📰 الخبر الكامل</div>
            <div style={{ width: "24px" }}></div>
          </div>

          {/* Content */}
          <div style={{ maxWidth: "600px", margin: "0 auto", padding: "20px 16px" }}>
            {/* Image */}
            {selectedItem.image_url && (
              <div style={{ marginBottom: "20px", borderRadius: "12px", overflow: "hidden", backgroundColor: "#f3f4f6" }}>
                <img 
                  src={selectedItem.image_url} 
                  alt={selectedItem.title} 
                  style={{ width: "100%", height: "auto", maxHeight: "400px", objectFit: "cover", display: "block" }}
                  onError={e => e.target.parentElement.style.display = "none"} 
                />
              </div>
            )}

            {/* Title */}
<h1 style={{ fontSize: "22px", fontWeight: "900", color: "#1f2937", lineHeight: "1.6", marginBottom: "12px", textAlign: "right" }}>
            </h1>

            {/* Date & Metadata */}
            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px", paddingBottom: "16px", borderBottom: "1px solid #e5e7eb" }}>
              <span style={{ fontSize: "12px", color: "#6b7280", fontWeight: "500" }}>📅</span>
              <span style={{ fontSize: "12px", color: "#6b7280" }}>
                {new Date(selectedItem.created_at).toLocaleDateString("ar-SY", { 
                  year: "numeric", 
                  month: "long", 
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit"
                })}
              </span>
            </div>

            {/* Content */}
            {selectedItem.content && (
              <div style={{ 
                fontSize: "15px", 
                color: "#374151", 
                lineHeight: "1.9",
                marginBottom: "24px",
                whiteSpace: "pre-wrap",
                wordWrap: "break-word",
                overflowWrap: "break-word",
                textAlign: "right",
                
              }}>
                {selectedItem.content}
              </div>
            )}

            {/* Action Buttons */}
            <div style={{ display: "flex", gap: "8px", marginTop: "24px", paddingBottom: "40px" }}>
              <a 
                href={`https://wa.me/?text=${encodeURIComponent(`📰 ${selectedItem.title}\n\n${selectedItem.content || ""}\n\n🔗 ${SITE_URL}`)}`} 
                target="_blank" 
                rel="noopener noreferrer"
                style={{ 
                  flex: 1,
                  display: "flex", 
                  alignItems: "center", 
                  justifyContent: "center",
                  gap: "6px", 
                  background: "#25D366", 
                  color: "#fff", 
                  borderRadius: "10px", 
                  padding: "12px 16px", 
                  textDecoration: "none", 
                  fontFamily: "'Cairo', sans-serif", 
                  fontSize: "13px", 
                  fontWeight: "700" 
                }}>
                📤 واتساب
              </a>
              <button 
                onClick={() => {
  navigator.clipboard.writeText(`${selectedItem.title}\n\n${selectedItem.content || ""}\n\n🔗 ${SITE_URL}`);
  alert("تم نسخ الخبر!");
}}

                style={{ 
                  flex: 1,
                  background: "#f3f4f6", 
                  color: "#374151", 
                  border: "none",
                  borderRadius: "10px", 
                  padding: "12px 16px", 
                  fontFamily: "'Cairo', sans-serif", 
                  fontSize: "13px", 
                  fontWeight: "700", 
                  cursor: "pointer" 
                }}>
                📋 نسخ
              </button>
            </div>

            {/* Admin Actions */}
            {isSuper && (
              <div style={{ paddingBottom: "20px", borderTop: "1px solid #e5e7eb", paddingTop: "20px", display: "flex", gap: "8px" }}>
                <button 
                  onClick={() => { 
                    setEditingItem(selectedItem.id); 
                    setEditForm({ title: selectedItem.title, content: selectedItem.content, image_url: selectedItem.image_url }); 
                    setSelectedNewsId(null);
                  }}
                  style={{ flex: 1, background: "#eff6ff", color: "#0284c7", border: "none", borderRadius: "8px", padding: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>
                  ✏️ تعديل
                </button>
                <button 
                  onClick={() => { 
                    if (confirm("حذف الخبر؟")) { 
                      deleteNews(selectedItem.id); 
                      setSelectedNewsId(null);
                    }
                  }}
                  style={{ flex: 1, background: "#fef2f2", color: "#dc2626", border: "none", borderRadius: "8px", padding: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>
                  🗑️ حذف
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Edit Modal ── */}
      {editingItem && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", width: "100%" }}>
            <div style={{ fontWeight: "800", fontSize: "16px", marginBottom: "14px", color: sectionColor.strong }}>✏️ تعديل الخبر</div>
            <input value={editForm.title || ""} onChange={e => setEditForm(p => ({ ...p, title: e.target.value }))} placeholder="العنوان" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
            <textarea value={editForm.content || ""} onChange={e => setEditForm(p => ({ ...p, content: e.target.value }))} placeholder="المحتوى" rows={4} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", resize: "none", boxSizing: "border-box" }} />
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
