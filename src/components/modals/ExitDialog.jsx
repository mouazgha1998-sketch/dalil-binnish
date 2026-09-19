import React from "react";

export default function ExitDialog({ visible, onConfirm, onClose }) {
  if (!visible) return null;

  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "rgba(0,0,0,0.6)",
      zIndex: 9999,
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: "24px",
      animation: "fadeInUp 0.2s ease",
    }}>
      <div style={{
        background: "#fff",
        borderRadius: "20px",
        padding: "28px 24px",
        width: "100%",
        maxWidth: "320px",
        textAlign: "center",
        boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
      }}>
        <div style={{ fontSize: "48px", marginBottom: "12px" }}>👋</div>
        <div style={{
          fontFamily: "'Cairo', sans-serif",
          fontWeight: "800",
          fontSize: "18px",
          color: "#2c3e50",
          marginBottom: "8px",
        }}>
          إضغط مرة أخرى للخروج
        </div>
        <div style={{
          fontFamily: "'Cairo', sans-serif",
          fontSize: "13px",
          color: "#888",
          marginBottom: "24px",
          lineHeight: "1.7",
        }}>
          سيتم إغلاق تطبيق دليل بنش
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            onClick={onConfirm}
            style={{
              flex: 1, padding: "13px",
              background: "linear-gradient(135deg,#e74c3c,#c0392b)",
              color: "#fff", border: "none",
              borderRadius: "12px",
              fontFamily: "'Cairo', sans-serif",
              fontWeight: "800", fontSize: "14px",
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(231,76,60,0.4)",
            }}>
            خروج 🚪
          </button>
          <button
            onClick={onClose}
            style={{
              flex: 1, padding: "13px",
              background: "#f0f0f0",
              color: "#2c3e50", border: "none",
              borderRadius: "12px",
              fontFamily: "'Cairo', sans-serif",
              fontWeight: "700", fontSize: "14px",
              cursor: "pointer",
            }}>
            تراجع
          </button>
        </div>
      </div>
    </div>
  );
}
