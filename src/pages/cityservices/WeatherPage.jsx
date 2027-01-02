import React, { useEffect, useState } from "react";
import { SECTION_COLORS } from "@/config/sectionColors";

export default function WeatherPage({ onBack }) {
  const sectionColor = SECTION_COLORS.weather;
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aiSummary, setAiSummary] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  function buildLocalWeatherSummary(current) {
    if (!current) return "لا توجد بيانات طقس متاحة في الوقت الحالي.";

    const temp = Number(current.temp_C) || 0;
    const humidity = Number(current.humidity) || 0;
    const wind = Number(current.windspeedKmph) || 0;
    const desc = current.weatherDesc?.[0]?.value || "أحوال جوية متغيرة";

    let conditionText = "جوّ لطيف ومريح";
    if (current.weatherCode <= 113) conditionText = "الجو صافّي ومرتب";
    else if (current.weatherCode <= 176) conditionText = "الجو غيم شي قليل ومريح";
    else if (current.weatherCode <= 248) conditionText = "الجو ضبابي وغيم";
    else if (current.weatherCode <= 314) conditionText = "الجو ممطر";
    else conditionText = "الجو عاصف وممطر";

    let extra = "";
    if (temp >= 30) extra = "حرارة عالية، خليك مع الماء وبدك تحمي نفسك من الشمس.";
    else if (temp <= 10) extra = "الجو بارد، لبس طبقات مناسبة وخلّي بالك.";
    else if (humidity >= 75) extra = "الرطوبة عالية، الجو حادّ والهواء ثقيل.";
    else if (wind >= 25) extra = "الرياح قوية، لازم تكون حذر في الخارج.";

    if (current.weatherCode <= 314) {
      return `اليوم ${conditionText} في بنش، الحرارة ${temp}°م، والرطوبة ${humidity}٪، والرياح ${wind} كم/ساعة. ${extra} ${desc}، فخليك بالبيت إن بدك، أو خذ معك مظلة إذا خرجت.`;
    }

    return `اليوم ${conditionText} في بنش، الحرارة ${temp}°م، والرطوبة ${humidity}٪، والرياح ${wind} كم/ساعة. ${extra} ${desc}.`;
  }

  useEffect(() => {
    fetch("https://wttr.in/Binnish,Syria?format=j1")
      .then(r => r.json())
      .then(d => {
        setWeather(d);
        setLoading(false);
        generateAiSummary(d.current_condition?.[0]);
      })
      .catch(() => setLoading(false));
  }, []);

  async function generateAiSummary(current) {
    if (!current) return;
    setAiLoading(true);

    const localSummary = buildLocalWeatherSummary(current);
    setAiSummary(localSummary);

    const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
    if (!apiKey) {
      setAiLoading(false);
      return;
    }

    const desc = current.weatherDesc?.[0]?.value || "";
    const today = new Date().toLocaleDateString("ar-SY", {
      weekday: "long", year: "numeric", month: "long", day: "numeric"
    });

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 300,
          messages: [{
            role: "user",
            content: `أنت مذيع نشرة الأحوال الجوية لمدينة بنش السورية. اكتب ملخصاً يومياً للطقس بأسلوب ودي ومحلي باللهجة السورية البسيطة. استخدم كلمات مثل: 'الجو ممطر، خليك بالبيت' و'الهواء لطيف' بشكل طبيعي، لكن حافظ على العربية واضحة. لا تزيد عن 4 جمل. ابدأ بتحية مناسبة لليوم.

البيانات:
- التاريخ: ${today}
- درجة الحرارة: ${current.temp_C}°م
- الإحساس: ${current.FeelsLikeC}°م
- الرطوبة: ${current.humidity}%
- سرعة الرياح: ${current.windspeedKmph} كم/ساعة
- الرؤية: ${current.visibility} كم
- الحالة: ${desc}`
          }]
        })
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      const text = data.content?.[0]?.text?.trim();
      if (text) {
        setAiSummary(text.replace(/\s+/g, " ").trim());
      }
    } catch (e) {
      setAiSummary(localSummary);
    } finally {
      setAiLoading(false);
    }
  }

  const current = weather?.current_condition?.[0];
  const desc = current?.weatherDesc?.[0]?.value || "";

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <button onClick={onBack} style={{ background: "#f0f0f0", border: "none", borderRadius: "10px", padding: "8px 16px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", marginBottom: "16px", fontWeight: "700" }}>← رجوع</button>
      <div style={{ background: sectionColor.strong, borderRadius: "14px", padding: "16px", marginBottom: "16px", color: "#fff", textAlign: "center" }}>
        <div style={{ fontWeight: "800", fontSize: "18px" }}>🌤️ طقس بنش</div>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div>
      ) : !current ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#e74c3c" }}>تعذر تحميل بيانات الطقس</div>
      ) : (
        <>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "24px", border: "1.5px solid #aed6f1", textAlign: "center", marginBottom: "16px" }}>
            <div style={{ fontSize: "72px", marginBottom: "8px" }}>
              {current.weatherCode <= 113 ? "☀️" : current.weatherCode <= 176 ? "⛅" : current.weatherCode <= 248 ? "🌫️" : current.weatherCode <= 314 ? "🌧️" : "⛈️"}
            </div>
            <div style={{ fontSize: "48px", fontWeight: "900", color: sectionColor.strong }}>{current.temp_C}°</div>
            <div style={{ fontSize: "16px", color: "#555", marginBottom: "16px" }}>{desc}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              {[
                ["الرطوبة", current.humidity + "%"],
                ["الرياح", current.windspeedKmph + " km/h"],
                ["الإحساس", current.FeelsLikeC + "°"],
                ["الرؤية", current.visibility + " km"]
              ].map(([label, val]) => (
                <div key={label} style={{ background: "#ebf5fb", borderRadius: "12px", padding: "12px" }}>
                  <div style={{ fontSize: "11px", color: "#888" }}>{label}</div>
                  <div style={{ fontWeight: "800", color: sectionColor.strong, fontSize: "16px" }}>{val}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ background: sectionColor.strong, borderRadius: "16px", padding: "18px", color: "#fff" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
              <span style={{ fontSize: "22px" }}>🤖</span>
              <span style={{ fontWeight: "800", fontSize: "15px" }}>ملخص الطقس بالذكاء الاصطناعي</span>
            </div>
            <div style={{ fontSize: "14px", lineHeight: "1.9", opacity: .95 }}>
              {aiLoading ? "جاري تجهيز الملخص..." : aiSummary || "لا توجد معلومات متاحة في الوقت الحالي."}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
