import React, { useEffect, useRef, useState } from "react";
import { SITE_URL } from "@/config/constants";
import { supabase } from "@/lib/supabase";
import { getCache, setCache, clearCache } from "@/lib/cache";
import { getErrorMessage } from "@/lib/errors";
import { canDo } from "@/lib/auth";
import { savePendingRequest } from "@/lib/pendingRequests";
import { relativeTime } from "@/lib/date";
import Icon from "@/components/common/Icon";
import BanshLogo from "@/components/common/BanshLogo";

export default function SettingsPage({ isAdmin, adminRole, darkMode, setDarkMode, editorPerms, setEditorPerms, onNavigate }) {
  const [activeSection, setActiveSection] = useState(null);
  const [contactMsg, setContactMsg] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [sending, setSending] = useState(false);

  const bg = darkMode ? "#1a1a2e" : "#f5f6fa";
  const cardBg = darkMode ? "#16213e" : "#fff";
  const textColor = darkMode ? "#e0e0e0" : "#2c3e50";
  const subColor = darkMode ? "#aaa" : "#888";
  const borderColor = darkMode ? "#2a2a4a" : "#f0f0f0";

  async function sendMessage() {
    if (!contactMsg.trim()) return alert("الرسالة مطلوبة!");
    setSending(true);
    await supabase("contact_messages", "POST", { name: contactName, phone: contactPhone, message: contactMsg });
    setSending(false);
    setContactMsg(""); setContactName(""); setContactPhone("");
    setActiveSection(null);
    alert("تم إرسال رسالتك! شكراً لك ✅");
  }

  const toggle = (key) => setActiveSection(activeSection === key ? null : key);

  return (
    <div style={{ padding: "20px", fontFamily: "'Cairo', sans-serif", background: bg, minHeight: "80vh" }}>

      {/* Dark Mode */}
      <div style={{ background: darkMode ? "linear-gradient(135deg, #181d2f 0%, #1f2437 100%)" : "linear-gradient(135deg, #ffffff 0%, #f6f8fb 100%)", borderRadius: "16px", padding: "16px", marginBottom: "10px", border: `1.5px solid ${borderColor}`, display: "flex", alignItems: "center", gap: "14px", boxShadow: darkMode ? "0 10px 24px rgba(10, 12, 20, 0.25)" : "0 8px 18px rgba(63, 74, 94, 0.08)" }}>
        <div style={{ width: "42px", height: "42px", borderRadius: "12px", background: darkMode ? "rgba(151, 159, 255, 0.12)" : "rgba(255, 184, 77, 0.12)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px" }}>
          {darkMode ? "🌙" : "☀️"}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: "800", fontSize: "14px", color: textColor }}>{darkMode ? "المود الليلي" : "المود النهاري"}</div>
          <div style={{ fontSize: "12px", color: subColor, marginTop: "2px" }}>التبديل الآمن والمحسّن</div>
        </div>
        <button
          type="button"
          onClick={() => setDarkMode(!darkMode)}
          aria-pressed={darkMode}
          aria-label="تبديل الوضع الليلي"
          style={{
            width: "62px",
            height: "32px",
            borderRadius: "999px",
            background: darkMode ? "linear-gradient(135deg, #8b5cf6 0%, #4f46e5 100%)" : "linear-gradient(135deg, #e5e7eb 0%, #d1d5db 100%)",
            position: "relative",
            cursor: "pointer",
            transition: "all 0.3s ease",
            boxShadow: darkMode ? "inset 0 0 0 1px rgba(255,255,255,0.2), 0 8px 16px rgba(95, 76, 255, 0.25)" : "inset 0 0 0 1px rgba(0,0,0,0.05), 0 8px 16px rgba(15, 23, 42, 0.08)",
            padding: "3px",
            border: "none",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: "3px",
              right: darkMode ? "3px" : "31px",
              width: "26px",
              height: "26px",
              borderRadius: "50%",
              background: "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
              transition: "right 0.3s ease, transform 0.3s ease",
              boxShadow: "0 3px 8px rgba(15, 23, 42, 0.18)",
              transform: darkMode ? "scale(1.02)" : "scale(1)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "12px"
            }}
          >
            {darkMode ? "🌙" : "☀️"}
          </div>
        </button>
      </div>

      {/* About */}
      <div onClick={() => toggle("about")} style={{ background: cardBg, borderRadius: "14px", padding: "16px", marginBottom: "10px", border: `1.5px solid ${borderColor}`, display: "flex", alignItems: "center", gap: "14px", cursor: "pointer" }}>
        <span style={{ fontSize: "24px" }}>📱</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: "700", fontSize: "14px", color: textColor }}>حول التطبيق</div>
          <div style={{ fontSize: "12px", color: subColor, marginTop: "2px" }}>الإصدار 1.0 - دليل بنش الخدمي</div>
        </div>
        <Icon name={activeSection === "about" ? "chevronUp" : "chevronDown"} size={18} color={subColor} />
      </div>
      {activeSection === "about" && (
        <div style={{ background: cardBg, borderRadius: "14px", padding: "16px", marginBottom: "10px", border: `1.5px solid ${borderColor}`, fontSize: "13px", color: textColor, lineHeight: "1.8" }}>
          <div style={{ fontWeight: "800", marginBottom: "8px", color: "#c0392b" }}><BanshLogo size={20} /> دليل بنش الخدمي</div>
          دليل بنش هو تطبيق مجتمعي يهدف إلى تسهيل الحياة اليومية لأبناء مدينة بنش.<br /><br />
          <span style={{ color: subColor }}>الإصدار: 1.0.0</span>
        </div>
      )}

      {/* Privacy */}
      <div onClick={() => toggle("privacy")} style={{ background: cardBg, borderRadius: "14px", padding: "16px", marginBottom: "10px", border: `1.5px solid ${borderColor}`, display: "flex", alignItems: "center", gap: "14px", cursor: "pointer" }}>
        <span style={{ fontSize: "24px" }}>🔒</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: "700", fontSize: "14px", color: textColor }}>سياسة الخصوصية</div>
          <div style={{ fontSize: "12px", color: subColor, marginTop: "2px" }}>اقرأ سياسة الخصوصية</div>
        </div>
        <Icon name={activeSection === "privacy" ? "chevronUp" : "chevronDown"} size={18} color={subColor} />
      </div>
      {activeSection === "privacy" && (
        <div style={{ background: cardBg, borderRadius: "14px", padding: "16px", marginBottom: "10px", border: `1.5px solid ${borderColor}`, fontSize: "13px", color: textColor, lineHeight: "1.9" }}>
          <div style={{ fontWeight: "800", marginBottom: "10px", color: "#c0392b" }}>🔒 سياسة الخصوصية</div>
          <b>جمع البيانات:</b> نجمع فقط البيانات التي تقدمها طوعاً.<br /><br />
          <b>استخدام البيانات:</b> تُستخدم حصراً لتقديم الخدمة ولا تُشارك مع أطراف ثالثة.<br /><br />
          <b>الأمان:</b> نستخدم قواعد بيانات آمنة لحماية معلوماتك.
        </div>
      )}

      {/* Contact */}
      <div onClick={() => toggle("contact")} style={{ background: cardBg, borderRadius: "14px", padding: "16px", marginBottom: "10px", border: `1.5px solid ${borderColor}`, display: "flex", alignItems: "center", gap: "14px", cursor: "pointer" }}>
        <span style={{ fontSize: "24px" }}>📩</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: "700", fontSize: "14px", color: textColor }}>تواصل معنا</div>
          <div style={{ fontSize: "12px", color: subColor, marginTop: "2px" }}>أرسل اقتراحاتك وملاحظاتك</div>
        </div>
        <Icon name={activeSection === "contact" ? "chevronUp" : "chevronDown"} size={18} color={subColor} />
      </div>
      {activeSection === "contact" && (
        <div style={{ background: cardBg, borderRadius: "14px", padding: "16px", marginBottom: "10px", border: `1.5px solid ${borderColor}` }}>
          <input placeholder="اسمك (اختياري)" value={contactName} onChange={e => setContactName(e.target.value)}
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: `1.5px solid ${borderColor}`, fontFamily: "'Cairo', sans-serif", fontSize: "13px", marginBottom: "8px", boxSizing: "border-box", background: darkMode ? "#0f3460" : "#fafafa", color: textColor }} />
          <input placeholder="رقم التواصل (اختياري)" value={contactPhone} onChange={e => setContactPhone(e.target.value)}
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: `1.5px solid ${borderColor}`, fontFamily: "'Cairo', sans-serif", fontSize: "13px", marginBottom: "8px", boxSizing: "border-box", background: darkMode ? "#0f3460" : "#fafafa", color: textColor }} />
          <textarea placeholder="رسالتك أو اقتراحك..." value={contactMsg} onChange={e => setContactMsg(e.target.value)} rows={3}
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: `1.5px solid ${borderColor}`, fontFamily: "'Cairo', sans-serif", fontSize: "13px", marginBottom: "8px", boxSizing: "border-box", resize: "none", background: darkMode ? "#0f3460" : "#fafafa", color: textColor }} />
          <button onClick={sendMessage} disabled={sending}
            style={{ width: "100%", padding: "12px", background: sending ? "#aaa" : "#c0392b", color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", fontSize: "14px", cursor: sending ? "not-allowed" : "pointer" }}>
            {sending ? "جاري الإرسال..." : "إرسال ✉️"}
          </button>
        </div>
      )}

      {/* Admin Dashboard Button */}
      {isAdmin && adminRole === "super" && (
        <div onClick={() => onNavigate("admin_dashboard")} style={{ background: "linear-gradient(135deg, #8e44ad 0%, #6c3483 100%)", borderRadius: "14px", padding: "16px", marginBottom: "10px", border: `1.5px solid #d2b4de`, display: "flex", alignItems: "center", gap: "14px", cursor: "pointer", transition: "all 0.3s" }} onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"} onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}>
          <span style={{ fontSize: "24px" }}>🔐</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: "700", fontSize: "14px", color: "#fff" }}>لوحة تحكم المدير الرئيسي</div>
            <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.9)", marginTop: "2px" }}>إدارة المستخدمين والصلاحيات والإعلانات</div>
          </div>
          <Icon name="chevronDown" size={18} color="#fff" />
        </div>
      )}


    </div>
  );
}


