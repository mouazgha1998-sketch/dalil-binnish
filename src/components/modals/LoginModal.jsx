import React from "react";

export default function LoginModal({ visible, form, onChange, onSubmit, onClose }) {
  if (!visible) return null;

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
      <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", width: "100%" }}>
        <div style={{ textAlign: "center", marginBottom: "20px" }}>
          <div style={{ fontSize: "48px", marginBottom: "8px" }}>🔐</div>
          <div style={{ fontWeight: "800", fontSize: "18px", color: "#8e44ad", fontFamily: "'Cairo', sans-serif" }}>دخول الإدارة</div>
        </div>
        <input
          type="text"
          value={form.username}
          onChange={(e) => onChange({ ...form, username: e.target.value })}
          placeholder="اسم المستخدم"
          style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1.5px solid #ddd", fontFamily: "'Cairo', sans-serif", fontSize: "13px", marginBottom: "10px", boxSizing: "border-box" }}
        />
        <input
          type="password"
          value={form.password}
          onChange={(e) => onChange({ ...form, password: e.target.value })}
          placeholder="كلمة المرور"
          style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1.5px solid #ddd", fontFamily: "'Cairo', sans-serif", fontSize: "13px", marginBottom: "16px", boxSizing: "border-box" }}
        />
        <div style={{ display: "flex", gap: "8px" }}>
          <button onClick={onSubmit}
            style={{ flex: 1, padding: "12px", background: "#8e44ad", color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>
            دخول
          </button>
          <button onClick={onClose}
            style={{ flex: 1, padding: "12px", background: "#f0f0f0", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
}
