export default function AlertBanner({ value, isAdmin, onEdit, onClear }) {
  if (!value || !value.trim()) {
    return isAdmin ? <div onClick={onEdit} style={{ background: "linear-gradient(135deg, #d1fae5 0%, #a7f3d0)", color: "#059669", textAlign: "center", padding: "12px", fontSize: "12px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", fontWeight: "700", borderBottom: "2px solid #6ee7b7", transition: "all 0.3s" }}>➕ إضافة إشعار خاص (صلاة، طارئ...)</div> : null;
  }
  let text = value;
  let url = "";
  try { const parsed = JSON.parse(value); text = parsed.text; url = parsed.url || ""; } catch {}
  const content = <div style={{ background: "linear-gradient(135deg, #10b981 0%, #059669 100%)", color: "#fff", padding: "14px 16px", textAlign: "center", fontFamily: "'Cairo', sans-serif", fontWeight: "700", fontSize: "14px", display: "flex", alignItems: "center", justifyContent: "center", gap: "12px", boxShadow: "0 4px 12px rgba(16, 185, 129, 0.3)", animation: "pulse 2s infinite", cursor: url ? "pointer" : "default", textDecoration: "none" }}><span>🎯 {text}</span>{url && <span style={{ fontSize: "11px", background: "rgba(255,255,255,0.25)", borderRadius: "6px", padding: "2px 8px" }}>اضغط للانتقال ↗</span>}{isAdmin && <button onClick={e => { e.preventDefault(); e.stopPropagation(); onClear(); }} style={{ background: "rgba(255,255,255,0.3)", border: "none", borderRadius: "8px", color: "#fff", padding: "4px 12px", cursor: "pointer", fontSize: "12px", fontFamily: "'Cairo', sans-serif", fontWeight: "600" }}>✕ مسح</button>}</div>;
  return url ? <a href={url} target="_blank" rel="noopener noreferrer" style={{ display: "block", textDecoration: "none" }}>{content}</a> : content;
}
