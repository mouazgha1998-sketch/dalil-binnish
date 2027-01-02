import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import Icon from "@/components/common/Icon";
import { SECTION_COLORS } from "@/config/sectionColors";

export default function PollPage({ isAdmin, adminRole, onBack }) {
  const sectionColor = SECTION_COLORS.poll;
  const [poll, setPoll] = useState(null);
  const [loading, setLoading] = useState(true);
  const [voted, setVoted] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ question: "", option1: "", option2: "", option3: "", option4: "" });

  useEffect(() => {
    loadPoll();
  }, []);

  async function loadPoll() {
    setLoading(true);
    const data = await supabase("polls", "GET", null, "?order=created_at.desc&limit=1");
    if (data && data.length > 0) {
      setPoll(data[0]);
      if (localStorage.getItem("voted_poll_" + data[0].id)) setVoted(true);
    }
    setLoading(false);
  }

  async function createPoll() {
    if (!form.question.trim() || !form.option1.trim() || !form.option2.trim()) return alert("السؤال وخيارين على الأقل مطلوبان!");
    const options = [form.option1, form.option2, form.option3, form.option4].filter(o => o.trim());
    await supabase("polls", "POST", {
      question: form.question,
      options: JSON.stringify(options),
      votes: JSON.stringify(options.map(() => 0)),
    });
    setForm({ question: "", option1: "", option2: "", option3: "", option4: "" });
    setShowForm(false);
    loadPoll();
  }

  async function vote(index) {
    if (voted || !poll) return;
    const votes = JSON.parse(poll.votes || "[]");
    votes[index] = (votes[index] || 0) + 1;
    await supabase("polls", "PATCH", { votes: JSON.stringify(votes) }, `?id=eq.${poll.id}`);
    localStorage.setItem("voted_poll_" + poll.id, "1");
    setVoted(true);
    loadPoll();
  }

  async function deletePoll() {
    if (!confirm("حذف الاستطلاع؟")) return;
    await supabase("polls", "DELETE", null, `?id=eq.${poll.id}`);
    setPoll(null);
  }

  const options = poll ? JSON.parse(poll.options || "[]") : [];
  const votes = poll ? JSON.parse(poll.votes || "[]") : [];
  const total = votes.reduce((a, b) => a + b, 0);

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <button onClick={onBack} style={{ background: "#f0f0f0", border: "none", borderRadius: "10px", padding: "8px 16px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", marginBottom: "16px", fontWeight: "700" }}>← رجوع</button>
      <div style={{ background: sectionColor.strong, borderRadius: "14px", padding: "16px", marginBottom: "16px", color: "#fff", textAlign: "center" }}>
        <div style={{ fontWeight: "800", fontSize: "18px" }}>📊 استطلاع الرأي</div>
      </div>
      {isAdmin && (
        <button onClick={() => setShowForm(!showForm)} style={{ width: "100%", padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginBottom: "16px" }}>
          + إنشاء استطلاع جديد
        </button>
      )}
      {showForm && (
        <div style={{ background: "#f5eef8", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #d2b4de" }}>
          <input value={form.question} onChange={e => setForm(p => ({ ...p, question: e.target.value }))} placeholder="السؤال *" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #d2b4de", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          {[
            ["option1", 1],
            ["option2", 2],
            ["option3", 3],
            ["option4", 4],
          ].map(([k, i]) => (
            <input key={k} value={form[k]} onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))} placeholder={`الخيار ${i} ${i < 3 ? "*" : "(اختياري)"}`} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #d2b4de", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          ))}
          <button onClick={createPoll} style={{ width: "100%", padding: "12px", background: sectionColor.strong, color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>نشر الاستطلاع</button>
        </div>
      )}
      {loading ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div>
      ) : !poll ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>لا يوجد استطلاع حالياً</div>
      ) : (
        <div style={{ background: "#fff", borderRadius: "14px", padding: "16px", border: "1.5px solid #d2b4de" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
            <div style={{ fontWeight: "800", fontSize: "15px", color: "#2c3e50", flex: 1 }}>{poll.question}</div>
            {adminRole === "super" && (
              <button onClick={deletePoll} style={{ background: "#fdedec", border: "none", borderRadius: "8px", padding: "5px 7px", cursor: "pointer" }}>
                <Icon name="trash" size={14} color="#c0392b" />
              </button>
            )}
          </div>
          {options.map((opt, i) => {
            const pct = total > 0 ? Math.round(((votes[i] || 0) / total) * 100) : 0;
            return (
              <div key={i} style={{ marginBottom: "10px" }}>
                <button onClick={() => vote(i)} disabled={voted} style={{ width: "100%", padding: "12px 14px", borderRadius: "10px", border: `2px solid ${sectionColor.strong}`, background: voted ? "#f5eef8" : "#fff", cursor: voted ? "default" : "pointer", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "600", color: "#2c3e50", textAlign: "right", position: "relative", overflow: "hidden" }}>
                  {voted && <div style={{ position: "absolute", right: 0, top: 0, height: "100%", width: `${pct}%`, background: "#d2b4de", opacity: .4, transition: "width .5s" }} />}
                  <span style={{ position: "relative" }}>{opt}</span>
                  {voted && <span style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", fontWeight: "800", color: sectionColor.strong }}>{pct}%</span>}
                </button>
              </div>
            );
          })}
          <div style={{ textAlign: "center", fontSize: "12px", color: "#888", marginTop: "8px" }}>{voted ? `إجمالي الأصوات: ${total}` : "اضغط على خيارك للتصويت"}</div>
        </div>
      )}
    </div>
  );
}
