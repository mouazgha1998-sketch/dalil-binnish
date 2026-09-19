import React from "react";

export default function EditBannerModal({ visible, value, onChange, onSave, onClose }) {
  if (!visible) return null;

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
      <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", width: "100%" }}>
        <div style={{ fontWeight: "800", marginBottom: "12px", fontSize: "15px" }}>✏️ إشعار خاص</div>
        <textarea value={value} onChange={(e) => onChange(e.target.value)}
          placeholder="مثال: حان وقت صلاة الخسوف — اتجهوا للمساجد" rows={3}
          style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1.5px solid #ddd", fontFamily: "'Cairo', sans-serif", fontSize: "13px", resize: "none", boxSizing: "border-box" }} />
        <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
          <button onClick={onSave}
            style={{ flex: 1, padding: "12px", background: "#1a8a4a", color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>حفظ</button>
          <button onClick={onClose}
            style={{ flex: 1, padding: "12px", background: "#f0f0f0", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
        </div>
      </div>
    </div>
  );
}
