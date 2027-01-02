import React, { useEffect, useRef, useState } from "react";
import { SITE_URL } from "@/config/constants";
import { supabase } from "@/lib/supabase";
import { getCache, setCache, clearCache } from "@/lib/cache";
import { getErrorMessage } from "@/lib/errors";
import { canDo } from "@/lib/auth";
import { savePendingRequest } from "@/lib/pendingRequests";
import { relativeTime } from "@/lib/date";
import Icon from "@/components/common/Icon";
import { SECTION_COLORS } from "@/config/sectionColors";

export default function CurrencyCalculator({ onBack, isAdmin, adminRole }) {
  const sectionColor = SECTION_COLORS.currency;
  const [amount, setAmount] = useState(100);
  const [baseCurrency, setBaseCurrency] = useState("USD");
  const [rates, setRates] = useState({ USD: 1, TRY: 32.5, SYP: 12900, SYP_OLD: 1290000 });
  const [editRates, setEditRates] = useState({ USD: 1, TRY: 32.5, SYP: 12900 });
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const currencyLabels = {
    USD: "💵 دولار أمريكي",
    TRY: "🇹🇷 ليرة تركية",
    SYP: "ليرة سورية",
    SYP_OLD: "🕰️ ليرة سورية قديمة",
  };

  const currencyColors = {
    USD: "#22c55e",
    TRY: "#f97316",
    SYP: "#3b82f6",
    SYP_OLD: "#a855f7",
  };

  // جلب الأسعار من Supabase عند التحميل
  useEffect(() => {
    loadRatesFromSupabase();
  }, []);

  const loadRatesFromSupabase = async () => {
    setLoading(true);
    try {
      const [rateUSD, rateTRY, rateSYP] = await Promise.all([
        supabase("settings", "GET", null, "?key=eq.rate_USD"),
        supabase("settings", "GET", null, "?key=eq.rate_TRY"),
        supabase("settings", "GET", null, "?key=eq.rate_SYP"),
      ]);

      const newRates = {
        USD: 1,
        TRY: rateTRY && rateTRY[0] ? parseFloat(rateTRY[0].value) : 32.5,
        SYP: rateSYP && rateSYP[0] ? parseFloat(rateSYP[0].value) : 12900,
      };
      newRates.SYP_OLD = newRates.SYP * 100;

      setRates(newRates);
      setEditRates({ USD: 1, TRY: newRates.TRY, SYP: newRates.SYP });
      setLastUpdate(new Date());
    } catch (err) {
      console.error("خطأ في جلب الأسعار:", err);
    }
    setLoading(false);
  };

  const handleSaveRates = async () => {
    if (!isAdmin || adminRole !== "super") return;
    setSaving(true);
    try {
      // التحقق من التحديث أو الإنشاء للدولار
      const usdExists = await supabase("settings", "GET", null, "?key=eq.rate_USD");
      if (usdExists && usdExists.length > 0) {
        await supabase("settings", "PATCH", { value: "1" }, "?key=eq.rate_USD");
      } else {
        await supabase("settings", "POST", { key: "rate_USD", value: "1" });
      }

      // التحقق من التحديث أو الإنشاء للليرة التركية
      const tryExists = await supabase("settings", "GET", null, "?key=eq.rate_TRY");
      if (tryExists && tryExists.length > 0) {
        await supabase("settings", "PATCH", { value: editRates.TRY.toString() }, "?key=eq.rate_TRY");
      } else {
        await supabase("settings", "POST", { key: "rate_TRY", value: editRates.TRY.toString() });
      }

      // التحقق من التحديث أو الإنشاء للليرة السورية
      const sypExists = await supabase("settings", "GET", null, "?key=eq.rate_SYP");
      if (sypExists && sypExists.length > 0) {
        await supabase("settings", "PATCH", { value: editRates.SYP.toString() }, "?key=eq.rate_SYP");
      } else {
        await supabase("settings", "POST", { key: "rate_SYP", value: editRates.SYP.toString() });
      }

      // تحديث الحالة المحلية
      const newRates = {
        USD: 1,
        TRY: editRates.TRY,
        SYP: editRates.SYP,
      };
      newRates.SYP_OLD = newRates.SYP * 100;
      setRates(newRates);
      setLastUpdate(new Date());
      alert("✅ تم حفظ الأسعار بنجاح!");
    } catch (err) {
      console.error("خطأ في حفظ الأسعار:", err);
      alert("❌ حدث خطأ في حفظ الأسعار");
    }
    setSaving(false);
  };

  const convertCurrency = (value, from, to) => {
    const usdValue = value / rates[from];
    return (usdValue * rates[to]).toFixed(2);
  };

  const getAllCurrencies = () => ["USD", "TRY", "SYP", "SYP_OLD"].filter(c => c !== baseCurrency);

  return (
    <div style={{ padding: "20px 16px", paddingBottom: "80px", direction: "rtl", fontFamily: "'Cairo', sans-serif" }}>
      {/* رأس الصفحة */}
      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "24px" }}>
        <button onClick={onBack} style={{ background: "none", border: "none", fontSize: "24px", cursor: "pointer", padding: 0 }}>
          ←
        </button>
        <h2 style={{ margin: 0, fontSize: "20px", fontWeight: "800", color: sectionColor.strong, flex: 1 }}>💱 حاسبة العملات</h2>
        <button 
          onClick={loadRatesFromSupabase}
          disabled={loading}
          style={{ background: sectionColor.strong, color: "#fff", border: "none", padding: "8px 16px", borderRadius: "8px", fontSize: "12px", fontWeight: "700", cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.6 : 1 }}
        >
          {loading ? "جاري التحديث..." : "🔄 تحديث"}
        </button>
      </div>

      {/* معلومات آخر تحديث */}
      <div style={{ background: "#f0f9ff", borderRadius: "8px", padding: "12px", marginBottom: "20px", fontSize: "12px", color: sectionColor.strong, textAlign: "center" }}>
        📅 آخر تحديث: {lastUpdate.toLocaleString("ar-SA")}
      </div>

      {/* حقل المبلغ */}
      <div style={{ background: "#f9fafb", borderRadius: "12px", padding: "16px", marginBottom: "20px" }}>
        <label style={{ display: "block", fontWeight: "700", marginBottom: "8px", color: "#1f2937", fontSize: "14px" }}>
          المبلغ
        </label>
        <input 
          type="number" 
          value={amount === 0 ? "" : amount}
          onChange={(e) => {
            const value = e.target.value;
            if (value === "") {
              setAmount("");
            } else {
              const numValue = parseFloat(value);
              setAmount(isNaN(numValue) ? "" : numValue);
            }
          }}
          onBlur={(e) => {
            if (e.target.value === "" || isNaN(parseFloat(e.target.value))) {
              setAmount(100);
            }
          }}
          placeholder="أدخل المبلغ"
          style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "2px solid #e5e7eb", fontFamily: "'Cairo', sans-serif", fontSize: "14px", boxSizing: "border-box" }}
        />
      </div>

      {/* اختيار العملة الأساسية */}
      <div style={{ background: "#f9fafb", borderRadius: "12px", padding: "16px", marginBottom: "24px" }}>
        <label style={{ display: "block", fontWeight: "700", marginBottom: "12px", color: "#1f2937", fontSize: "14px" }}>
          العملة الأساسية
        </label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
          {["USD", "TRY", "SYP", "SYP_OLD"].map(curr => (
            <button
              key={curr}
              onClick={() => setBaseCurrency(curr)}
              style={{
                padding: "12px",
                borderRadius: "8px",
                border: baseCurrency === curr ? `2px solid ${sectionColor.primary}` : "2px solid #e5e7eb",
                background: baseCurrency === curr ? `${sectionColor.primary}20` : "#fff",
                color: baseCurrency === curr ? sectionColor.strong : "#6b7280",
                fontWeight: baseCurrency === curr ? "700" : "600",
                cursor: "pointer",
                fontSize: "12px",
                fontFamily: "'Cairo', sans-serif",
              }}
            >
              {currencyLabels[curr]}
            </button>
          ))}
        </div>
      </div>

      {/* عرض النتائج */}
      <div style={{ marginBottom: "24px" }}>
        <div style={{ fontWeight: "700", marginBottom: "12px", color: "#1f2937", fontSize: "14px" }}>النتائج</div>
        {getAllCurrencies().map(curr => {
          const converted = convertCurrency(amount, baseCurrency, curr);
          return (
            <div key={curr} style={{ background: "#fff", borderRadius: "12px", padding: "16px", marginBottom: "12px", border: `2px solid ${currencyColors[curr]}30` }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                <div>
                  <div style={{ fontSize: "12px", color: "#6b7280", marginBottom: "4px" }}>{currencyLabels[curr]}</div>
                  <div style={{ fontSize: "24px", fontWeight: "800", color: currencyColors[curr] }}>{converted}</div>
                </div>
                <div style={{ textAlign: "left" }}>
                  <div style={{ fontSize: "12px", color: "#6b7280", marginBottom: "4px" }}>سعر الصرف</div>
                  <div style={{ fontSize: "16px", fontWeight: "700", color: "#1f2937" }}>
                    1 {baseCurrency} = {(rates[curr] / rates[baseCurrency]).toFixed(2)} {curr}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* لوحة تحكم المدير */}
      {isAdmin && adminRole === "super" && (
        <div style={{ background: "linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)", borderRadius: "16px", padding: "20px", color: "#fff", marginBottom: "20px" }}>
          <div style={{ fontWeight: "800", fontSize: "16px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
            🔐 لوحة تحكم المدير
          </div>

          {/* أسعار الصرف */}
          <div style={{ background: "rgba(255, 255, 255, 0.1)", borderRadius: "12px", padding: "16px", marginBottom: "16px" }}>
            <div style={{ fontWeight: "700", marginBottom: "12px", fontSize: "14px" }}>أسعار الصرف مقابل الدولار</div>

            {/* سعر الدولار (معطّل) */}
            <div style={{ marginBottom: "12px" }}>
              <label style={{ display: "block", fontSize: "12px", marginBottom: "6px", opacity: 0.9 }}>سعر الدولار (ثابت)</label>
              <input 
                type="number" 
                value={1}
                disabled
                style={{ width: "100%", padding: "10px", borderRadius: "8px", background: "rgba(0,0,0,0.2)", color: "#fff", border: "1px solid rgba(255,255,255,0.3)", fontFamily: "'Cairo', sans-serif", fontSize: "13px", boxSizing: "border-box", opacity: 0.6 }}
              />
            </div>

            {/* سعر الليرة التركية */}
            <div style={{ marginBottom: "12px" }}>
              <label style={{ display: "block", fontSize: "12px", marginBottom: "6px", opacity: 0.9 }}>سعر الليرة التركية</label>
              <input 
                type="number" 
                value={editRates.TRY}
                onChange={(e) => setEditRates({ ...editRates, TRY: parseFloat(e.target.value) || 0 })}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", background: "rgba(0,0,0,0.2)", color: "#fff", border: "1px solid rgba(255,255,255,0.3)", fontFamily: "'Cairo', sans-serif", fontSize: "13px", boxSizing: "border-box" }}
              />
            </div>

            {/* سعر الليرة السورية */}
            <div style={{ marginBottom: "12px" }}>
              <label style={{ display: "block", fontSize: "12px", marginBottom: "6px", opacity: 0.9 }}>سعر الليرة السورية</label>
              <input 
                type="number" 
                value={editRates.SYP}
                onChange={(e) => setEditRates({ ...editRates, SYP: parseFloat(e.target.value) || 0 })}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", background: "rgba(0,0,0,0.2)", color: "#fff", border: "1px solid rgba(255,255,255,0.3)", fontFamily: "'Cairo', sans-serif", fontSize: "13px", boxSizing: "border-box" }}
              />
            </div>

            {/* ملاحظة تلقائية */}
            <div style={{ fontSize: "12px", opacity: 0.8, marginTop: "12px", padding: "8px", background: "rgba(0,0,0,0.2)", borderRadius: "6px" }}>
              ℹ️ ملاحظة: سعر الليرة القديمة = {editRates.SYP} × 100 = {(editRates.SYP * 100).toLocaleString("ar-SA")}
            </div>
          </div>

          {/* زر الحفظ */}
          <button 
            onClick={handleSaveRates}
            disabled={saving}
            style={{
              width: "100%",
              padding: "14px",
              background: sectionColor.strong,
              color: "#fff",
              border: "none",
              borderRadius: "10px",
              fontFamily: "'Cairo', sans-serif",
              fontWeight: "800",
              fontSize: "14px",
              cursor: saving ? "not-allowed" : "pointer",
              opacity: saving ? 0.7 : 1,
            }}
          >
            {saving ? "جاري الحفظ..." : "💾 حفظ الأسعار"}
          </button>
        </div>
      )}
    </div>
  );
}

