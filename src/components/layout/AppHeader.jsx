import { SECTION_COLORS } from "@/config/sectionColors";

export default function AppHeader({
  currentPage,
  sectionId,
  titleOverride,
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
  const section = SECTION_COLORS[sectionId] || SECTION_COLORS.home;
  const headerTitle = titleOverride || pageTitle[currentPage] || "دليل بنش";

  return (
    <div style={{ background: sectionId === "home" ? section.gradient : section.strong, padding: "16px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100, boxShadow: sectionId === "home" ? "0 8px 24px rgba(102, 126, 234, 0.3)" : `0 8px 24px ${section.strong}44`, backdropFilter: "blur(10px)" }}>
      <button onClick={onOpenDrawer} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "12px", padding: "10px", cursor: "pointer", transition: "all 0.3s", hover: { background: "rgba(255,255,255,0.3)", transform: "scale(1.05)" } }}>
        <Icon name="menu" size={24} color="#fff" />
      </button>
      <span style={{ color: "#fff", fontWeight: "900", fontSize: "18px", letterSpacing: "0.5px", textShadow: "0 2px 8px rgba(0,0,0,0.2)", display: "flex", alignItems: "center", gap: "8px" }}><BanshLogo size={20} /> {headerTitle}</span>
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
