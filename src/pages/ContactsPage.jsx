import React, { useEffect, useState } from "react";
import { MOCK_CATEGORIES, MOCK_CONTACTS, SITE_URL } from "@/config/constants";
import { supabase } from "@/lib/supabase";
import { getCache, setCache, clearCache } from "@/lib/cache";
import { getErrorMessage } from "@/lib/errors";
import { canDo } from "@/lib/auth";
import { savePendingRequest } from "@/lib/pendingRequests";
import Icon from "@/components/common/Icon";
import { SECTION_COLORS } from "@/config/sectionColors";

function getCategoryIcon(categoryName) {
  const name = String(categoryName || "");
  if (name.includes("صيدل")) return "pharmacy";
  if (name.includes("بلدي") || name.includes("خدمات")) return "city";
  if (name.includes("إسعاف") || name.includes("طوارئ")) return "phone";
  if (name.includes("مشافي") || name.includes("مشفى") || name.includes("مستشفى") || name.includes("عياد")) return "contacts";
  return "contacts";
}

export default function ContactsPage({ isAdmin, adminRole, editorPerms }) {
  const sectionColor = SECTION_COLORS.contacts;
  const [categories, setCategories] = useState([]);
  const [contacts,   setContacts]   = useState([]);
  const [search,     setSearch]     = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [copied,     setCopied]     = useState(null);
  const [toast,      setToast]      = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [showAddCat, setShowAddCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [addingContact, setAddingContact] = useState(null);
  const [newContact, setNewContact] = useState({ name: "", phone: "", description: "" });
  const [editingContactId, setEditingContactId] = useState(null);
  const [savingContact, setSavingContact] = useState(false);
  const [selectedContact, setSelectedContact] = useState(null);

  const canEdit = canDo("contacts", isAdmin, adminRole, editorPerms);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    const cc = getCache("categories"), co = getCache("contacts");
    if (cc && co) { setCategories(cc); setContacts(co); setLoading(false); return; }
    const cats = await supabase("categories", "GET", null, "?order=id");
    const cons = await supabase("contacts",   "GET", null, "");
    if (cats && cats.length > 0) {
      setCategories(cats); setContacts(cons || []);
      setCache("categories", cats); setCache("contacts", cons || []);
    } else { setCategories(MOCK_CATEGORIES); setContacts(MOCK_CONTACTS); }
    setLoading(false);
  }

  const copyNumber = (phone, id) => {
    navigator.clipboard.writeText(phone).then(() => {
      setCopied(id); setToast(phone);
      setTimeout(() => { setCopied(null); setToast(null); }, 2000);
    });
  };

  const addCategory = async () => {
    if (!newCatName.trim()) return;
    const res = await supabase("categories", "POST", { name: newCatName });
    if (res) loadData(); else setCategories(p => [...p, { id: Date.now(), name: newCatName }]);
    setNewCatName(""); setShowAddCat(false);
  };

  const deleteCategory = async id => {
    if (!confirm("حذف القائمة بالكامل؟")) return;
    await supabase("contacts",   "DELETE", null, `?category_id=eq.${id}`);
    await supabase("categories", "DELETE", null, `?id=eq.${id}`);
    loadData();
  };

  const buildContactBody = (catId, values = newContact) => {
    const base = {
      name: values.name?.trim(),
      phone: values.phone?.trim(),
      category_id: catId,
    };
    if (values.description && values.description.trim()) {
      base.description = values.description.trim();
    }
    return base;
  };

  const addContact = async catId => {
    if (!newContact.name || !newContact.phone) { alert('الاسم والرقم مطلوبان'); return; }
    setSavingContact(true);
    try {
      const body = buildContactBody(catId, newContact);

      async function saveWithFallback(method, requestBody, filter) {
        try {
          return await supabase("contacts", method, requestBody, filter);
        } catch (err) {
          const msg = String(err?.message || "");
          if (msg.includes("description") || msg.includes("column") || msg.includes("does not exist")) {
            const safeBody = { ...requestBody };
            delete safeBody.description;
            return await supabase("contacts", method, safeBody, filter);
          }
          throw err;
        }
      }

      if (editingContactId) {
        console.log('Updating contact', editingContactId, body);
        await saveWithFallback("PATCH", body, `?id=eq.${editingContactId}`);
        setEditingContactId(null);
      } else {
        console.log('Creating contact', body);
        try {
          const res = await saveWithFallback("POST", body, "");
          console.log('Supabase POST response:', res);
          if (!res) setContacts(p => [...p, { id: Date.now(), ...newContact, category_id: catId }]);
        } catch (err) {
          console.warn('POST failed, saving pending locally', err);
          savePendingRequest({ table: 'contacts', method: 'POST', body: { ...body }, filter: '' });
          setContacts(p => [...p, { id: Date.now(), ...newContact, category_id: catId, _pending: true }]);
        }
      }
      setNewContact({ name: "", phone: "", description: "" }); setAddingContact(null);
      clearCache("contacts"); clearCache("categories");
      await loadData();
    } catch (e) {
      console.error('Failed to save contact:', e);
      alert(getErrorMessage(e));
    } finally {
      setSavingContact(false);
    }
  };

  const deleteContact = async id => {
    if (!confirm("حذف جهة الاتصال؟")) return;
    await supabase("contacts", "DELETE", null, `?id=eq.${id}`);
    clearCache("contacts"); clearCache("categories");
    loadData();
  };

  const query = search.trim().toLocaleLowerCase();
  const filtered = contacts.filter(c =>
    `${c.name || ""} ${c.phone || ""}`.toLocaleLowerCase().includes(query)
  );
  const orderedCategories = [...categories].sort((a, b) => {
    const aEmpty = !contacts.some(contact => contact.category_id === a.id);
    const bEmpty = !contacts.some(contact => contact.category_id === b.id);
    return Number(aEmpty) - Number(bEmpty);
  });
  const selectedCategory = categories.find(category => category.id === selectedCategoryId);
  const searchResultsByCategory = orderedCategories
    .map(category => ({
      category,
      contacts: filtered.filter(contact => contact.category_id === category.id),
    }))
    .filter(group => group.contacts.length > 0);
  const renderAddContactForm = categoryId => (
    <div style={{ padding: "12px 16px", background: "#f0faf5", borderTop: "1px solid #e8e8e8" }}>
      <input value={newContact.name} onChange={e => setNewContact(p => ({ ...p, name: e.target.value }))} placeholder="الاسم"
        style={{ width: "100%", padding: "8px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "6px", boxSizing: "border-box" }} />
      <input value={newContact.phone} onChange={e => setNewContact(p => ({ ...p, phone: e.target.value }))} placeholder="رقم الهاتف" type="tel"
        style={{ width: "100%", padding: "8px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
      <textarea value={newContact.description} onChange={e => setNewContact(p => ({ ...p, description: e.target.value }))} placeholder="وصف جهة الاتصال (اختياري)" rows={2}
        style={{ width: "100%", padding: "8px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
      <div style={{ display: "flex", gap: "8px" }}>
        <button onClick={() => addContact(categoryId)} disabled={savingContact} style={{ flex: 1, padding: "8px", background: savingContact ? "#94d3b6" : sectionColor.strong, color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", cursor: savingContact ? "not-allowed" : "pointer", fontWeight: "700" }}>
          {savingContact ? "جاري الحفظ..." : editingContactId ? "حفظ التعديل" : "حفظ"}
        </button>
        <button onClick={() => { setAddingContact(null); setNewContact({ name: "", phone: "", description: "" }); setEditingContactId(null); }} style={{ flex: 1, padding: "8px", background: "#e8e8e8", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
      </div>
    </div>
  );
  const renderContact = c => (
    <div key={c.id} onClick={() => setSelectedContact(c)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", borderTop: "1px solid #f0f0f0", background: "#f8f9fa", margin: "8px 0", borderRadius: "8px", transition: "all 0.3s", cursor: "pointer" }}>
      <div>
        <div style={{ fontWeight: "800", fontSize: "14px", color: "#2c3e50" }}>{c.name}</div>
        <div style={{ fontSize: "13px", color: "#059669", marginTop: "4px", direction: "ltr", textAlign: "right", fontFamily: "monospace", fontWeight: "600" }}>{c.phone}</div>
      </div>
      <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
        <button onClick={event => { event.stopPropagation(); copyNumber(c.phone, c.id); }} style={{ background: copied === c.id ? "linear-gradient(135deg, #059669 0%, #047857 100%)" : "rgba(5, 150, 105, 0.1)", border: `2px solid ${copied === c.id ? "#059669" : "#059669"}`, borderRadius: "10px", padding: "8px 10px", cursor: "pointer", transition: "all 0.3s", boxShadow: copied === c.id ? "0 4px 12px rgba(5, 150, 105, 0.3)" : "none" }}>
          <Icon name={copied === c.id ? "check" : "copy"} size={16} color={copied === c.id ? "#fff" : "#667eea"} />
        </button>
        <a onClick={event => event.stopPropagation()} href={`tel:${c.phone}`} style={{ background: "linear-gradient(135deg, #059669 0%, #047857 100%)", border: "none", borderRadius: "10px", padding: "8px 10px", display: "flex", alignItems: "center", textDecoration: "none", boxShadow: "0 4px 12px rgba(5, 150, 105, 0.3)", cursor: "pointer", transition: "all 0.3s" }}>
          <Icon name="phone" size={16} color="#fff" />
        </a>
        {canEdit && <button onClick={event => { event.stopPropagation(); deleteContact(c.id); }} style={{ background: "rgba(238, 90, 111, 0.1)", border: "2px solid #ee5a6f", borderRadius: "10px", padding: "8px 10px", cursor: "pointer", transition: "all 0.3s" }}><Icon name="trash" size={16} color="#ee5a6f" /></button>}
      </div>
    </div>
  );

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <style>{`
        .contacts-category-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }
        @media (min-width: 768px) {
          .contacts-category-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }
      `}</style>
      {selectedContact && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setSelectedContact(null)}>
          <div onClick={e => e.stopPropagation()} style={{ width: "92%", maxWidth: "480px", background: "#fff", borderRadius: "12px", padding: "18px", boxShadow: "0 20px 60px rgba(2,6,23,0.4)", fontFamily: "'Cairo', sans-serif" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <div style={{ fontWeight: "900", fontSize: "18px" }}>{selectedContact.name}</div>
              <button onClick={() => setSelectedContact(null)} style={{ background: "transparent", border: "none", fontSize: "20px", cursor: "pointer" }}>✕</button>
            </div>
            <div style={{ color: "#334155", marginBottom: "12px", fontSize: "14px" }}>{selectedContact.description || "لا يوجد وصف متاح"}</div>
            <div style={{ display: "flex", gap: "8px" }}>
              <a href={`https://wa.me/${selectedContact.phone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer" style={{ flex: 1, textDecoration: "none" }}>
                <button style={{ width: "100%", padding: "12px", background: "#25D366", color: "#fff", border: "none", borderRadius: "10px", fontWeight: "800", cursor: "pointer" }}>
                  افتح محادثة واتساب
                </button>
              </a>
              <a href={`tel:${selectedContact.phone}`} style={{ textDecoration: "none" }}>
                <button style={{ padding: "12px", background: sectionColor.primary, color: "#fff", border: "none", borderRadius: "10px", fontWeight: "800", cursor: "pointer" }}>
                  اتصال
                </button>
              </a>
            </div>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`📞 ${selectedContact.name}\n${selectedContact.phone}\n\nللمزيد من خدمات وأخبار بنش، تفضل بزيارة موقع دليل بنش:\n${SITE_URL}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: "block", marginTop: "8px", textDecoration: "none" }}
            >
              <button style={{ width: "100%", padding: "12px", background: "#128C7E", color: "#fff", border: "none", borderRadius: "10px", fontWeight: "800", cursor: "pointer" }}>
                📤 مشاركة جهة الاتصال
              </button>
            </a>
            {canEdit && (
              <div style={{ marginTop: "12px", display: "flex", gap: "8px" }}>
                <button onClick={() => { setEditingContactId(selectedContact.id); setSelectedCategoryId(selectedContact.category_id); setSearch(""); setSelectedContact(null); setAddingContact(selectedContact.category_id); setNewContact({ name: selectedContact.name, phone: selectedContact.phone, description: selectedContact.description || "" }); }} style={{ flex: 1, padding: "10px", background: "#f59e0b", color: "#fff", border: "none", borderRadius: "8px", fontWeight: "800", cursor: "pointer" }}>تعديل</button>
                <button onClick={() => { if (confirm('حذف جهة الاتصال؟')) { deleteContact(selectedContact.id); setSelectedContact(null); } }} style={{ flex: 1, padding: "10px", background: "#ef4444", color: "#fff", border: "none", borderRadius: "8px", fontWeight: "800", cursor: "pointer" }}>حذف</button>
              </div>
            )}
          </div>
        </div>
      )}
      {toast && (
        <div style={{ position: "fixed", bottom: "30px", left: "50%", transform: "translateX(-50%)", background: "#27ae60", color: "#fff", padding: "12px 24px", borderRadius: "30px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", fontSize: "14px", zIndex: 9999, boxShadow: "0 4px 20px rgba(0,0,0,.25)", animation: "fadeInUp .3s ease", whiteSpace: "nowrap" }}>
          ✅ تم نسخ الرقم: {toast}
        </div>
      )}
      <input value={search} onChange={e => { setSearch(e.target.value); if (e.target.value.trim()) setSelectedCategoryId(null); }} placeholder="🔍 ابحث عن اسم أو رقم..."
        style={{ width: "100%", padding: "12px 16px", borderRadius: "12px", border: "2px solid #e8e8e8", fontFamily: "'Cairo', sans-serif", fontSize: "14px", outline: "none", boxSizing: "border-box", background: "#f8f9fa", marginBottom: "16px" }} />
      {canEdit && (
        <button onClick={() => setShowAddCat(true)} style={{ width: "100%", padding: "12px", background: sectionColor.gradient, color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginBottom: "16px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
          <Icon name="plus" size={18} /> إضافة قائمة جديدة
        </button>
      )}
      {showAddCat && (
        <div style={{ background: "#ebf5fb", borderRadius: "12px", padding: "14px", marginBottom: "14px", border: "2px solid #aed6f1" }}>
          <input value={newCatName} onChange={e => setNewCatName(e.target.value)} placeholder="اسم القائمة الجديدة"
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #aed6f1", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box" }} />
          <div style={{ display: "flex", gap: "8px" }}>
            <button onClick={addCategory} style={{ flex: 1, padding: "10px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", cursor: "pointer", fontWeight: "700" }}>حفظ</button>
            <button onClick={() => setShowAddCat(false)} style={{ flex: 1, padding: "10px", background: "#e8e8e8", color: "#555", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
          </div>
        </div>
      )}
      {loading ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div>
      ) : query ? (
        <section>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
            <button type="button" onClick={() => { setSearch(""); setSelectedCategoryId(null); }} style={{ padding: "9px 13px", border: 0, borderRadius: "9px", background: sectionColor.strong, color: "#fff", font: "inherit", fontWeight: 700, cursor: "pointer" }}>← رجوع إلى التصنيفات</button>
            <h2 style={{ margin: 0, color: sectionColor.strong, fontSize: "17px" }}>نتائج البحث</h2>
          </div>
          {searchResultsByCategory.length === 0 ? (
            <div style={{ padding: "20px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "12px" }}>لا توجد نتائج مطابقة.</div>
          ) : searchResultsByCategory.map(({ category, contacts: categoryContacts }) => (
            <section key={category.id} style={{ marginBottom: "16px" }}>
              <h3 style={{ margin: "0 0 8px", color: sectionColor.strong, fontSize: "15px" }}>{category.name}</h3>
              {categoryContacts.map(renderContact)}
            </section>
          ))}
        </section>
      ) : selectedCategory ? (
        <section>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
            <button type="button" onClick={() => { setSelectedCategoryId(null); setAddingContact(null); setEditingContactId(null); }} style={{ padding: "9px 13px", border: 0, borderRadius: "9px", background: sectionColor.strong, color: "#fff", font: "inherit", fontWeight: 700, cursor: "pointer" }}>← رجوع إلى التصنيفات</button>
            <h2 style={{ flex: 1, margin: 0, color: sectionColor.strong, fontSize: "18px" }}>{selectedCategory.name}</h2>
            {canEdit && (
              <>
                <button type="button" onClick={() => { setAddingContact(selectedCategory.id); setEditingContactId(null); setNewContact({ name: "", phone: "", description: "" }); }} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "9px 12px", border: 0, borderRadius: "9px", background: sectionColor.gradient, color: "#fff", font: "inherit", fontWeight: 700, cursor: "pointer" }}>
                  <Icon name="plus" size={16} color="#fff" /> إضافة جهة
                </button>
                <button type="button" aria-label="حذف التصنيف" onClick={() => deleteCategory(selectedCategory.id)} style={{ padding: "9px", border: 0, borderRadius: "9px", background: "#fdedec", cursor: "pointer" }}>
                  <Icon name="trash" size={16} color="#c0392b" />
                </button>
              </>
            )}
          </div>
          {addingContact === selectedCategory.id && renderAddContactForm(selectedCategory.id)}
          {(() => {
            const categoryContacts = contacts.filter(contact => contact.category_id === selectedCategory.id);
            return categoryContacts.length === 0
              ? <div style={{ padding: "24px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "12px" }}>لا توجد أرقام بعد</div>
              : categoryContacts.map(renderContact);
          })()}
        </section>
      ) : (
        <div className="contacts-category-grid">
          {orderedCategories.map(category => {
            const count = contacts.filter(contact => contact.category_id === category.id).length;
            const empty = count === 0;
            return (
              <article key={category.id} style={{ position: "relative", minWidth: 0, border: `1px solid ${empty ? "#e5e7eb" : "#a7f3d0"}`, borderRadius: "14px", background: empty ? "#f3f4f6" : "#fff", opacity: empty ? 0.66 : 1, boxShadow: empty ? "none" : "0 4px 14px rgba(5,150,105,.08)" }}>
                <button type="button" onClick={() => setSelectedCategoryId(category.id)} style={{ width: "100%", minHeight: "126px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "8px", padding: "14px 10px", border: 0, borderRadius: "14px", background: "transparent", color: empty ? "#6b7280" : "#1f2937", font: "inherit", cursor: "pointer" }}>
                  <span style={{ width: "46px", height: "46px", display: "grid", placeItems: "center", borderRadius: "13px", background: empty ? "#e5e7eb" : "#d1fae5" }}>
                    <Icon name={getCategoryIcon(category.name)} size={24} color={empty ? "#9ca3af" : sectionColor.strong} />
                  </span>
                  <strong style={{ textAlign: "center", fontSize: "14px", lineHeight: 1.4 }}>{category.name}</strong>
                  <span style={{ color: empty ? "#9ca3af" : sectionColor.strong, fontSize: "12px", fontWeight: 700 }}>{count} جهة</span>
                </button>
                {canEdit && (
                  <button type="button" aria-label={`حذف تصنيف ${category.name}`} onClick={() => deleteCategory(category.id)} style={{ position: "absolute", top: "7px", left: "7px", padding: "6px", border: 0, borderRadius: "7px", background: "#fdedec", cursor: "pointer" }}>
                    <Icon name="trash" size={14} color="#c0392b" />
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
