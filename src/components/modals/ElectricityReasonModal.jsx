import React from "react";

export default function ElectricityReasonModal({ visible, value, onChange, onConfirm, onClose }) {
  if (!visible) return null;

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
      <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", width: "100%" }}>
        <div style={{ fontWeight: "800", marginBottom: "6px", fontSize: "16px", color: "#e74c3c" }}>⚡ سبب قطع الكهرباء</div>
        <div style={{ fontSize: "12px", color: "#888", marginBottom: "14px", fontFamily: "'Cairo', sans-serif" }}>اكتب سبب الانقطاع (اختياري)</div>
        <textarea value={value} onChange={(e) => onChange(e.target.value)}
          placeholder="مثال: صيانة في الشبكة • أعمال حفر • عطل مفاجئ..." rows={3}
          style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1.5px solid #f0b27a", fontFamily: "'Cairo', sans-serif", fontSize: "13px", resize: "none", boxSizing: "border-box", marginBottom: "12px" }} />
        <div style={{ display: "flex", gap: "8px" }}>
          <button onClick={onConfirm}
            style={{ flex: 1, padding: "12px", background: "#e74c3c", color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>
            تأكيد القطع ⚡
          </button>
          <button onClick={onClose}
            style={{ flex: 1, padding: "12px", background: "#f0f0f0", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
        </div>
      </div>
    </div>
  );
}
