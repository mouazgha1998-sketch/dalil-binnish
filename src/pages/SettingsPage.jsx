import React, { useEffect, useRef, useState } from "react";
import { SITE_URL } from "@/config/constants";
import { supabase } from "@/lib/supabase";
import { getCache, setCache, clearCache } from "@/lib/cache";
import { getErrorMessage } from "@/lib/errors";
import { canDo } from "@/lib/auth";
import { savePendingRequest } from "@/lib/pendingRequests";
import { relativeTime } from "@/lib/date";
import Icon from "@/components/common/Icon";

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
      <div style={{ background: cardBg, borderRadius: "14px", padding: "16px", marginBottom: "10px", border: `1.5px solid ${borderColor}`, display: "flex", alignItems: "center", gap: "14px" }}>
        <span style={{ fontSize: "24px" }}>{darkMode ? "🌙" : "☀️"}</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: "700", fontSize: "14px", color: textColor }}>{darkMode ? "المود الليلي" : "المود النهاري"}</div>
          <div style={{ fontSize: "12px", color: subColor, marginTop: "2px" }}>اضغط للتبديل</div>
        </div>
        <div onClick={() => setDarkMode(!darkMode)} style={{ width: "50px", height: "27px", borderRadius: "20px", background: darkMode ? "#c0392b" : "#ddd", position: "relative", cursor: "pointer", transition: "background 0.3s" }}>
          <div style={{ position: "absolute", top: "3px", right: darkMode ? "3px" : "23px", width: "21px", height: "21px", borderRadius: "50%", background: "#fff", transition: "right 0.3s", boxShadow: "0 1px 4px rgba(0,0,0,0.3)" }} />
        </div>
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


