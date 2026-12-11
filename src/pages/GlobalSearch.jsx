import { useEffect, useRef, useState } from "react";

export default function GlobalSearch({ onClose, onNavigate, supabase, Icon }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  async function doSearch(q) {
    if (!q.trim()) { setResults(null); return; }
    setLoading(true);
const [contacts, news, obituaries, ads, lost, drivers, links] = await Promise.all([
      supabase("contacts",         "GET", null, `?or=(name.ilike.*${q}*,phone.ilike.*${q}*)`),
      supabase("news",             "GET", null, `?or=(title.ilike.*${q}*,content.ilike.*${q}*)&limit=5`),
      supabase("obituaries",       "GET", null, `?name=ilike.*${q}*&limit=5`),
      supabase("ads",              "GET", null, `?or=(title.ilike.*${q}*,description.ilike.*${q}*)&status=eq.approved&limit=5`),
      supabase("lost_found",       "GET", null, `?or=(title.ilike.*${q}*,description.ilike.*${q}*)&status=eq.approved&limit=5`),
      supabase("transport_drivers","GET", null, `?or=(name.ilike.*${q}*,phone.ilike.*${q}*)&limit=5`),
      supabase("links", "GET", null, `?title=ilike.*${q}*&limit=5`),
    ]);
    setResults({
      contacts:   contacts   || [],
      news:       news       || [],
      obituaries: obituaries || [],
      ads:        ads        || [],
      lost:       lost       || [],
      drivers:    drivers    || [],
      links:      links      || [],
    });
    setLoading(false);
  }

  useEffect(() => {
    const t = setTimeout(() => doSearch(query), 400);
    return () => clearTimeout(t);
  }, [query]);

  const totalResults = results
    ? Object.values(results).reduce((a, arr) => a + arr.length, 0)
    : 0;

  const sections = [
    { key: "contacts",   label: "جهات الاتصال", nav: "contacts",  color: "#2980b9", emoji: "📞" },
    { key: "news",       label: "الأخبار", nav: "news",      color: "#8e44ad", emoji: "📰" },
    { key: "obituaries", label: "الوفيات", nav: "obituary",  color: "#2c3e50", emoji: "🕯️" },
    { key: "ads",        label: "الإعلانات", nav: "ads",       color: "#27ae60", emoji: "📢" },
    { key: "lost",       label: "المفقودات", nav: "lost",      color: "#d35400", emoji: "🔍" },
    { key: "drivers",    label: "السائقين", nav: "transport", color: "#1a5276", emoji: "🚕" },
    { key: "links",      label: "روابط مهمة", nav: "links",     color: "#c0392b", emoji: "🔗" },
  ];

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 3000, display: "flex", flexDirection: "column" }}>
      {/* Search Header */}
      <div style={{ background: "linear-gradient(135deg, #1a5276, #2980b9)", padding: "12px 16px", display: "flex", gap: "10px", alignItems: "center" }}>
        <div style={{ flex: 1, position: "relative" }}>
          <input ref={inputRef} value={query} onChange={e => setQuery(e.target.value)}
            placeholder="ابحث عن أي شيء..."
            style={{ width: "100%", padding: "11px 16px 11px 40px", borderRadius: "12px", border: "none", fontFamily: "'Cairo', sans-serif", fontSize: "14px", outline: "none", boxSizing: "border-box" }} />
          <div style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" }}>
            <Icon name="search" size={16} color="#888" />
          </div>
        </div>
        <button onClick={onClose} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "10px", padding: "10px", cursor: "pointer" }}>
          <Icon name="close" size={20} color="#fff" />
        </button>
      </div>

      {/* Results */}
      <div style={{ flex: 1, overflowY: "auto", background: "#f5f6fa", padding: "12px" }}>
        {!query.trim() && (
          <div style={{ textAlign: "center", padding: "60px 20px", color: "#c8d97a", fontFamily: "'Cairo', sans-serif" }}>
            <div style={{ fontSize: "48px", marginBottom: "12px" }}>🔎</div>
            <div style={{ fontWeight: "700", fontSize: "15px" }}>ابحث عن أي شيء تريد</div>
            <div style={{ fontSize: "13px", marginTop: "6px", color: "#e8a0a0", fontStyle: "italic" }}>
              ابدأ بكتابة كلمة مفتاحية للبحث داخل جميع الأقسام
            </div>
          </div>
        )}
        {loading && (
          <div style={{ textAlign: "center", padding: "40px", color: "#888", fontFamily: "'Cairo', sans-serif" }}>
            جاري البحث...
          </div>
        )}
        {results && !loading && totalResults === 0 && (
          <div style={{ textAlign: "center", padding: "60px 20px", color: "#aaa", fontFamily: "'Cairo', sans-serif" }}>
            <div style={{ fontSize: "40px", marginBottom: "12px" }}>🔍</div>
            <div style={{ fontWeight: "700" }}>لا توجد نتائج مطابقة لـ "{query}"</div>
          </div>
        )}
        {results && !loading && sections.map(sec => {
          const items = results[sec.key];
          if (!items || items.length === 0) return null;
          return (
            <div key={sec.key} style={{ marginBottom: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                <div style={{ fontFamily: "'Cairo', sans-serif", fontWeight: "800", fontSize: "13px", color: sec.color }}>
                  {sec.label} ({items.length})
                </div>
                <button onClick={() => { onNavigate(sec.nav); onClose(); }}
                  style={{ background: "none", border: "none", color: sec.color, fontFamily: "'Cairo', sans-serif", fontSize: "12px", cursor: "pointer", fontWeight: "700" }}>
                  الانتقال إلى القسم
                </button>
              </div>
              {items.map(item => (
                <div key={item.id} onClick={() => { onNavigate(sec.nav); onClose(); }}
                  style={{ background: "#fff", borderRadius: "10px", padding: "12px 14px", marginBottom: "8px", cursor: "pointer", border: `1.5px solid ${sec.color}22`, display: "flex", alignItems: "center", gap: "10px" }}>
                  <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: `${sec.color}15`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: "18px" }}>
                    {sec.emoji}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: "'Cairo', sans-serif", fontWeight: "700", fontSize: "13px", color: "#2c3e50", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {item.name || item.title}
                    </div>
                    {(item.phone || item.content || item.description) && (
                      <div style={{ fontFamily: "'Cairo', sans-serif", fontSize: "12px", color: "#888", marginTop: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {item.phone || item.content || item.description}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
