import React from "react";
import { ErrorLogger } from "@/lib/errors";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    ErrorLogger.log(error, "ErrorBoundary");
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          padding: "20px",
          background: "#fadbd8",
          border: "2px solid #c0392b",
          borderRadius: "8px",
          margin: "20px",
          textAlign: "center",
          direction: "rtl"
        }}>
          <h3 style={{ color: "#c0392b", marginBottom: "10px" }}>⚠️ حدث خطأ</h3>
          <p style={{ color: "#922b21", marginBottom: "10px" }}>
            عذراً، حدث خطأ غير متوقع. يرجى تحديث الصفحة أو المحاولة لاحقاً.
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{
              background: "#c0392b",
              color: "white",
              border: "none",
              padding: "10px 20px",
              borderRadius: "6px",
              cursor: "pointer",
              fontFamily: "'Cairo', sans-serif"
            }}
          >
            تحديث الصفحة
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
