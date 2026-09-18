import { useEffect } from "react";

export default function ErrorAlert({ message, onClose, duration = 5000 }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [message, onClose, duration]);

  if (!message) return null;

  return (
    <div style={{
      position: "fixed",
      bottom: "20px",
      left: "20px",
      right: "20px",
      background: "#c0392b",
      color: "white",
      padding: "16px",
      borderRadius: "8px",
      boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
      direction: "rtl",
      fontFamily: "'Cairo', sans-serif",
      fontSize: "14px",
      zIndex: 9999,
      animation: "slideIn 0.3s ease-out",
      display: "flex",
      alignItems: "center",
      gap: "12px",
    }}>
      <span style={{ fontSize: "18px" }}>❌</span>
      <div>{message}</div>
      <button
        onClick={onClose}
        style={{
          background: "rgba(255,255,255,0.3)",
          border: "none",
          color: "white",
          cursor: "pointer",
          padding: "4px 8px",
          borderRadius: "4px",
          marginLeft: "auto"
        }}
      >
        ✕
      </button>
    </div>
  );
}
