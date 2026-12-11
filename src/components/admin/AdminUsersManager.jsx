import React, { useEffect, useState } from "react";
import Icon from "@/components/common/Icon";
import { hashPassword } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

export default function AdminUsersManager({ darkMode }) {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ username: "", password: "", role: "editor" });

  useEffect(() => {
    loadAdmins();
  }, []);

  async function loadAdmins() {
    setLoading(true);
    const data = await supabase("admins", "GET", null, "?order=id.asc");
    setAdmins(data || []);
    setLoading(false);
  }

  async function addAdmin() {
    if (!form.username.trim() || !form.password.trim()) return alert("الاسم وكلمة المرور مطلوبان!");
    const hp = await hashPassword(form.password);
    const res = await supabase("admins", "POST", { ...form, password: hp });
    if (res) {
      setForm({ username: "", password: "", role: "editor" });
      setShowForm(false);
      loadAdmins();
    } else {
      alert("حدث خطأ! ربما اسم المستخدم مكرر.");
    }
  }

  async function deleteAdmin(id) {
    if (!confirm("حذف هذا المستخدم؟")) return;
    await supabase("admins", "DELETE", null, `?id=eq.${id}`);
    loadAdmins();
  }

  async function updatePassword(id, username) {
    const newPass = prompt(`كلمة المرور الجديدة لـ ${username}:`);
    if (!newPass) return;
    await supabase("admins", "PATCH", { password: await hashPassword(newPass) }, `?id=eq.${id}`);
    alert("✅ تم تغيير كلمة المرور!");
    loadAdmins();
  }

  return (
    <div style={{ background: darkMode ? "#16213e" : "#fff", borderRadius: "14px", padding: "16px", marginBottom: "10px", border: `1.5px solid ${darkMode ? "#2a2a4a" : "#f0f0f0"}` }}>
      <div style={{ fontWeight: "800", fontSize: "14px", color: "#c0392b", marginBottom: "12px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span>👥 إدارة المستخدمين</span>
        <button onClick={() => setShowForm(!showForm)} style={{ background: "#c0392b", color: "#fff", border: "none", borderRadius: "8px", padding: "6px 12px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", fontSize: "12px", fontWeight: "700", display: "flex", alignItems: "center", gap: "4px" }}>
          <Icon name="plus" size={14} color="#fff" /> إضافة
        </button>
      </div>
      {showForm && (
        <div style={{ background: "#fdedec", borderRadius: "12px", padding: "14px", marginBottom: "12px", border: "1.5px solid #f1948a" }}>
          <input value={form.username} onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))} placeholder="اسم المستخدم" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f1948a", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <input value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} placeholder="كلمة المرور" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f1948a", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <div style={{ marginBottom: "10px" }}>
            <div style={{ fontSize: "13px", color: "#666", marginBottom: "6px", fontFamily: "'Cairo', sans-serif" }}>الصلاحية:</div>
            <div style={{ display: "flex", gap: "8px" }}>
              {[{ v: "editor", l: "محرر" }, { v: "super", l: "مدير رئيسي" }].map((r) => (
                <button key={r.v} onClick={() => setForm((p) => ({ ...p, role: r.v }))} style={{ flex: 1, padding: "8px", borderRadius: "8px", border: "none", cursor: "pointer", background: form.role === r.v ? "#c0392b" : "#f0f0f0", color: form.role === r.v ? "#fff" : "#555", fontFamily: "'Cairo', sans-serif", fontWeight: "700", fontSize: "13px" }}>
                  {r.l}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button onClick={addAdmin} style={{ flex: 1, padding: "10px", background: "#c0392b", color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>حفظ</button>
            <button onClick={() => setShowForm(false)} style={{ flex: 1, padding: "10px", background: "#f0f0f0", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
          </div>
        </div>
      )}
      {loading ? (
        <div style={{ textAlign: "center", padding: "20px", color: "#aaa", fontSize: "13px", fontFamily: "'Cairo', sans-serif" }}>جاري التحميل...</div>
      ) : (
        admins.map((admin) => (
          <div key={admin.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px", borderRadius: "10px", marginBottom: "8px", background: admin.role === "super" ? "#fdedec" : "#f8f9fa", border: `1.5px solid ${admin.role === "super" ? "#f1948a" : "#e8e8e8"}` }}>
            <div>
              <div style={{ fontWeight: "700", fontSize: "13px", color: darkMode ? "#e0e0e0" : "#2c3e50", fontFamily: "'Cairo', sans-serif" }}>
                {admin.role === "super" ? "👑" : "✏️"} {admin.username}
              </div>
              <div style={{ fontSize: "11px", color: "#888", marginTop: "2px", fontFamily: "'Cairo', sans-serif" }}>
                {admin.role === "super" ? "مدير رئيسي" : "محرر"}
              </div>
            </div>
            <div style={{ display: "flex", gap: "6px" }}>
              <button onClick={() => updatePassword(admin.id, admin.username)} style={{ background: "#ebf5fb", border: "1.5px solid #aed6f1", borderRadius: "8px", padding: "6px 10px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", fontSize: "11px", fontWeight: "700", color: "#2980b9" }}>🔑 تغيير</button>
              {admin.role !== "super" && (
                <button onClick={() => deleteAdmin(admin.id)} style={{ background: "#fdedec", border: "1.5px solid #f1948a", borderRadius: "8px", padding: "6px 8px", cursor: "pointer" }}>
                  <Icon name="trash" size={13} color="#c0392b" />
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
