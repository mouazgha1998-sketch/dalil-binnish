export default function AppHeader({
  currentPage,
  pageTitle,
  onOpenDrawer,
  onOpenSearch,
  onGoHome,
  isAdmin,
  onNavigate,
  Icon,
  BanshLogo,
  NotifBell,
}) {
  return (
    <div style={{ background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)", padding: "16px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100, boxShadow: "0 8px 24px rgba(102, 126, 234, 0.3)", backdropFilter: "blur(10px)" }}>
      <button onClick={onOpenDrawer} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "12px", padding: "10px", cursor: "pointer", transition: "all 0.3s", hover: { background: "rgba(255,255,255,0.3)", transform: "scale(1.05)" } }}>
        <Icon name="menu" size={24} color="#fff" />
      </button>
      <span style={{ color: "#fff", fontWeight: "900", fontSize: "18px", letterSpacing: "0.5px", textShadow: "0 2px 8px rgba(0,0,0,0.2)", display: "flex", alignItems: "center", gap: "8px" }}><BanshLogo size={20} /> {pageTitle[currentPage] || "دليل بنش"}</span>
      <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
        <button onClick={onOpenSearch} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "12px", padding: "10px", cursor: "pointer", transition: "all 0.3s" }}>
          <Icon name="search" size={22} color="#fff" />
        </button>
        {currentPage !== "home" ? (
          <button onClick={onGoHome} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "12px", padding: "10px", cursor: "pointer", transition: "all 0.3s" }}>
            <Icon name="home" size={22} color="#fff" />
          </button>
        ) : (
          <NotifBell isAdmin={isAdmin} onNavigate={onNavigate} />
        )}
      </div>
    </div>
  );
}
