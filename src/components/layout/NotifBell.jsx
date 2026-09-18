import { useEffect, useState } from "react";

export default function NotifBell({ isAdmin, onNavigate, supabase, relativeTime, Icon }) {
  const [notifs, setNotifs] = useState([]);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("notif_seen") || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => { loadNotifs(); }, []);

  async function loadNotifs() {
    const data = await supabase("notifications", "GET", null, "?order=created_at.desc&limit=20");
    setNotifs(data || []);
  }

  const unseen = notifs.filter(n => !seen.includes(n.id)).length;
  const sectionLabels = { contacts: "جهات الاتصال", news: "الأخبار", obituary: "الوفيات", lost: "المفقودات", ads: "الإعلانات", links: "روابط مهمة", transport: "التوصيل", electricity: "الكهرباء" };
  const sectionNav = { contacts: "contacts", news: "news", obituary: "obituary", lost: "lost", ads: "ads", links: "links", transport: "transport", electricity: "home" };

  function markAllSeen() {
    const allIds = notifs.map(n => n.id);
    setSeen(allIds);
    localStorage.setItem("notif_seen", JSON.stringify(allIds));
  }

  function handleNotifClick(notification) {
    setOpen(false);
    const target = sectionNav[notification.section];
    if (target && notification.section !== "general") onNavigate(target);
  }

  return (
    <div style={{ position: "relative" }}>
      <button onClick={() => { setOpen(!open); if (!open) { markAllSeen(); loadNotifs(); } }} style={{ background: "rgba(255,255,255,.15)", border: "none", borderRadius: "10px", padding: "8px", cursor: "pointer", position: "relative" }}>
        <Icon name="bell" size={20} color="#fff" />
        {unseen > 0 && <span style={{ position: "absolute", top: "2px", left: "2px", background: "#e74c3c", color: "#fff", borderRadius: "50%", width: "17px", height: "17px", fontSize: "10px", fontWeight: "800", display: "flex", alignItems: "center", justifyContent: "center" }}>{unseen}</span>}
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 999 }} />
          <div style={{ position: "absolute", top: "44px", left: "-10px", width: "290px", background: "#fff", borderRadius: "14px", boxShadow: "0 8px 30px rgba(0,0,0,.15)", zIndex: 1000, overflow: "hidden", border: "1px solid #eee" }}>
            <div style={{ padding: "12px 16px", background: "linear-gradient(135deg,#1a5276,#2980b9)", color: "#fff", fontWeight: "800", fontSize: "14px", fontFamily: "'Cairo', sans-serif" }}>🔔 الإشعارات</div>
            <div style={{ maxHeight: "350px", overflowY: "auto" }}>
              {notifs.length === 0 ? <div style={{ padding: "30px", textAlign: "center", color: "#aaa", fontSize: "13px", fontFamily: "'Cairo', sans-serif" }}>لا توجد إشعارات</div> :
                notifs.map(notification => (
                  <div key={notification.id} onClick={() => handleNotifClick(notification)} style={{ padding: "12px 16px", borderBottom: "1px solid #f5f5f5", background: seen.includes(notification.id) ? "#fff" : "#ebf5fb", fontFamily: "'Cairo', sans-serif", cursor: sectionNav[notification.section] ? "pointer" : "default" }}>
                    <div style={{ fontWeight: "700", fontSize: "13px", color: "#2c3e50", marginBottom: "3px" }}>{notification.title}</div>
                    {notification.body && <div style={{ fontSize: "12px", color: "#666", lineHeight: "1.5", marginBottom: "4px" }}>{notification.body}</div>}
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <span style={{ fontSize: "11px", color: "#aaa" }}>{relativeTime(notification.created_at)}</span>
                      {notification.section && sectionLabels[notification.section] && <span style={{ background: "#ebf5fb", color: "#2980b9", borderRadius: "20px", padding: "1px 8px", fontSize: "10px" }}>{sectionLabels[notification.section]}</span>}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
