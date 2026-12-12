import { useEffect, useState } from "react";
import PrayerTimesPage from "./PrayerTimesPage";
import DuasPage from "./DuasPage";
import WaterSchedulePage from "./WaterSchedulePage";
import PollPage from "./PollPage";
import EventsPage from "./EventsPage";
import WeatherPage from "./WeatherPage";
import GalleryPage from "./GalleryPage";
import PharmacyDutyPage from "./PharmacyDutyPage";
import ObituaryPage from "@/pages/ObituaryPage";

export default function CityServicesPage({ isAdmin, adminRole, editorPerms, darkMode }) {
  const [currentService, setCurrentService] = useState(null);

  useEffect(() => {
    const handleBack = (e) => {
      if (currentService !== null) {
        e.preventDefault();
        setCurrentService(null);
      }
    };

    window.addEventListener("popstate", handleBack);

    if (currentService !== null) {
      window.history.pushState({ service: currentService }, "");
    }

    return () => {
      window.removeEventListener("popstate", handleBack);
    };
  }, [currentService]);

  const services = [
    { id: "prayer", label: "أوقات الصلاة", icon: "🕐", color: "#1a8a4a", bg: "#eafaf1" },
    { id: "pharmacy", label: "مناوبة الصيدليات", icon: "💊", color: "#0891b2", bg: "#ecfeff" },
    { id: "water", label: "جدول المياه", icon: "💧", color: "#2980b9", bg: "#ebf5fb" },
    { id: "poll", label: "استطلاع رأي", icon: "📊", color: "#8e44ad", bg: "#f5eef8" },
    { id: "events", label: "الفعاليات", icon: "🗓️", color: "#d35400", bg: "#fdf2e9" },
    { id: "weather", label: "الطقس", icon: "🌤️", color: "#1a5276", bg: "#eaf2ff" },
    { id: "gallery", label: "معرض الصور", icon: "📸", color: "#c0392b", bg: "#fdedec" },
    { id: "obituary", label: "الوفيات", icon: "🕊️", color: "#10b981", bg: "#eafaf1" },
  ];

  if (currentService === "prayer") {
    return <PrayerTimesPage isAdmin={isAdmin} adminRole={adminRole} onBack={() => setCurrentService(null)} />;
  }
  if (currentService === "water") {
    return <WaterSchedulePage isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} onBack={() => setCurrentService(null)} />;
  }
  if (currentService === "poll") {
    return <PollPage isAdmin={isAdmin} adminRole={adminRole} onBack={() => setCurrentService(null)} />;
  }
  if (currentService === "events") {
    return <EventsPage isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} onBack={() => setCurrentService(null)} />;
  }
  if (currentService === "weather") {
    return <WeatherPage onBack={() => setCurrentService(null)} />;
  }
  if (currentService === "gallery") {
    return <GalleryPage isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} onBack={() => setCurrentService(null)} />;
  }
  if (currentService === "obituary") {
    return <ObituaryPage isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} onBack={() => setCurrentService(null)} />;
  }
  if (currentService === "pharmacy") {
    return <PharmacyDutyPage onBack={() => setCurrentService(null)} />;
  }

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
        {services.map((s, i) => (
          <button
            key={s.id}
            onClick={() => setCurrentService(s.id)}
            style={{
              background: darkMode ? "#1e293b" : s.bg,
              border: `2px solid ${s.color}${darkMode ? "88" : "22"}`,
              borderRadius: "16px",
              padding: "24px 8px",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "10px",
              animation: `fadeInUp .4s ease ${i * .07}s both`,
            }}
            onMouseDown={(e) => (e.currentTarget.style.transform = "scale(.95)")}
            onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
            onTouchStart={(e) => (e.currentTarget.style.transform = "scale(.95)")}
            onTouchEnd={(e) => (e.currentTarget.style.transform = "scale(1)")}
          >
            <span style={{ fontSize: "36px" }}>{s.icon}</span>
            <span style={{ fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "700", color: darkMode ? "#f1f5f9" : "#2c3e50", textAlign: "center" }}>{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
