import React from "react";
import { supabase } from "@/lib/supabase";

export default function EditorPermissionsManager({ editorPerms, setEditorPerms, darkMode }) {
  const cardBg = darkMode ? "#16213e" : "#fff";
  const borderColor = darkMode ? "#2a2a4a" : "#f0f0f0";
  const textColor = darkMode ? "#e0e0e0" : "#2c3e50";

  const permItems = [
    { key: "contacts", label: "إضافة إلى دليل الهاتف", icon: "📞" },
    { key: "news", label: "إضافة الأخبار", icon: "📰" },
    { key: "obituary", label: "إضافة الوفيات", icon: "🕊️" },
    { key: "ads", label: "إدارة الإعلانات", icon: "📢" },
    { key: "lost", label: "إدارة المفقودات", icon: "🔍" },
    { key: "links", label: "إضافة الروابط", icon: "🔗" },
    { key: "transport", label: "إضافة السائقين", icon: "🚗" },
    { key: "mosques", label: "إضافة المساجد", icon: "🕌" },
    { key: "electricity", label: "تغيير حالة الكهرباء", icon: "⚡" },
    { key: "water", label: "جدول توزيع المياه", icon: "💧" },
    { key: "events", label: "إضافة الفعاليات", icon: "🗓️" },
    { key: "gallery", label: "معرض الصور", icon: "📸" },
    { key: "poll", label: "إنشاء استطلاع", icon: "📊" },
    { key: "ticker", label: "تعديل الشريط الإخباري", icon: "📡" },
    { key: "realestate", label: "إدارة العقارات", icon: "🏠" },
    { key: "pharmacy", label: "مناوبة الصيدليات", icon: "💊" },
  ];

  async function togglePerm(key) {
    const newPerms = { ...editorPerms, [key]: !editorPerms[key] };
    setEditorPerms(newPerms);
    const existing = await supabase("settings", "GET", null, "?key=eq.editor_permissions");
    if (existing && existing.length > 0) {
      await supabase("settings", "PATCH", { value: JSON.stringify(newPerms) }, "?key=eq.editor_permissions");
    } else {
      await supabase("settings", "POST", { key: "editor_permissions", value: JSON.stringify(newPerms) });
    }
  }

  return (
    <div style={{ background: cardBg, borderRadius: "14px", padding: "16px", marginBottom: "10px", border: `1.5px solid ${borderColor}` }}>
      <div style={{ fontWeight: "800", fontSize: "14px", color: "#8e44ad", marginBottom: "4px", display: "flex", alignItems: "center", gap: "8px" }}>🛡️ صلاحيات المحررين</div>
      <div style={{ fontSize: "12px", color: "#aaa", fontFamily: "'Cairo', sans-serif", marginBottom: "14px" }}>تحكم في ما يستطيع المحررون فعله — المدير الرئيسي يملك كامل الصلاحيات دائماً</div>
      {permItems.map((item) => {
        const isOn = editorPerms[item.key] !== false;
        return (
          <div key={item.key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: "10px", marginBottom: "6px", background: isOn ? "#f5eef8" : "#f8f8f8", border: `1.5px solid ${isOn ? "#d2b4de" : "#e8e8e8"}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontSize: "18px" }}>{item.icon}</span>
              <span style={{ fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "600", color: textColor }}>{item.label}</span>
            </div>
            <div onClick={() => togglePerm(item.key)} style={{ width: "44px", height: "24px", borderRadius: "20px", background: isOn ? "#8e44ad" : "#ccc", position: "relative", cursor: "pointer", transition: "background 0.3s", flexShrink: 0 }}>
              <div style={{ position: "absolute", top: "3px", right: isOn ? "3px" : "20px", width: "18px", height: "18px", borderRadius: "50%", background: "#fff", transition: "right 0.3s", boxShadow: "0 1px 4px rgba(0,0,0,0.3)" }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
