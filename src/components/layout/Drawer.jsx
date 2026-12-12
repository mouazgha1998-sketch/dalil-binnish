export default function Drawer({
  isOpen,
  onClose,
  currentPage,
  onNavigate,
  isAdmin,
  adminRole,
  adminName,
  onAdminToggle,
  darkMode,
  Icon,
  BanshLogo,
  AdminUsersManager,
}) {
  const menuItems = [
    { id: "home", label: "الرئيسية", icon: "home" },
    { id: "contacts", label: "جهات الاتصال", icon: "contacts" },
    { id: "news", label: "الأخبار", icon: "news" },
    { id: "obituary", label: "الوفيات", icon: "obituary" },
    { id: "lost", label: "المفقودات", icon: "lost" },
    { id: "ads", label: "الإعلانات", icon: "ads" },
    { id: "links", label: "روابط مهمة", icon: "links" },
    { id: "settings", label: "الإعدادات", icon: "settings" },
  ];

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1000, opacity: isOpen ? 1 : 0, pointerEvents: isOpen ? "all" : "none", transition: "opacity 0.3s" }} />
      <div style={{ position: "fixed", top: 0, right: isOpen ? 0 : "-280px", width: "280px", height: "100%", background: darkMode ? "#16213e" : "#fff", zIndex: 1001, transition: "right 0.3s ease", display: "flex", flexDirection: "column", boxShadow: "-6px 0 30px rgba(0,0,0,0.15)" }}>
        <div style={{ background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)", padding: "28px 20px 24px", color: "#fff" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ fontFamily: "'Cairo', sans-serif", fontWeight: "900", fontSize: "20px", letterSpacing: "0.5px", textShadow: "0 2px 4px rgba(0,0,0,0.1)" }}><BanshLogo size={24} /> دليل بنش</div>
              <div style={{ fontFamily: "'Cairo', sans-serif", fontSize: "12px", opacity: 0.85, marginTop: "6px", fontWeight: "500" }}>المنصة الرقمية لمدينة بنش</div>
            </div>
            <button onClick={onClose} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "10px", padding: "8px", cursor: "pointer", transition: "all 0.3s", backdropFilter: "blur(4px)" }}>
              <Icon name="close" size={20} color="#fff" />
            </button>
          </div>
          {isAdmin && adminRole === "super" && (
            <details style={{ marginTop: "12px" }}>
              <summary style={{ background: "rgba(255,255,255,0.2)", borderRadius: "10px", padding: "10px 14px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", fontSize: "12px", fontWeight: "700", color: "#fff", listStyle: "none", transition: "all 0.3s", backdropFilter: "blur(4px)" }}>
                👥 إدارة المستخدمين ▼
              </summary>
              <AdminUsersManager darkMode={darkMode} />
            </details>
          )}
          {isAdmin && (
            <div style={{ marginTop: "12px", background: "rgba(255,255,255,0.2)", borderRadius: "8px", padding: "8px 12px", fontSize: "12px", fontFamily: "'Cairo', sans-serif" }}>
              🔓 {adminName} — {adminRole === "super" ? "مدير رئيسي" : "محرر"}
            </div>
          )}
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: "12px 0" }}>
          {menuItems.map(item => (
            <button key={item.id} onClick={() => { onNavigate(item.id); onClose(); }} style={{
              width: "100%", padding: "16px 20px",
              background: currentPage === item.id ? "linear-gradient(90deg, #667eea15 0%, #764ba215 100%)" : "transparent",
              border: "none", borderRight: currentPage === item.id ? "4px solid #667eea" : "4px solid transparent",
              display: "flex", alignItems: "center", gap: "16px", cursor: "pointer",
              fontFamily: "'Cairo', sans-serif", fontSize: "15px",
              fontWeight: currentPage === item.id ? "700" : "600",
              color: currentPage === item.id ? "#667eea" : darkMode ? "#e2e8f0" : "#2c3e50",
              textAlign: "right", transition: "all 0.3s",
            }}>
              <Icon name={item.icon} size={22} color={currentPage === item.id ? "#667eea" : "#888"} />
              {item.label}
            </button>
          ))}
        </div>
        <div style={{ padding: "16px", borderTop: `1px solid ${darkMode ? "#2a3a59" : "#f0f0f0"}` }}>
          <button onClick={() => { onAdminToggle(); onClose(); }} style={{
            width: "100%", padding: "14px",
            background: isAdmin ? "linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)" : "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            border: "none", borderRadius: "14px", color: "#fff",
            fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "800", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: "10px",
            boxShadow: isAdmin ? "0 4px 15px rgba(255, 107, 107, 0.3)" : "0 4px 15px rgba(102, 126, 234, 0.3)",
            transition: "all 0.3s",
          }}>
            <Icon name="admin" size={18} color="#fff" />
            {isAdmin ? "🚪 خروج من الإدارة" : "🔐 دخول الإدارة"}
          </button>
        </div>
      </div>
    </>
  );
}
