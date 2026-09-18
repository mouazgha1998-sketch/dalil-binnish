export default function NewsTicker({ text, isAdmin, onEdit, Icon }) {
  return (
    <div style={{ background: "linear-gradient(135deg, #ef5350 0%, #dc2626 100%)", color: "#fff", display: "flex", alignItems: "center", overflow: "hidden", height: "44px", boxShadow: "0 6px 20px rgba(220, 38, 38, 0.3)", animation: "glow 3s ease-in-out infinite" }}>
      <div style={{ background: "#dc2626", padding: "0 16px", height: "100%", display: "flex", alignItems: "center", fontFamily: "'Cairo', sans-serif", fontWeight: "800", fontSize: "13px", whiteSpace: "nowrap", flexShrink: 0, backdropFilter: "blur(4px)", letterSpacing: "1px", color: "#fff" }}>🔔 عاجل</div>
      <div style={{ flex: 1, overflow: "hidden" }}>
        <style>{`@keyframes ticker{0%{transform:translateX(-100%)}100%{transform:translateX(100vw)}}.ticker-text{display:inline-block;white-space:nowrap;animation:ticker 30s linear infinite;font-family:'Cairo',sans-serif;font-size:14px;font-weight:600;color:#fff}`}</style>
        <span className="ticker-text">{text}</span>
      </div>
      {isAdmin && (
        <button onClick={onEdit} style={{ background: "rgba(255,255,255,0.3)", border: "none", color: "#fff", padding: "8px 12px", cursor: "pointer", flexShrink: 0, marginLeft: "12px", borderRadius: "8px", transition: "all 0.3s" }}>
          <Icon name="edit" size={16} />
        </button>
      )}
    </div>
  );
}
