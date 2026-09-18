// ==================== IMPORTS ====================
import React, { useState, useEffect, useRef } from "react";
import AdminDashboard from "./AdminDashboard";
import { SITE_URL, MOCK_CATEGORIES, MOCK_CONTACTS, MOCK_TICKER, DEFAULT_PERMS } from "@/config/constants";
import { supabase } from "@/lib/supabase";
import { getCache, setCache, clearCache } from "@/lib/cache";
import { ErrorLogger, getErrorMessage } from "@/lib/errors";
import { hashPassword, canDo } from "@/lib/auth";
import { sendNotification, cleanOldNotifications, logVisitor } from "@/lib/notifications";
import { savePendingRequest, retryPendingRequests } from "@/lib/pendingRequests";
import { relativeTime } from "@/lib/date";
import { useBackButton } from "@/hooks/useBackButton";
import ErrorAlert from "@/components/common/ErrorAlert";
import CommonErrorBoundary from "@/components/common/ErrorBoundary";
import BanshLogo from "@/components/common/BanshLogo";
import Icon from "@/components/common/Icon";
import ExtractedGlobalStyles from "@/components/common/GlobalStyles";
import AppHeader from "@/components/layout/AppHeader";
import LayoutDrawer from "@/components/layout/Drawer";
import LayoutNewsTicker from "@/components/layout/NewsTicker";
import LayoutNotifBell from "@/components/layout/NotifBell";
import AlertBanner from "@/components/layout/AlertBanner";
import ElectricityAnalyticsPage from "@/pages/ElectricityAnalyticsPage";
import ContactsPage from "@/pages/ContactsPage";
import NewsPage from "@/pages/NewsPage";
import ObituaryPage from "@/pages/ObituaryPage";
import AdsPage from "@/pages/AdsPage";
import LostFoundPage from "@/pages/LostFoundPage";
import LinksPage from "@/pages/LinksPage";
import DriverLikeButton from "@/pages/DriverLikeButton";
import TransportPage from "@/pages/TransportPage";
import MosquesPage from "@/pages/MosquesPage";
import SettingsPage from "@/pages/SettingsPage";
import RealEstatePage from "@/pages/RealEstatePage";
import GlobalSearch from "@/pages/GlobalSearch";
import CurrencyCalculator from "@/pages/CurrencyCalculator";

// ==================== ERROR BOUNDARY & FALLBACK COMPONENTS ====================

// ==================== COMPONENT: NEWS TICKER ====================
// ==================== COMPONENT: ELECTRICITY STATUS ====================
function ElectricityStatus({ status, isAdmin, onToggle, timer, reason }) {
  const isOn = status === "on";
  return (
    <div style={{ margin: "14px 16px", background: isOn ? "linear-gradient(135deg, #059669 0%, #10b981 100%)" : "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)", borderRadius: "16px", padding: "18px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: isOn ? "0 8px 25px rgba(5, 150, 105, 0.4)" : "0 8px 25px rgba(59, 130, 246, 0.4)", transition: "all 0.5s cubic-bezier(0.4, 0, 0.2, 1)", transform: "translateZ(0)", backfaceVisibility: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <div style={{ width: "56px", height: "56px", borderRadius: "16px", background: isOn ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.15)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: isOn ? "0 4px 20px rgba(255,255,255,0.2), inset 0 1px 0 rgba(255,255,255,0.2)" : "0 4px 20px rgba(0,0,0,0.2)", transition: "all 0.5s", backdropFilter: "blur(10px)" }}>
          <Icon name="bolt" size={28} color={isOn ? "#FFD700" : "#fff"} />
        </div>
        <div>
          <div style={{ color: "#fff", fontFamily: "'Cairo', sans-serif", fontWeight: "800", fontSize: "16px", letterSpacing: "0.5px" }}>حالة الكهرباء</div>
          <div style={{ color: "rgba(255,255,255,0.9)", fontFamily: "'Cairo', sans-serif", fontSize: "13px", marginTop: "4px", fontWeight: "600" }}>
            {isOn ? "✅ الكهرباء متوفرة حالياً" : "❌ الكهرباء مقطوعة حالياً"}
            {timer && <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.8)", marginTop: "4px", fontWeight: "500" }}>{timer}</div>}
            {!isOn && reason && <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.85)", marginTop: "4px" }}>السبب: {reason}</div>}
          </div>
        </div>
      </div>
      {isAdmin && (
        <button onClick={onToggle} style={{ background: "rgba(255,255,255,0.3)", border: "2px solid rgba(255,255,255,0.5)", color: "#fff", borderRadius: "12px", padding: "10px 18px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "700", transition: "all 0.3s", backdropFilter: "blur(8px)" }}>
          {isOn ? "قطع" : "تشغيل"}
        </button>
      )}
    </div>
  );
}

// ==================== COMPONENT: ELECTRICITY AD CARD ====================
function ElectricityAdCard({ elecStatus, elecTimer, elecReason, isAdmin, onToggle, onOpenAnalytics, adData }) {
  const [isFlipped, setIsFlipped] = useState(false);
  const flipRef = useRef(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!adData?.is_active || !adData?.title) return;

    intervalRef.current = setInterval(() => {
      setIsFlipped(true);
      flipRef.current = setTimeout(() => {
        setIsFlipped(false);
      }, 8000);
    }, 12000);

    return () => {
      clearInterval(intervalRef.current);
      clearTimeout(flipRef.current);
      setIsFlipped(false);
    };
  }, [adData?.is_active, adData?.title]);

  return (
    <div className="flip-card" onClick={onOpenAnalytics} style={{ cursor: "pointer", pointerEvents: "auto" }}>
      <div className={`flip-card-inner ${isFlipped ? "flipped" : ""}`}>

        {/* ── الوجه الأمامي: الكهرباء ── */}
        <div className="flip-card-front">
          <div style={{
            background: elecStatus === "on"
              ? "linear-gradient(135deg,#1a5276,#2980b9)"
              : "linear-gradient(135deg,#4a4a4a,#2c2c2c)",
            borderRadius: "14px",
            padding: "14px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: "100%",
            boxSizing: "border-box",
            boxShadow: elecStatus === "on"
              ? "0 4px 20px rgba(41,128,185,.4)"
              : "0 4px 20px rgba(0,0,0,.3)",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div style={{
                width: "44px", height: "44px", borderRadius: "50%",
                background: elecStatus === "on" ? "rgba(255,214,0,.2)" : "rgba(255,255,255,.1)",
                display: "flex", alignItems: "center", justifyContent: "center",
                boxShadow: elecStatus === "on" ? "0 0 20px rgba(255,214,0,.6)" : "none",
              }}>
                <Icon name="bolt" size={22} color={elecStatus === "on" ? "#FFD600" : "#888"} />
              </div>
              <div>
                <div style={{ color: "#fff", fontFamily: "'Cairo', sans-serif", fontWeight: "700", fontSize: "15px" }}>
                  حالة الكهرباء
                </div>
                <div style={{ color: elecStatus === "on" ? "#7fc8f8" : "#aaa", fontFamily: "'Cairo', sans-serif", fontSize: "12px", marginTop: "2px" }}>
  {elecStatus === "on" ? "✅ الكهرباء متوفرة حالياً" : "❌ الكهرباء مقطوعة حالياً"}
</div>
{elecTimer && (
  <div style={{ fontSize: "11px", color: elecStatus === "on" ? "#aed6f1" : "#888", marginTop: "2px", display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
    <span>{elecTimer}</span>
    {elecStatus === "off" && elecReason && (
      <span style={{ color: "#f0b27a" }}>• {elecReason}</span>
    )}
  </div>
)}
                
              </div>
            </div>
            {isAdmin && (
              <button onClick={(e) => { e.stopPropagation(); if (!isAdmin) return; onToggle(); }} style={{
                background: elecStatus === "on" ? "#e74c3c" : "#27ae60",
                border: "none", color: "#fff", borderRadius: "8px",
                padding: "8px 14px", cursor: "pointer",
                fontFamily: "'Cairo', sans-serif", fontSize: "12px", fontWeight: "700",
              }}>
                {elecStatus === "on" ? "قطع" : "تشغيل"}
              </button>
            )}
          </div>
        </div>

        {/* ── الوجه الخلفي: الإعلان ── */}
        <div className="flip-card-back">
          <div style={{
            background: "linear-gradient(135deg,#f39c12,#e67e22)",
            borderRadius: "14px",
            padding: "0 16px",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            height: "100%",
            boxSizing: "border-box",
            boxShadow: "0 4px 20px rgba(243,156,18,.4)",
          }}>
            {adData?.image_url && (
              <img src={adData.image_url} alt="ad" style={{
                width: "99px", height: "80px",
                borderRadius: "10px", objectFit: "cover", flexShrink: 0,
              }} onError={e => e.target.style.display = "none"} />
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontSize: "9px", color: "rgba(255,255,255,.7)",
                marginBottom: "2px", fontFamily: "'Cairo', sans-serif",
              }}>إعلان مدفوع</div>
              <div style={{
                color: "#fff", fontWeight: "800", fontSize: "14px",
                fontFamily: "'Cairo', sans-serif", lineHeight: "1.3",
                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              }}>{adData?.title}</div>
              {adData?.description && (
                <div style={{
                  color: "rgba(255,255,255,.85)", fontSize: "11px",
                  marginTop: "2px", fontFamily: "'Cairo', sans-serif",
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                }}>{adData.description}</div>
              )}
            </div>
            {adData?.phone && (
              <a href={`tel:${adData.phone}`} style={{
                background: "#fff", color: "#e67e22",
                borderRadius: "10px", padding: "8px 12px",
                textDecoration: "none", fontWeight: "800",
                fontSize: "12px", fontFamily: "'Cairo', sans-serif",
                flexShrink: 0, display: "flex", alignItems: "center", gap: "4px",
              }}>
                📞 اتصل
              </a>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

// ==================== HOME GRID ====================
const SECTIONS = [
  { id: "contacts",     label: "جهات الاتصال",   icon: "contacts",   color: "#059669", gradient: "linear-gradient(135deg, #059669 0%, #047857 100%)" },
  { id: "news",         label: "الأخبار",         icon: "news",       color: "#000000", gradient: "linear-gradient(135deg, #3B82F6 0%, #1d4ed8 100%)" },
  { id: "lost",         label: "المفقودات",       icon: "lost",       color: "#0d9488", gradient: "linear-gradient(135deg, #0d9488 0%, #0f766e 100%)" },
  { id: "ads",          label: "الإعلانات",       icon: "ads",        color: "#3B82F6", gradient: "linear-gradient(135deg, #3B82F6 0%, #60a5fa 100%)" },
  { id: "links",        label: "روابط مهمة",      icon: "links",      color: "#06b6d4", gradient: "linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)" },
  { id: "transport",    label: "التوصيل",         icon: "transport",  color: "#14b8a6", gradient: "linear-gradient(135deg, #14b8a6 0%, #0d9488 100%)" },
  { id: "mosques",      label: "المساجد",         icon: "mosque",     color: "#059669", gradient: "linear-gradient(135deg, #059669 0%, #10b981 100%)" },
 { id: "cityservices", label: "خدمات المدينة", icon: "city", color: "#1e3a5f", gradient: "linear-gradient(160deg, #1e3a5f 0%, #1d4ed8 60%, #1e40af 100%)" },
{ id: "currency", label: "حاسبة العملات", icon: "currency", color: "#06b6d4", gradient: "linear-gradient(135deg, #06b6d4 0%, #14b8a6 100%)" },
 { id: "realestate", label: "العقارات", icon: "home", color: "#0f766e", gradient: "linear-gradient(135deg, #0f766e 0%, #0d9488 100%)" },
];

function HomeGrid({ onNavigate }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "16px", padding: "20px", background: "linear-gradient(180deg, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0.5) 100%)" }}>
      {SECTIONS.map((s, i) => (
        <button key={s.id} onClick={() => onNavigate(s.id)} style={{ 
          background: s.gradient, 
          border: "none", 
          borderRadius: "18px", 
          padding: "20px 12px", 
          cursor: "pointer", 
          display: "flex", 
          flexDirection: "column", 
          alignItems: "center", 
          gap: "12px", 
          transition: "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)", 
          boxShadow: "0 8px 20px rgba(0,0,0,0.12)",
          animation: `fadeInUp 0.5s ease ${i * 0.08}s both`,
          transform: "translateZ(0)",
          backfaceVisibility: "hidden"
        }}
          onMouseDown={e => e.currentTarget.style.transform = "scale(.92) translateZ(0)"} 
          onMouseUp={e => e.currentTarget.style.transform = "scale(1) translateZ(0)"}
          onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-8px) translateZ(0)"; e.currentTarget.style.boxShadow = "0 15px 35px rgba(0,0,0,0.2)"; }}
          onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0) translateZ(0)"; e.currentTarget.style.boxShadow = "0 8px 20px rgba(0,0,0,0.12)"; }}>
          <div style={{ width: "52px", height: "52px", borderRadius: "16px", background: "rgba(255,255,255,0.3)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.5)", backdropFilter: "blur(10px)" }}>
            <Icon name={s.icon} size={28} color="#fff" />
          </div>
          <span style={{ fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "800", color: "#fff", textAlign: "center", lineHeight: "1.3", textShadow: "0 2px 4px rgba(0,0,0,0.2)", letterSpacing: "0.3px" }}>{s.label}</span>
        </button>
      ))}
    </div>
  );
}

// ==================== TRANSPORT PAGE ====================// ==================== TRANSPORT PAGE ====================
// ==================== PHARMACY DUTY PAGE ====================// ==================== PHARMACY DUTY PAGE ====================
function PharmacyDutyPage({ isAdmin, adminRole, editorPerms, onBack }) {
  const [data,      setData]      = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [showForm,  setShowForm]  = useState(false);
  const [form,      setForm]      = useState({ image_url: "", note: "" });
  const [saving,    setSaving]    = useState(false);

  const canEdit = canDo("pharmacy", isAdmin, adminRole, editorPerms);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    const res = await supabase("pharmacy_duty", "GET", null, "?limit=1");
    if (res && res[0]) {
      setData(res[0]);
      setForm({ image_url: res[0].image_url || "", note: res[0].note || "" });
    }
    setLoading(false);
  }

  async function saveData() {
    if (!form.image_url.trim()) return alert("رابط الصورة مطلوب!");
    setSaving(true);
    if (data) {
      await supabase("pharmacy_duty", "PATCH",
        { image_url: form.image_url, note: form.note, updated_at: new Date().toISOString() },
        `?id=eq.${data.id}`
      );
    } else {
      await supabase("pharmacy_duty", "POST",
        { image_url: form.image_url, note: form.note, updated_at: new Date().toISOString() }
      );
    }
    setSaving(false);
    setShowForm(false);
    loadData();
  }

  const formatDate = (d) => {
    if (!d) return "";
    return new Date(d).toLocaleString("ar-SY", {
      weekday: "long", day: "numeric", month: "long",
      hour: "2-digit", minute: "2-digit"
    });
  };

  return (
    <div style={{ fontFamily: "'Cairo', sans-serif", minHeight: "100vh", background: "#000" }}>

      {/* زر الرجوع */}
      <div style={{ position: "absolute", top: "12px", right: "12px", zIndex: 10 }}>
        <button onClick={onBack} style={{
          background: "rgba(0,0,0,0.5)", border: "none", borderRadius: "10px",
          padding: "8px 16px", color: "#fff", fontFamily: "'Cairo', sans-serif",
          fontWeight: "700", fontSize: "13px", cursor: "pointer",
          backdropFilter: "blur(8px)"
        }}>← رجوع</button>
      </div>

      {/* زر التعديل للمحرر */}
      {canEdit && (
        <div style={{ position: "absolute", top: "12px", left: "12px", zIndex: 10 }}>
          <button onClick={() => setShowForm(true)} style={{
            background: "rgba(8,145,178,0.85)", border: "none", borderRadius: "10px",
            padding: "8px 16px", color: "#fff", fontFamily: "'Cairo', sans-serif",
            fontWeight: "700", fontSize: "13px", cursor: "pointer",
            backdropFilter: "blur(8px)"
          }}>✏️ تعديل</button>
        </div>
      )}

      {loading ? (
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "center",
          height: "100vh", color: "#fff", fontSize: "16px"
        }}>جاري التحميل...</div>

      ) : !data?.image_url ? (
        <div style={{
          display: "flex", flexDirection: "column", alignItems: "center",
          justifyContent: "center", height: "100vh", color: "#fff", textAlign: "center", padding: "20px"
        }}>
          <div style={{ fontSize: "64px", marginBottom: "16px" }}>💊</div>
          <div style={{ fontWeight: "800", fontSize: "18px", marginBottom: "8px" }}>
            لم يتم تحديث المناوبة بعد
          </div>
          <div style={{ fontSize: "13px", opacity: 0.7 }}>
            تواصل مع الإدارة للاستفسار
          </div>
        </div>

      ) : (
        <div style={{ position: "relative" }}>

          {/* الصورة تملأ الشاشة */}
          <img
            src={data.image_url}
            alt="مناوبة الصيدليات"
            
            onError={e => {
              e.target.style.display = "none";
            }}
          />

          {/* شريط المعلومات في الأسفل */}
          <div style={{
  position: "absolute", bottom: 0, left: 0, right: 0,
  background: "linear-gradient(transparent, rgba(0,0,0,0.85))",
  padding: "30px 16px 16px",
}}>

            {/* الملاحظة */}
            {data.note && (
              <div style={{
                background: "rgba(8,145,178,0.9)",
                borderRadius: "12px", padding: "12px 16px",
                marginBottom: "10px", color: "#fff",
                fontSize: "14px", fontWeight: "600", lineHeight: "1.7",
                backdropFilter: "blur(8px)"
              }}>
                📝 {data.note}
              </div>
            )}

            {/* آخر تحديث */}
            <div style={{
              color: "rgba(255,255,255,0.75)",
              fontSize: "12px", textAlign: "center"
            }}>
              🕐 آخر تحديث: {formatDate(data.updated_at)}
            </div>

          </div>
        </div>
      )}

      {/* مودال التعديل */}
      {showForm && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)",
          zIndex: 2000, display: "flex", alignItems: "center",
          justifyContent: "center", padding: "20px"
        }}>
          <div style={{
            background: "#fff", borderRadius: "16px",
            padding: "20px", width: "100%"
          }}>
            <div style={{
              fontWeight: "800", fontSize: "16px",
              color: "#0891b2", marginBottom: "16px"
            }}>💊 تحديث مناوبة الصيدليات</div>

            <input
              value={form.image_url}
              onChange={e => setForm(p => ({ ...p, image_url: e.target.value }))}
              placeholder="رابط صورة جدول المناوبة *"
              style={{
                width: "100%", padding: "10px", borderRadius: "8px",
                border: "1.5px solid #0891b2", fontFamily: "'Cairo', sans-serif",
                marginBottom: "10px", boxSizing: "border-box", fontSize: "13px"
              }}
            />

            <textarea
              value={form.note}
              onChange={e => setForm(p => ({ ...p, note: e.target.value }))}
              placeholder="ملاحظة (اختياري) — مثال: الصيدليات المناوبة من 10م حتى 6ص"
              rows={3}
              style={{
                width: "100%", padding: "10px", borderRadius: "8px",
                border: "1.5px solid #0891b2", fontFamily: "'Cairo', sans-serif",
                marginBottom: "14px", boxSizing: "border-box",
                resize: "none", fontSize: "13px"
              }}
            />

            <div style={{ display: "flex", gap: "8px" }}>
              <button onClick={saveData} disabled={saving} style={{
                flex: 1, padding: "12px", background: saving ? "#aaa" : "#0891b2",
                color: "#fff", border: "none", borderRadius: "10px",
                fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: saving ? "not-allowed" : "pointer"
              }}>
                {saving ? "جاري الحفظ..." : "💾 حفظ"}
              </button>
              <button onClick={() => setShowForm(false)} style={{
                flex: 1, padding: "12px", background: "#f0f0f0",
                border: "none", borderRadius: "10px",
                fontFamily: "'Cairo', sans-serif", cursor: "pointer"
              }}>إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== CITY SERVICES PAGE ====================
function CityServicesPage({ isAdmin, adminRole, editorPerms }) {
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
    { id: "prayer",  label: "أوقات الصلاة", icon: "🕐", color: "#1a8a4a", bg: "#eafaf1" },
    { id: "pharmacy", label: "مناوبة الصيدليات", icon: "💊", color: "#0891b2", bg: "#ecfeff" },
    { id: "water",   label: "جدول المياه",  icon: "💧", color: "#2980b9", bg: "#ebf5fb" },
    { id: "poll",    label: "استطلاع رأي",  icon: "📊", color: "#8e44ad", bg: "#f5eef8" },
    { id: "events",  label: "الفعاليات",    icon: "🗓️", color: "#d35400", bg: "#fdf2e9" },
    { id: "weather", label: "الطقس",        icon: "🌤️", color: "#1a5276", bg: "#eaf2ff" },
    { id: "gallery", label: "معرض الصور",   icon: "📸", color: "#c0392b", bg: "#fdedec" },
    { id: "obituary", label: "الوفيات",    icon: "🕊️", color: "#10b981", bg: "#eafaf1" },
  ];
  if (currentService === "prayer")  return <PrayerTimesPage isAdmin={isAdmin} adminRole={adminRole} onBack={() => setCurrentService(null)} />;
  if (currentService === "water")   return <WaterSchedulePage isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} onBack={() => setCurrentService(null)} />;
  if (currentService === "poll")    return <PollPage isAdmin={isAdmin} adminRole={adminRole} onBack={() => setCurrentService(null)} />;
  if (currentService === "events")  return <EventsPage isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} onBack={() => setCurrentService(null)} />;
  if (currentService === "weather") return <WeatherPage onBack={() => setCurrentService(null)} />;
  if (currentService === "gallery") return <GalleryPage isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} onBack={() => setCurrentService(null)} />;
  if (currentService === "obituary") return <ObituaryPage isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} onBack={() => setCurrentService(null)} />;
  if (currentService === "pharmacy") return <PharmacyDutyPage isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} onBack={() => setCurrentService(null)} />;
  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
        {services.map((s, i) => (
          <button key={s.id} onClick={() => setCurrentService(s.id)} style={{ background: s.bg, border: `2px solid ${s.color}22`, borderRadius: "16px", padding: "24px 8px", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: "10px", animation: `fadeInUp .4s ease ${i * .07}s both` }}
            onMouseDown={e => e.currentTarget.style.transform = "scale(.95)"} onMouseUp={e => e.currentTarget.style.transform = "scale(1)"}
            onTouchStart={e => e.currentTarget.style.transform = "scale(.95)"} onTouchEnd={e => e.currentTarget.style.transform = "scale(1)"}>
            <span style={{ fontSize: "36px" }}>{s.icon}</span>
            <span style={{ fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "700", color: "#2c3e50", textAlign: "center" }}>{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ==================== PRAYER TIMES PAGE ====================
function PrayerTimesPage({ isAdmin, adminRole, onBack }) {
  const [times,    setTimes]    = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [showDuas, setShowDuas] = useState(false);

  useEffect(() => {
    fetch("https://api.aladhan.com/v1/timingsByCity?city=Idlib&country=Syria&method=3&school=1")
      .then(r => r.json()).then(d => { setTimes(d.data.timings); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const prayers = [
    { name: "الفجر",   key: "Fajr",    icon: "🌙" },
    { name: "الشروق",  key: "Sunrise", icon: "🌅" },
    { name: "الظهر",   key: "Dhuhr",   icon: "☀️" },
    { name: "العصر",   key: "Asr",     icon: "🌤️" },
    { name: "المغرب",  key: "Maghrib", icon: "🌇" },
    { name: "العشاء",  key: "Isha",    icon: "🌃" },
  ];

  if (showDuas) return <DuasPage isAdmin={isAdmin} adminRole={adminRole} onBack={() => setShowDuas(false)} />;

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <button onClick={onBack} style={{ background: "#f0f0f0", border: "none", borderRadius: "10px", padding: "8px 16px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", marginBottom: "16px", fontWeight: "700" }}>← رجوع</button>
      <div style={{ background: "linear-gradient(135deg,#1a5276,#2980b9)", borderRadius: "14px", padding: "16px", marginBottom: "16px", color: "#fff", textAlign: "center" }}>
        <div style={{ fontSize: "13px", opacity: .8 }}>{new Date().toLocaleDateString("ar-SY", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</div>
        <div style={{ fontWeight: "800", fontSize: "18px", marginTop: "4px" }}>🕌 أوقات الصلاة - بنش</div>
      </div>
      {loading ? <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div> :
        !times ? <div style={{ textAlign: "center", padding: "40px", color: "#e74c3c" }}>تعذر تحميل الأوقات، تحقق من الاتصال</div> :
        prayers.map(p => (
          <div key={p.key} style={{ background: "#fff", borderRadius: "12px", padding: "14px 16px", marginBottom: "10px", display: "flex", alignItems: "center", justifyContent: "space-between", border: "1.5px solid #f0f0f0", boxShadow: "0 2px 8px rgba(0,0,0,.05)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <span style={{ fontSize: "24px" }}>{p.icon}</span>
              <span style={{ fontWeight: "700", fontSize: "15px", color: "#2c3e50" }}>{p.name}</span>
            </div>
            <span style={{ fontWeight: "800", fontSize: "18px", color: "#1a5276", direction: "ltr" }}>{times[p.key]}</span>
          </div>
        ))
      }
      {/* زر الأدعية */}
      <button onClick={() => setShowDuas(true)} style={{ width: "100%", marginTop: "16px", padding: "14px", background: "linear-gradient(135deg,#1a8a4a,#145a32)", color: "#fff", border: "none", borderRadius: "14px", fontFamily: "'Cairo', sans-serif", fontSize: "15px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", boxShadow: "0 4px 15px rgba(26,138,74,.35)" }}>
        <span style={{ fontSize: "22px" }}>🤲</span> أدعية
      </button>
    </div>
  );
}

// ==================== DUAS PAGE ====================
function DuasPage({ isAdmin, adminRole, onBack }) {
  const [duas,        setDuas]        = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [showForm,    setShowForm]    = useState(false);
  const [form,        setForm]        = useState({ title: "", text: "", source: "" });
  const [editingItem, setEditingItem] = useState(null);
  const [editForm,    setEditForm]    = useState({});
  const [expanded,    setExpanded]    = useState(null);

  const isSuper = adminRole === "super";

  useEffect(() => { loadDuas(); }, []);

  async function loadDuas() {
    setLoading(true);
    const data = await supabase("duas", "GET", null, "?order=created_at.asc");
    setDuas(data || []); setLoading(false);
  }

  async function addDua() {
    if (!form.title.trim() || !form.text.trim()) return alert("العنوان والنص مطلوبان!");
    await supabase("duas", "POST", form);
    setForm({ title: "", text: "", source: "" }); setShowForm(false); loadDuas();
  }

  async function deleteDua(id) {
    if (!confirm("حذف الدعاء؟")) return;
    await supabase("duas", "DELETE", null, `?id=eq.${id}`); loadDuas();
  }

  async function saveEdit() {
    await supabase("duas", "PATCH", editForm, `?id=eq.${editingItem}`);
    setEditingItem(null); loadDuas();
  }

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <button onClick={onBack} style={{ background: "#f0f0f0", border: "none", borderRadius: "10px", padding: "8px 16px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", marginBottom: "16px", fontWeight: "700" }}>← رجوع</button>
      <div style={{ background: "linear-gradient(135deg,#1a8a4a,#145a32)", borderRadius: "14px", padding: "16px", marginBottom: "16px", color: "#fff", textAlign: "center" }}>
        <div style={{ fontSize: "32px", marginBottom: "4px" }}>🤲</div>
        <div style={{ fontWeight: "800", fontSize: "18px" }}>الأدعية</div>
        <div style={{ fontSize: "12px", opacity: .8, marginTop: "4px" }}>ادعُ الله وهو يستجيب</div>
      </div>
      {isAdmin && (
        <button onClick={() => setShowForm(!showForm)} style={{ width: "100%", padding: "12px", background: "linear-gradient(135deg,#1a8a4a,#145a32)", color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginBottom: "16px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
          <Icon name="plus" size={18} /> {showForm ? "إلغاء" : "إضافة دعاء جديد"}
        </button>
      )}
      {showForm && (
        <div style={{ background: "#eafaf1", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #a9dfbf" }}>
          <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="عنوان الدعاء *" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #a9dfbf", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <textarea value={form.text} onChange={e => setForm(p => ({ ...p, text: e.target.value }))} placeholder="نص الدعاء *" rows={5} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #a9dfbf", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", resize: "vertical", boxSizing: "border-box", fontSize: "15px", lineHeight: "1.9" }} />
          <input value={form.source} onChange={e => setForm(p => ({ ...p, source: e.target.value }))} placeholder="المصدر (مثال: رواه البخاري)" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #a9dfbf", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box" }} />
          <button onClick={addDua} style={{ width: "100%", padding: "12px", background: "#1a8a4a", color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>حفظ الدعاء</button>
        </div>
      )}
      {loading ? <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div> :
        duas.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>
            <div style={{ fontSize: "48px", marginBottom: "12px" }}>🤲</div>
            <div style={{ fontWeight: "700" }}>لا توجد أدعية بعد</div>
            {isAdmin && <div style={{ fontSize: "13px", marginTop: "6px" }}>ابدأ بإضافة أدعية</div>}
          </div>
        ) :
        duas.map(dua => (
          <div key={dua.id} style={{ background: "#fff", borderRadius: "14px", marginBottom: "12px", border: "1.5px solid #a9dfbf22", overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,.06)" }}>
            <div style={{ background: "linear-gradient(135deg,#1a8a4a,#145a32)", padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }}
              onClick={() => setExpanded(expanded === dua.id ? null : dua.id)}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "18px" }}>🤲</span>
                <span style={{ color: "#fff", fontWeight: "700", fontSize: "14px" }}>{dua.title}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                {isSuper && <>
                  <button onClick={e => { e.stopPropagation(); setEditingItem(dua.id); setEditForm({ title: dua.title, text: dua.text, source: dua.source }); }} style={{ background: "rgba(255,255,255,.2)", border: "none", borderRadius: "6px", padding: "4px 6px", cursor: "pointer" }}><Icon name="edit" size={13} color="#fff" /></button>
                  <button onClick={e => { e.stopPropagation(); deleteDua(dua.id); }} style={{ background: "rgba(255,255,255,.2)", border: "none", borderRadius: "6px", padding: "4px 6px", cursor: "pointer" }}><Icon name="trash" size={13} color="#fff" /></button>
                </>}
                <Icon name={expanded === dua.id ? "chevronUp" : "chevronDown"} size={16} color="#fff" />
              </div>
            </div>
            {expanded === dua.id && (
              <div style={{ padding: "16px" }}>
                <div style={{ fontSize: "17px", color: "#2c3e50", lineHeight: "2.2", fontFamily: "'Cairo', sans-serif", textAlign: "right", marginBottom: "12px", background: "#f8fdf8", padding: "16px", borderRadius: "10px", border: "1px solid #a9dfbf44" }}>{dua.text}</div>
                {dua.source && <div style={{ fontSize: "12px", color: "#888", textAlign: "left", marginBottom: "10px" }}>— {dua.source}</div>}
                <button onClick={() => { navigator.clipboard.writeText(dua.text); alert("تم نسخ الدعاء!"); }}
                  style={{ background: "#eafaf1", border: "1.5px solid #a9dfbf", borderRadius: "8px", padding: "8px 14px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "700", color: "#1a8a4a" }}>📋 نسخ الدعاء</button>
              </div>
            )}
          </div>
        ))
      }
      {editingItem && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", width: "100%", maxHeight: "85vh", overflowY: "auto" }}>
            <div style={{ fontWeight: "800", fontSize: "16px", marginBottom: "14px", color: "#1a8a4a" }}>✏️ تعديل الدعاء</div>
            <input value={editForm.title || ""} onChange={e => setEditForm(p => ({ ...p, title: e.target.value }))} placeholder="العنوان" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
            <textarea value={editForm.text || ""} onChange={e => setEditForm(p => ({ ...p, text: e.target.value }))} placeholder="نص الدعاء" rows={5} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", resize: "vertical", boxSizing: "border-box", fontSize: "15px" }} />
            <input value={editForm.source || ""} onChange={e => setEditForm(p => ({ ...p, source: e.target.value }))} placeholder="المصدر" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "12px", boxSizing: "border-box" }} />
            <div style={{ display: "flex", gap: "8px" }}>
              <button onClick={saveEdit} style={{ flex: 1, padding: "12px", background: "#1a8a4a", color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>حفظ</button>
              <button onClick={() => setEditingItem(null)} style={{ flex: 1, padding: "12px", background: "#f0f0f0", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== WATER SCHEDULE PAGE ====================
function WaterSchedulePage({ isAdmin, adminRole, editorPerms, onBack }) {
  const [schedule,    setSchedule]    = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [showForm,    setShowForm]    = useState(false);
  const [form,        setForm]        = useState({ neighborhood: "", days: "", time: "", notes: "" });
  const [editingItem, setEditingItem] = useState(null);
  const [editForm,    setEditForm]    = useState({});

  const canEdit = canDo("water", isAdmin, adminRole, editorPerms);
  const isSuper = adminRole === "super";

  useEffect(() => { loadSchedule(); }, []);

  async function loadSchedule() {
    setLoading(true);
    const data = await supabase("water_schedule", "GET", null, "?order=created_at.asc");
    setSchedule(data || []); setLoading(false);
  }

  async function addEntry() {
    if (!form.neighborhood.trim()) return alert("اسم الحي مطلوب!");
    await supabase("water_schedule", "POST", form);
    setForm({ neighborhood: "", days: "", time: "", notes: "" }); setShowForm(false); loadSchedule();
  }

  async function deleteEntry(id) {
    if (!confirm("حذف؟")) return;
    await supabase("water_schedule", "DELETE", null, `?id=eq.${id}`); loadSchedule();
  }

  async function saveEdit() {
    await supabase("water_schedule", "PATCH", editForm, `?id=eq.${editingItem}`);
    setEditingItem(null); loadSchedule();
  }

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <button onClick={onBack} style={{ background: "#f0f0f0", border: "none", borderRadius: "10px", padding: "8px 16px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", marginBottom: "16px", fontWeight: "700" }}>← رجوع</button>
      <div style={{ background: "linear-gradient(135deg,#1a5276,#2980b9)", borderRadius: "14px", padding: "16px", marginBottom: "16px", color: "#fff", textAlign: "center" }}>
        <div style={{ fontWeight: "800", fontSize: "18px" }}>💧 جدول توزيع المياه</div>
      </div>
      {canEdit && <button onClick={() => setShowForm(!showForm)} style={{ width: "100%", padding: "12px", background: "linear-gradient(135deg,#2980b9,#1a5276)", color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginBottom: "16px" }}>+ إضافة موعد</button>}
      {showForm && (
        <div style={{ background: "#ebf5fb", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #aed6f1" }}>
          {[["neighborhood","اسم الحي *"],["days","أيام الوصول"],["time","وقت الوصول"],["notes","ملاحظات"]].map(([k,ph]) => (
            <input key={k} value={form[k]} onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))} placeholder={ph}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #aed6f1", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          ))}
          <button onClick={addEntry} style={{ width: "100%", padding: "12px", background: "#2980b9", color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>حفظ</button>
        </div>
      )}
      {loading ? <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div> :
        schedule.length === 0 ? <div style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>لا يوجد جدول بعد</div> :
        schedule.map(s => (
          <div key={s.id} style={{ background: "#fff", borderRadius: "12px", padding: "14px 16px", marginBottom: "10px", border: "1.5px solid #aed6f1", boxShadow: "0 2px 8px rgba(0,0,0,.05)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ fontWeight: "800", fontSize: "15px", color: "#1a5276" }}>📍 {s.neighborhood}</div>
              <div style={{ display: "flex", gap: "6px" }}>
                {isSuper && <button onClick={() => { setEditingItem(s.id); setEditForm({ neighborhood: s.neighborhood, days: s.days, time: s.time, notes: s.notes }); }} style={{ background: "#ebf5fb", border: "none", borderRadius: "8px", padding: "5px 7px", cursor: "pointer" }}><Icon name="edit" size={14} color="#2980b9" /></button>}
                {canEdit  && <button onClick={() => deleteEntry(s.id)} style={{ background: "#fdedec", border: "none", borderRadius: "8px", padding: "5px 7px", cursor: "pointer" }}><Icon name="trash" size={14} color="#c0392b" /></button>}
              </div>
            </div>
            {s.days  && <div style={{ fontSize: "13px", color: "#555", marginTop: "6px" }}>📅 {s.days}</div>}
            {s.time  && <div style={{ fontSize: "13px", color: "#555", marginTop: "4px" }}>🕐 {s.time}</div>}
            {s.notes && <div style={{ fontSize: "12px", color: "#888", marginTop: "4px" }}>📝 {s.notes}</div>}
          </div>
        ))
      }
      {editingItem && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", width: "100%" }}>
            <div style={{ fontWeight: "800", fontSize: "16px", marginBottom: "14px", color: "#2980b9" }}>✏️ تعديل جدول المياه</div>
            {[["neighborhood","الحي"],["days","أيام الوصول"],["time","وقت الوصول"],["notes","ملاحظات"]].map(([k,ph]) => (
              <input key={k} value={editForm[k] || ""} onChange={e => setEditForm(p => ({ ...p, [k]: e.target.value }))} placeholder={ph}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
            ))}
            <div style={{ display: "flex", gap: "8px" }}>
              <button onClick={saveEdit} style={{ flex: 1, padding: "12px", background: "#2980b9", color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>حفظ</button>
              <button onClick={() => setEditingItem(null)} style={{ flex: 1, padding: "12px", background: "#f0f0f0", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== POLL PAGE ====================
function PollPage({ isAdmin, adminRole, onBack }) {
  const [poll,     setPoll]     = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [voted,    setVoted]    = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form,     setForm]     = useState({ question: "", option1: "", option2: "", option3: "", option4: "" });

  useEffect(() => { loadPoll(); }, []);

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
    await supabase("polls", "POST", { question: form.question, options: JSON.stringify(options), votes: JSON.stringify(options.map(() => 0)) });
    setForm({ question: "", option1: "", option2: "", option3: "", option4: "" }); setShowForm(false); loadPoll();
  }

  async function vote(index) {
    if (voted || !poll) return;
    const votes = JSON.parse(poll.votes || "[]");
    votes[index] = (votes[index] || 0) + 1;
    await supabase("polls", "PATCH", { votes: JSON.stringify(votes) }, `?id=eq.${poll.id}`);
    localStorage.setItem("voted_poll_" + poll.id, "1"); setVoted(true); loadPoll();
  }

  async function deletePoll() {
    if (!confirm("حذف الاستطلاع؟")) return;
    await supabase("polls", "DELETE", null, `?id=eq.${poll.id}`); setPoll(null);
  }

  const options = poll ? JSON.parse(poll.options || "[]") : [];
  const votes   = poll ? JSON.parse(poll.votes   || "[]") : [];
  const total   = votes.reduce((a, b) => a + b, 0);

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <button onClick={onBack} style={{ background: "#f0f0f0", border: "none", borderRadius: "10px", padding: "8px 16px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", marginBottom: "16px", fontWeight: "700" }}>← رجوع</button>
      <div style={{ background: "linear-gradient(135deg,#8e44ad,#6c3483)", borderRadius: "14px", padding: "16px", marginBottom: "16px", color: "#fff", textAlign: "center" }}>
        <div style={{ fontWeight: "800", fontSize: "18px" }}>📊 استطلاع الرأي</div>
      </div>
      {isAdmin && <button onClick={() => setShowForm(!showForm)} style={{ width: "100%", padding: "12px", background: "linear-gradient(135deg,#8e44ad,#6c3483)", color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginBottom: "16px" }}>+ إنشاء استطلاع جديد</button>}
      {showForm && (
        <div style={{ background: "#f5eef8", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #d2b4de" }}>
          <input value={form.question} onChange={e => setForm(p => ({ ...p, question: e.target.value }))} placeholder="السؤال *" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #d2b4de", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          {["option1","option2","option3","option4"].map((k,i) => (
            <input key={k} value={form[k]} onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))} placeholder={`الخيار ${i+1} ${i < 2 ? "*" : "(اختياري)"}`}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #d2b4de", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          ))}
          <button onClick={createPoll} style={{ width: "100%", padding: "12px", background: "#8e44ad", color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>نشر الاستطلاع</button>
        </div>
      )}
      {loading ? <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div> :
        !poll ? <div style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>لا يوجد استطلاع حالياً</div> : (
          <div style={{ background: "#fff", borderRadius: "14px", padding: "16px", border: "1.5px solid #d2b4de" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
              <div style={{ fontWeight: "800", fontSize: "15px", color: "#2c3e50", flex: 1 }}>{poll.question}</div>
              {adminRole === "super" && <button onClick={deletePoll} style={{ background: "#fdedec", border: "none", borderRadius: "8px", padding: "5px 7px", cursor: "pointer" }}><Icon name="trash" size={14} color="#c0392b" /></button>}
            </div>
            {options.map((opt, i) => {
              const pct = total > 0 ? Math.round((votes[i] || 0) / total * 100) : 0;
              return (
                <div key={i} style={{ marginBottom: "10px" }}>
                  <button onClick={() => vote(i)} disabled={voted} style={{ width: "100%", padding: "12px 14px", borderRadius: "10px", border: "2px solid #8e44ad", background: voted ? "#f5eef8" : "#fff", cursor: voted ? "default" : "pointer", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "600", color: "#2c3e50", textAlign: "right", position: "relative", overflow: "hidden" }}>
                    {voted && <div style={{ position: "absolute", right: 0, top: 0, height: "100%", width: `${pct}%`, background: "#d2b4de", opacity: .4, transition: "width .5s" }} />}
                    <span style={{ position: "relative" }}>{opt}</span>
                    {voted && <span style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", fontWeight: "800", color: "#8e44ad" }}>{pct}%</span>}
                  </button>
                </div>
              );
            })}
            <div style={{ textAlign: "center", fontSize: "12px", color: "#888", marginTop: "8px" }}>{voted ? `إجمالي الأصوات: ${total}` : "اضغط على خيارك للتصويت"}</div>
          </div>
        )
      }
    </div>
  );
}

// ==================== EVENTS PAGE ====================
function EventsPage({ isAdmin, adminRole, editorPerms, onBack }) {
  const [events,      setEvents]      = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [showForm,    setShowForm]    = useState(false);
  const [form,        setForm]        = useState({ title: "", date: "", time: "", location: "", description: "" });
  const [editingItem, setEditingItem] = useState(null);
  const [editForm,    setEditForm]    = useState({});

  const canEdit = canDo("events", isAdmin, adminRole, editorPerms);
  const isSuper = adminRole === "super";

  useEffect(() => { loadEvents(); }, []);

  async function loadEvents() {
    setLoading(true);
    const data = await supabase("events", "GET", null, "?order=date.asc");
    setEvents(data || []); setLoading(false);
  }

  async function addEvent() {
    if (!form.title.trim() || !form.date) return alert("العنوان والتاريخ مطلوبان!");
    await supabase("events", "POST", form);
    setForm({ title: "", date: "", time: "", location: "", description: "" }); setShowForm(false); loadEvents();
  }

  async function deleteEvent(id) {
    if (!confirm("حذف الفعالية؟")) return;
    await supabase("events", "DELETE", null, `?id=eq.${id}`); loadEvents();
  }

  async function saveEdit() {
    await supabase("events", "PATCH", editForm, `?id=eq.${editingItem}`);
    setEditingItem(null); loadEvents();
  }

  const fmt = d => new Date(d).toLocaleDateString("ar-SY", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <button onClick={onBack} style={{ background: "#f0f0f0", border: "none", borderRadius: "10px", padding: "8px 16px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", marginBottom: "16px", fontWeight: "700" }}>← رجوع</button>
      <div style={{ background: "linear-gradient(135deg,#d35400,#a04000)", borderRadius: "14px", padding: "16px", marginBottom: "16px", color: "#fff", textAlign: "center" }}>
        <div style={{ fontWeight: "800", fontSize: "18px" }}>🗓️ الفعاليات والمناسبات</div>
      </div>
      {canEdit && <button onClick={() => setShowForm(!showForm)} style={{ width: "100%", padding: "12px", background: "linear-gradient(135deg,#d35400,#a04000)", color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginBottom: "16px" }}>+ إضافة فعالية</button>}
      {showForm && (
        <div style={{ background: "#fdf2e9", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #f0b27a" }}>
          <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="عنوان الفعالية *" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f0b27a", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f0b27a", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <input value={form.time} onChange={e => setForm(p => ({ ...p, time: e.target.value }))} placeholder="الوقت" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f0b27a", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <input value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} placeholder="المكان" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f0b27a", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="وصف الفعالية" rows={3} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f0b27a", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", resize: "none", boxSizing: "border-box" }} />
          <button onClick={addEvent} style={{ width: "100%", padding: "12px", background: "#d35400", color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>حفظ</button>
        </div>
      )}
      {loading ? <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div> :
        events.length === 0 ? <div style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>لا توجد فعاليات قادمة</div> :
        events.map(ev => (
          <div key={ev.id} style={{ background: "#fff", borderRadius: "14px", marginBottom: "12px", overflow: "hidden", border: "1.5px solid #f0b27a" }}>
            <div style={{ background: "linear-gradient(135deg,#d35400,#a04000)", padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ color: "#fff", fontWeight: "800", fontSize: "15px" }}>{ev.title}</div>
              <div style={{ display: "flex", gap: "6px" }}>
                {isSuper && <button onClick={() => { setEditingItem(ev.id); setEditForm({ title: ev.title, date: ev.date, time: ev.time, location: ev.location, description: ev.description }); }} style={{ background: "rgba(255,255,255,.2)", border: "none", borderRadius: "8px", padding: "5px 7px", cursor: "pointer" }}><Icon name="edit" size={14} color="#fff" /></button>}
                {canEdit  && <button onClick={() => deleteEvent(ev.id)} style={{ background: "rgba(255,255,255,.2)", border: "none", borderRadius: "8px", padding: "5px 7px", cursor: "pointer" }}><Icon name="trash" size={14} color="#fff" /></button>}
              </div>
            </div>
            <div style={{ padding: "12px 16px" }}>
              <div style={{ fontSize: "13px", color: "#555", marginBottom: "4px" }}>📅 {fmt(ev.date)}</div>
              {ev.time        && <div style={{ fontSize: "13px", color: "#555", marginBottom: "4px" }}>🕐 {ev.time}</div>}
              {ev.location    && <div style={{ fontSize: "13px", color: "#555", marginBottom: "4px" }}>📍 {ev.location}</div>}
              {ev.description && <div style={{ fontSize: "13px", color: "#777", marginTop: "8px", lineHeight: "1.6" }}>{ev.description}</div>}
            </div>
          </div>
        ))
      }
      {editingItem && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", width: "100%", maxHeight: "85vh", overflowY: "auto" }}>
            <div style={{ fontWeight: "800", fontSize: "16px", marginBottom: "14px", color: "#d35400" }}>✏️ تعديل الفعالية</div>
            <input value={editForm.title || ""} onChange={e => setEditForm(p => ({ ...p, title: e.target.value }))} placeholder="العنوان" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
            <input type="date" value={editForm.date || ""} onChange={e => setEditForm(p => ({ ...p, date: e.target.value }))} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
            <input value={editForm.time || ""} onChange={e => setEditForm(p => ({ ...p, time: e.target.value }))} placeholder="الوقت" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
            <input value={editForm.location || ""} onChange={e => setEditForm(p => ({ ...p, location: e.target.value }))} placeholder="المكان" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
            <textarea value={editForm.description || ""} onChange={e => setEditForm(p => ({ ...p, description: e.target.value }))} placeholder="الوصف" rows={3} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontFamily: "'Cairo', sans-serif", marginBottom: "12px", resize: "none", boxSizing: "border-box" }} />
            <div style={{ display: "flex", gap: "8px" }}>
              <button onClick={saveEdit} style={{ flex: 1, padding: "12px", background: "#d35400", color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>حفظ</button>
              <button onClick={() => setEditingItem(null)} style={{ flex: 1, padding: "12px", background: "#f0f0f0", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== WEATHER PAGE ====================
function WeatherPage({ onBack }) {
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
      <div style={{ background: "linear-gradient(135deg,#1a5276,#2980b9)", borderRadius: "14px", padding: "16px", marginBottom: "16px", color: "#fff", textAlign: "center" }}>
        <div style={{ fontWeight: "800", fontSize: "18px" }}>🌤️ طقس بنش</div>
      </div>

      {loading
        ? <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div>
        : !current
          ? <div style={{ textAlign: "center", padding: "40px", color: "#e74c3c" }}>تعذر تحميل بيانات الطقس</div>
          : (
            <>
              {/* بطاقة الأرقام */}
              <div style={{ background: "#fff", borderRadius: "16px", padding: "24px", border: "1.5px solid #aed6f1", textAlign: "center", marginBottom: "16px" }}>
                <div style={{ fontSize: "72px", marginBottom: "8px" }}>
                  {current.weatherCode <= 113 ? "☀️" : current.weatherCode <= 176 ? "⛅" : current.weatherCode <= 248 ? "🌫️" : current.weatherCode <= 314 ? "🌧️" : "⛈️"}
                </div>
                <div style={{ fontSize: "48px", fontWeight: "900", color: "#1a5276" }}>{current.temp_C}°</div>
                <div style={{ fontSize: "16px", color: "#555", marginBottom: "16px" }}>{desc}</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  {[
                    ["الرطوبة",  current.humidity + "%"],
                    ["الرياح",   current.windspeedKmph + " km/h"],
                    ["الإحساس", current.FeelsLikeC + "°"],
                    ["الرؤية",   current.visibility + " km"]
                  ].map(([label, val]) => (
                    <div key={label} style={{ background: "#ebf5fb", borderRadius: "12px", padding: "12px" }}>
                      <div style={{ fontSize: "11px", color: "#888" }}>{label}</div>
                      <div style={{ fontWeight: "800", color: "#1a5276", fontSize: "16px" }}>{val}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* ملخص الذكاء الاصطناعي */}
              <div style={{ background: "linear-gradient(135deg,#1a8a4a,#145a32)", borderRadius: "16px", padding: "18px", color: "#fff" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
                  <span style={{ fontSize: "22px" }}>🤖</span>
                  <span style={{ fontWeight: "800", fontSize: "15px" }}>ملخص الطقس بالذكاء الاصطناعي</span>
                </div>
                <div style={{ fontSize: "14px", lineHeight: "1.9", opacity: .95 }}>
                  {aiLoading ? "جاري تجهيز الملخص..." : aiSummary || "لا توجد معلومات متاحة في الوقت الحالي."}
                </div>
              </div>
            </>
          )
      }
    </div>
  );
}

// ==================== GALLERY PAGE ====================
function GalleryPage({ isAdmin, adminRole, editorPerms, onBack }) {
  const [photos,   setPhotos]   = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form,     setForm]     = useState({ title: "", image_url: "" });
  const [selected, setSelected] = useState(null);

  const canEdit = canDo("gallery", isAdmin, adminRole, editorPerms);

  useEffect(() => { loadPhotos(); }, []);
  async function loadPhotos() { setLoading(true); const data = await supabase("gallery", "GET", null, "?order=created_at.desc"); setPhotos(data || []); setLoading(false); }
  async function addPhoto() { if (!form.image_url.trim()) return alert("رابط الصورة مطلوب!"); await supabase("gallery", "POST", form); setForm({ title: "", image_url: "" }); setShowForm(false); loadPhotos(); }
  async function deletePhoto(id) { if (!confirm("حذف الصورة؟")) return; await supabase("gallery", "DELETE", null, `?id=eq.${id}`); loadPhotos(); }

  return (
    <div style={{ padding: "16px", fontFamily: "'Cairo', sans-serif" }}>
      <button onClick={onBack} style={{ background: "#f0f0f0", border: "none", borderRadius: "10px", padding: "8px 16px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", marginBottom: "16px", fontWeight: "700" }}>← رجوع</button>
      <div style={{ background: "linear-gradient(135deg,#c0392b,#922b21)", borderRadius: "14px", padding: "16px", marginBottom: "16px", color: "#fff", textAlign: "center" }}>
        <div style={{ fontWeight: "800", fontSize: "18px" }}>📸 معرض صور بنش</div>
      </div>
      {canEdit && <button onClick={() => setShowForm(!showForm)} style={{ width: "100%", padding: "12px", background: "linear-gradient(135deg,#c0392b,#922b21)", color: "#fff", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginBottom: "16px" }}>+ إضافة صورة</button>}
      {showForm && (
        <div style={{ background: "#fdedec", borderRadius: "12px", padding: "16px", marginBottom: "16px", border: "2px solid #f1948a" }}>
          <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="عنوان الصورة" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f1948a", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <input value={form.image_url} onChange={e => setForm(p => ({ ...p, image_url: e.target.value }))} placeholder="رابط الصورة *" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f1948a", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box" }} />
          <button onClick={addPhoto} style={{ width: "100%", padding: "12px", background: "#c0392b", color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>حفظ</button>
        </div>
      )}
      {loading ? <div style={{ textAlign: "center", padding: "40px", color: "#888" }}>جاري التحميل...</div> :
        photos.length === 0 ? <div style={{ textAlign: "center", padding: "40px", color: "#aaa" }}>لا توجد صور بعد</div> : (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            {photos.map(p => (
              <div key={p.id} style={{ borderRadius: "12px", overflow: "hidden", position: "relative", cursor: "pointer" }} onClick={() => setSelected(p)}>
                <img src={p.image_url} alt={p.title} style={{ width: "100%", height: "130px", objectFit: "cover" }} onError={e => e.target.style.display = "none"} />
                {p.title && <div style={{ position: "absolute", bottom: 0, right: 0, left: 0, background: "linear-gradient(transparent,rgba(0,0,0,.7))", padding: "8px", color: "#fff", fontSize: "11px", fontWeight: "700" }}>{p.title}</div>}
                {canEdit && <button onClick={e => { e.stopPropagation(); deletePhoto(p.id); }} style={{ position: "absolute", top: "6px", left: "6px", background: "rgba(231,76,60,.9)", border: "none", borderRadius: "6px", padding: "4px 6px", cursor: "pointer" }}><Icon name="trash" size={13} color="#fff" /></button>}
              </div>
            ))}
          </div>
        )
      }
      {selected && (
        <div onClick={() => setSelected(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.9)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div onClick={e => e.stopPropagation()} style={{ width: "100%", maxWidth: "400px" }}>
            <img src={selected.image_url} alt={selected.title} style={{ width: "100%", borderRadius: "14px", maxHeight: "70vh", objectFit: "contain" }} />
            {selected.title && <div style={{ color: "#fff", textAlign: "center", marginTop: "12px", fontWeight: "700", fontSize: "15px" }}>{selected.title}</div>}
            <button onClick={() => setSelected(null)} style={{ width: "100%", marginTop: "12px", padding: "12px", background: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>إغلاق</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== VISITOR STATS ====================
function VisitorStats({ darkMode }) {
  const [stats,   setStats]   = useState(null);
  const [loading, setLoading] = useState(true);
  const cardBg    = darkMode ? "#16213e" : "#fff";
  const borderColor = darkMode ? "#2a2a4a" : "#f0f0f0";
  const textColor = darkMode ? "#e0e0e0" : "#2c3e50";
  useEffect(() => { loadStats(); }, []);
  async function loadStats() {
    setLoading(true);
    const data = await supabase("visitor_logs", "GET", null, "");
    if (!data) { setLoading(false); return; }
    const now   = new Date();
    const today = data.filter(v => new Date(v.visited_at).toDateString() === now.toDateString()).length;
    const month = data.filter(v => { const d = new Date(v.visited_at); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).length;
    const year  = data.filter(v => new Date(v.visited_at).getFullYear() === now.getFullYear()).length;
    setStats({ today, month, year, total: data.length }); setLoading(false);
  }
  return (
    <div style={{ background: cardBg, borderRadius: "14px", padding: "16px", marginBottom: "10px", border: `1.5px solid ${borderColor}` }}>
      <div style={{ fontWeight: "800", fontSize: "14px", color: "#2980b9", marginBottom: "12px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span>👁️ إحصائيات الزوار</span>
        <button onClick={loadStats} style={{ background: "none", border: "1.5px solid #2980b9", borderRadius: "8px", padding: "4px 10px", color: "#2980b9", fontFamily: "'Cairo', sans-serif", fontSize: "12px", cursor: "pointer" }}>تحديث</button>
      </div>
      {loading ? <div style={{ textAlign: "center", padding: "20px", color: "#aaa", fontSize: "13px", fontFamily: "'Cairo', sans-serif" }}>جاري التحميل...</div> :
        !stats ? <div style={{ textAlign: "center", padding: "20px", color: "#e74c3c", fontSize: "13px" }}>تعذر تحميل البيانات</div> :
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
          {[["📅","اليوم",stats.today,"#27ae60"],["🗓️","هذا الشهر",stats.month,"#2980b9"],["📆","هذه السنة",stats.year,"#8e44ad"],["👥","إجمالي الكل",stats.total,"#c0392b"]].map(([icon,label,val,color]) => (
            <div key={label} style={{ background: `${color}12`, border: `1.5px solid ${color}33`, borderRadius: "12px", padding: "14px", textAlign: "center" }}>
              <div style={{ fontSize: "22px", marginBottom: "4px" }}>{icon}</div>
              <div style={{ fontWeight: "900", fontSize: "22px", color }}>{val}</div>
              <div style={{ fontSize: "11px", color: textColor, fontFamily: "'Cairo', sans-serif", marginTop: "2px" }}>{label}</div>
            </div>
          ))}
        </div>
      }
    </div>
  );
}

// ==================== ADMIN USERS MANAGER ====================
function AdminUsersManager({ darkMode }) {
  const [admins,   setAdmins]   = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form,     setForm]     = useState({ username: "", password: "", role: "editor" });
  const cardBg    = darkMode ? "#16213e" : "#fff";
  const borderColor = darkMode ? "#2a2a4a" : "#f0f0f0";
  const textColor = darkMode ? "#e0e0e0" : "#2c3e50";
  useEffect(() => { loadAdmins(); }, []);
  async function loadAdmins() { setLoading(true); const data = await supabase("admins", "GET", null, "?order=id.asc"); setAdmins(data || []); setLoading(false); }
  async function addAdmin() {
    if (!form.username.trim() || !form.password.trim()) return alert("الاسم وكلمة المرور مطلوبان!");
    const hp  = await hashPassword(form.password);
    const res = await supabase("admins", "POST", { ...form, password: hp });
    if (res) { setForm({ username: "", password: "", role: "editor" }); setShowForm(false); loadAdmins(); }
    else alert("حدث خطأ! ربما اسم المستخدم مكرر.");
  }
  async function deleteAdmin(id) { if (!confirm("حذف هذا المستخدم؟")) return; await supabase("admins", "DELETE", null, `?id=eq.${id}`); loadAdmins(); }
  async function updatePassword(id, username) {
    const newPass = prompt(`كلمة المرور الجديدة لـ ${username}:`);
    if (!newPass) return;
    await supabase("admins", "PATCH", { password: await hashPassword(newPass) }, `?id=eq.${id}`);
    alert("✅ تم تغيير كلمة المرور!"); loadAdmins();
  }
  return (
    <div style={{ background: cardBg, borderRadius: "14px", padding: "16px", marginBottom: "10px", border: `1.5px solid ${borderColor}` }}>
      <div style={{ fontWeight: "800", fontSize: "14px", color: "#c0392b", marginBottom: "12px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span>👥 إدارة المستخدمين</span>
        <button onClick={() => setShowForm(!showForm)} style={{ background: "#c0392b", color: "#fff", border: "none", borderRadius: "8px", padding: "6px 12px", cursor: "pointer", fontFamily: "'Cairo', sans-serif", fontSize: "12px", fontWeight: "700", display: "flex", alignItems: "center", gap: "4px" }}><Icon name="plus" size={14} color="#fff" /> إضافة</button>
      </div>
      {showForm && ( // ====== تكملة من AdminUsersManager ======
// ضع هذا الكود بعد السطر الذي يبدأ بـ:
// {showForm && (

        <div style={{ background: "#fdedec", borderRadius: "12px", padding: "14px", marginBottom: "12px", border: "1.5px solid #f1948a" }}>
          <input value={form.username} onChange={e => setForm(p => ({ ...p, username: e.target.value }))} placeholder="اسم المستخدم"
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f1948a", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <input value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} placeholder="كلمة المرور"
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f1948a", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
          <div style={{ marginBottom: "10px" }}>
            <div style={{ fontSize: "13px", color: "#666", marginBottom: "6px", fontFamily: "'Cairo', sans-serif" }}>الصلاحية:</div>
            <div style={{ display: "flex", gap: "8px" }}>
              {[{ v: "editor", l: "محرر" }, { v: "super", l: "مدير رئيسي" }].map(r => (
                <button key={r.v} onClick={() => setForm(p => ({ ...p, role: r.v }))} style={{
                  flex: 1, padding: "8px", borderRadius: "8px", border: "none", cursor: "pointer",
                  background: form.role === r.v ? "#c0392b" : "#f0f0f0",
                  color: form.role === r.v ? "#fff" : "#555",
                  fontFamily: "'Cairo', sans-serif", fontWeight: "700", fontSize: "13px",
                }}>{r.l}</button>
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
        admins.map(admin => (
          <div key={admin.id} style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "12px", borderRadius: "10px", marginBottom: "8px",
            background: admin.role === "super" ? "#fdedec" : "#f8f9fa",
            border: `1.5px solid ${admin.role === "super" ? "#f1948a" : "#e8e8e8"}`,
          }}>
            <div>
              <div style={{ fontWeight: "700", fontSize: "13px", color: textColor, fontFamily: "'Cairo', sans-serif" }}>
                {admin.role === "super" ? "👑" : "✏️"} {admin.username}
              </div>
              <div style={{ fontSize: "11px", color: "#888", marginTop: "2px", fontFamily: "'Cairo', sans-serif" }}>
                {admin.role === "super" ? "مدير رئيسي" : "محرر"}
              </div>
            </div>
            <div style={{ display: "flex", gap: "6px" }}>
              <button onClick={() => updatePassword(admin.id, admin.username)} style={{
                background: "#ebf5fb", border: "1.5px solid #aed6f1", borderRadius: "8px",
                padding: "6px 10px", cursor: "pointer", fontFamily: "'Cairo', sans-serif",
                fontSize: "11px", fontWeight: "700", color: "#2980b9",
              }}>🔑 تغيير</button>
              {admin.role !== "super" && (
                <button onClick={() => deleteAdmin(admin.id)} style={{
                  background: "#fdedec", border: "1.5px solid #f1948a", borderRadius: "8px",
                  padding: "6px 8px", cursor: "pointer",
                }}>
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

// ==================== EDITOR PERMISSIONS MANAGER ====================
function EditorPermissionsManager({ editorPerms, setEditorPerms, darkMode }) {
  const cardBg = darkMode ? "#16213e" : "#fff";
  const borderColor = darkMode ? "#2a2a4a" : "#f0f0f0";
  const textColor = darkMode ? "#e0e0e0" : "#2c3e50";

  const permItems = [
    { key: "contacts",    label: "إضافة جهات الاتصال",       icon: "📞" },
    { key: "news",        label: "إضافة الأخبار",             icon: "📰" },
    { key: "obituary",   label: "إضافة الوفيات",             icon: "🕊️" },
    { key: "ads",         label: "إدارة الإعلانات",           icon: "📢" },
    { key: "lost",        label: "إدارة المفقودات",           icon: "🔍" },
    { key: "links",       label: "إضافة الروابط",             icon: "🔗" },
    { key: "transport",   label: "إضافة السائقين",            icon: "🚗" },
    { key: "mosques",     label: "إضافة المساجد",             icon: "🕌" },
    { key: "electricity", label: "تغيير حالة الكهرباء",       icon: "⚡" },
    { key: "water",       label: "جدول توزيع المياه",         icon: "💧" },
    { key: "events",      label: "إضافة الفعاليات",           icon: "🗓️" },
    { key: "gallery",     label: "معرض الصور",                icon: "📸" },
    { key: "poll",        label: "إنشاء استطلاع",             icon: "📊" },
    { key: "ticker",      label: "تعديل الشريط الإخباري",     icon: "📡" },
    { key: "realestate", label: "إدارة العقارات", icon: "🏠" },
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
      <div style={{ fontWeight: "800", fontSize: "14px", color: "#8e44ad", marginBottom: "4px", display: "flex", alignItems: "center", gap: "8px" }}>
        🛡️ صلاحيات المحررين
      </div>
      <div style={{ fontSize: "12px", color: "#aaa", fontFamily: "'Cairo', sans-serif", marginBottom: "14px" }}>
        تحكم في ما يستطيع المحررون فعله — المدير الرئيسي يملك كامل الصلاحيات دائماً
      </div>
      {permItems.map(item => {
        const isOn = editorPerms[item.key] !== false;
        return (
          <div key={item.key} style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "10px 12px", borderRadius: "10px", marginBottom: "6px",
            background: isOn ? "#f5eef8" : "#f8f8f8",
            border: `1.5px solid ${isOn ? "#d2b4de" : "#e8e8e8"}`,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontSize: "18px" }}>{item.icon}</span>
              <span style={{ fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "600", color: textColor }}>
                {item.label}
              </span>
            </div>
            <div onClick={() => togglePerm(item.key)} style={{
              width: "44px", height: "24px", borderRadius: "20px",
              background: isOn ? "#8e44ad" : "#ccc",
              position: "relative", cursor: "pointer", transition: "background 0.3s", flexShrink: 0,
            }}>
              <div style={{
                position: "absolute", top: "3px",
                right: isOn ? "3px" : "20px",
                width: "18px", height: "18px", borderRadius: "50%",
                background: "#fff", transition: "right 0.3s",
                boxShadow: "0 1px 4px rgba(0,0,0,0.3)",
              }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ==================== AD BANNER MANAGER ====================
function AdBannerManager({ darkMode }) {
  const [adData, setAdData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    is_active: false, title: "",
    description: "", phone: "", image_url: ""
  });

  const cardBg = darkMode ? "#16213e" : "#fff";
  const border = darkMode ? "#2a2a4a" : "#f0f0f0";

  useEffect(() => { loadAd(); }, []);

  async function loadAd() {
    setLoading(true);
    const data = await supabase("ads_banner", "GET", null, "?limit=1");
    if (data && data[0]) { setAdData(data[0]); setForm(data[0]); }
    setLoading(false);
  }

  async function saveAd() {
  if (form.is_active && !form.title.trim()) return alert("يجب إدخال عنوان الإعلان!");
  setSaving(true);
  if (adData) {
    await supabase("ads_banner", "PATCH",
      { ...form, updated_at: new Date().toISOString() },
      `?id=eq.${adData.id}`
    );
  } else {
    await supabase("ads_banner", "POST",
      { ...form, updated_at: new Date().toISOString() }
    );
  }
  setSaving(false);
  alert(form.is_active ? "✅ تم تفعيل الإعلان!" : "⏸️ تم إيقاف الإعلان");
  loadAd();
}

  if (loading) return null;

  return (
    <div style={{ background: cardBg, borderRadius: "14px", padding: "16px", marginBottom: "10px", border: `1.5px solid ${border}` }}>
      <div style={{ fontWeight: "800", fontSize: "14px", color: "#e67e22", marginBottom: "14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span>📢 إعلان بطاقة الكهرباء</span>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontSize: "12px", color: form.is_active ? "#27ae60" : "#aaa", fontFamily: "'Cairo', sans-serif" }}>
            {form.is_active ? "مفعّل" : "موقوف"}
          </span>
          <div onClick={() => setForm(p => ({ ...p, is_active: !p.is_active }))}
            style={{ width: "44px", height: "24px", borderRadius: "20px", background: form.is_active ? "#27ae60" : "#ccc", position: "relative", cursor: "pointer", transition: "background 0.3s" }}>
            <div style={{ position: "absolute", top: "3px", right: form.is_active ? "3px" : "20px", width: "18px", height: "18px", borderRadius: "50%", background: "#fff", transition: "right 0.3s", boxShadow: "0 1px 4px rgba(0,0,0,.3)" }} />
          </div>
        </div>
      </div>
      {[["title","عنوان الإعلان *"],["description","وصف مختصر (اختياري)"],["phone","رقم التواصل (اختياري)"],["image_url","رابط صورة الإعلان (اختياري)"]].map(([k, ph]) => (
        <input key={k} value={form[k] || ""} onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))} placeholder={ph}
          style={{ width: "100%", padding: "10px", borderRadius: "8px", border: `1.5px solid ${form.is_active ? "#f0b27a" : "#e8e8e8"}`, fontFamily: "'Cairo', sans-serif", fontSize: "13px", marginBottom: "8px", boxSizing: "border-box", background: darkMode ? "#0f3460" : "#fafafa", color: darkMode ? "#e0e0e0" : "#2c3e50" }} />
      ))}
      {form.title && (
        <div style={{ background: "linear-gradient(135deg,#f39c12,#e67e22)", borderRadius: "10px", padding: "10px 14px", marginBottom: "12px", display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "9px", color: "rgba(255,255,255,.7)", fontFamily: "'Cairo', sans-serif" }}>معاينة — إعلان مدفوع</div>
            <div style={{ color: "#fff", fontWeight: "800", fontSize: "13px", fontFamily: "'Cairo', sans-serif" }}>{form.title}</div>
            {form.description && <div style={{ color: "rgba(255,255,255,.85)", fontSize: "11px", fontFamily: "'Cairo', sans-serif" }}>{form.description}</div>}
          </div>
          {form.phone && <div style={{ background: "#fff", color: "#e67e22", borderRadius: "8px", padding: "6px 10px", fontSize: "11px", fontWeight: "800", fontFamily: "'Cairo', sans-serif" }}>📞 اتصل</div>}
        </div>
      )}
      <button onClick={saveAd} disabled={saving}
        style={{ width: "100%", padding: "12px", background: saving ? "#aaa" : "#e67e22", color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: saving ? "not-allowed" : "pointer" }}>
        {saving ? "جاري الحفظ..." : "💾 حفظ الإعلان"}
      </button>
    </div>
  );
}

// ==================== SOS BUTTON ====================// ==================== SOS BUTTON ====================
function SOSButton({ isAdmin, adminRole }) {
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState({ label: "", number: "", color: "#e74c3c", bg: "#fdedec" });

  const isSuper = adminRole === "super";

  const DEFAULT_CONTACTS = [
    { id: 1, label: "🚑 إسعاف", number: "110", color: "#e74c3c", bg: "#fdedec" },
    { id: 2, label: "🚒 إطفاء", number: "113", color: "#e67e22", bg: "#fdf2e9" },
    { id: 3, label: "🚔 شرطة",  number: "112", color: "#2980b9", bg: "#ebf5fb" },
  ];

  const COLOR_PRESETS = [
    { color: "#e74c3c", bg: "#fdedec" },
    { color: "#e67e22", bg: "#fdf2e9" },
    { color: "#2980b9", bg: "#ebf5fb" },
    { color: "#27ae60", bg: "#eafaf1" },
    { color: "#8e44ad", bg: "#f5eef8" },
    { color: "#2c3e50", bg: "#eaecee" },
  ];

  async function loadContacts() {
    setLoading(true);
    const data = await supabase("sos_contacts", "GET", null, "?order=sort_order.asc,id.asc");
    setContacts(data && data.length > 0 ? data : DEFAULT_CONTACTS);
    setLoading(false);
  }

  async function addContact() {
    if (!form.label.trim() || !form.number.trim()) return alert("الاسم والرقم مطلوبان!");
    await supabase("sos_contacts", "POST", { ...form, sort_order: contacts.length + 1 });
    setForm({ label: "", number: "", color: "#e74c3c", bg: "#fdedec" });
    setShowAddForm(false);
    loadContacts();
  }

  async function saveEdit() {
    await supabase("sos_contacts", "PATCH", form, `?id=eq.${editingId}`);
    setEditingId(null);
    loadContacts();
  }

  async function deleteContact(id) {
    if (!confirm("حذف هذا الرقم؟")) return;
    await supabase("sos_contacts", "DELETE", null, `?id=eq.${id}`);
    loadContacts();
  }

  return (
    <div>
      {/* زر SOS */}
      <button
        onClick={() => { setShowModal(true); loadContacts(); }}
        style={{
          position: "fixed", bottom: "28px", left: "24px",
          width: "72px", height: "72px", borderRadius: "50%",
          background: "linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)", 
          border: "4px solid #fff",
          boxShadow: "0 8px 30px rgba(255, 107, 107, 0.6), inset 0 1px 0 rgba(255,255,255,0.3)",
          color: "#fff", fontWeight: "900", fontSize: "15px",
          fontFamily: "'Cairo', sans-serif", cursor: "pointer",
          zIndex: 500, display: "flex", alignItems: "center",
          justifyContent: "center", letterSpacing: "1.5px",
          transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
          animation: "pulse 2s infinite"
        }}
        onMouseEnter={e => {
          e.currentTarget.style.transform = "scale(1.1)";
          e.currentTarget.style.boxShadow = "0 12px 35px rgba(255, 107, 107, 0.8), inset 0 1px 0 rgba(255,255,255,0.3)";
        }}
        onMouseLeave={e => {
          e.currentTarget.style.transform = "scale(1)";
          e.currentTarget.style.boxShadow = "0 8px 30px rgba(255, 107, 107, 0.6), inset 0 1px 0 rgba(255,255,255,0.3)";
        }}>
        🆘
      </button>

      {/* مودال الأرقام */}
      {showModal && (
        <div onClick={() => setShowModal(false)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", zIndex: 2000, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div onClick={e => e.stopPropagation()}
            style={{ background: "#fff", borderRadius: "20px 20px 0 0", width: "100%", maxWidth: "430px", padding: "20px", maxHeight: "85vh", overflowY: "auto" }}>
            <div style={{ textAlign: "center", marginBottom: "16px", fontFamily: "'Cairo', sans-serif" }}>
              <div style={{ fontSize: "40px", marginBottom: "6px" }}>🆘</div>
              <div style={{ fontWeight: "800", fontSize: "18px", color: "#e74c3c" }}>أرقام الطوارئ</div>
              <div style={{ fontSize: "12px", color: "#888", marginTop: "4px" }}>اضغط على الرقم للاتصال مباشرة</div>
            </div>
            {loading
              ? <div style={{ textAlign: "center", padding: "20px", color: "#888", fontFamily: "'Cairo', sans-serif" }}>جاري التحميل...</div>
              : contacts.map(c => (
                <a key={c.id} href={"tel:" + c.number}
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: c.bg, border: "2px solid " + c.color + "44", borderRadius: "14px", padding: "16px 20px", marginBottom: "10px", textDecoration: "none" }}>
                  <span style={{ fontFamily: "'Cairo', sans-serif", fontWeight: "800", fontSize: "16px", color: c.color }}>{c.label}</span>
                  <span style={{ fontFamily: "'Cairo', sans-serif", fontWeight: "900", fontSize: "22px", color: c.color, direction: "ltr" }}>{c.number}</span>
                </a>
              ))
            }
            {isSuper && (
              <button onClick={() => { setShowModal(false); setShowEditModal(true); loadContacts(); }}
                style={{ width: "100%", marginTop: "4px", marginBottom: "8px", padding: "12px", background: "#fdedec", border: "2px solid #f5b7b1", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", fontSize: "13px", color: "#e74c3c", cursor: "pointer" }}>
                ✏️ تعديل أرقام الطوارئ
              </button>
            )}
            <button onClick={() => setShowModal(false)}
              style={{ width: "100%", padding: "14px", background: "#f0f0f0", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", fontSize: "14px", cursor: "pointer" }}>
              إغلاق
            </button>
          </div>
        </div>
      )}

      {/* مودال التعديل */}
      {showEditModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", zIndex: 2000, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div style={{ background: "#fff", borderRadius: "20px 20px 0 0", width: "100%", maxWidth: "430px", padding: "20px", maxHeight: "90vh", overflowY: "auto" }}>
            <div style={{ fontWeight: "800", fontSize: "17px", color: "#e74c3c", marginBottom: "16px", textAlign: "center" }}>
              🆘 تعديل أرقام الطوارئ
            </div>
            {contacts.map(c => (
              <div key={c.id}>
                {editingId === c.id ? (
                  <div style={{ background: "#fdf2e9", borderRadius: "12px", padding: "14px", marginBottom: "10px", border: "2px solid #f0b27a" }}>
                    <input value={form.label} onChange={e => setForm(p => ({ ...p, label: e.target.value }))}
                      placeholder="الاسم (مثال: 🚑 إسعاف)"
                      style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f0b27a", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
                    <input value={form.number} onChange={e => setForm(p => ({ ...p, number: e.target.value }))}
                      placeholder="الرقم" type="tel"
                      style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #f0b27a", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box", direction: "ltr" }} />
                    <div style={{ fontSize: "12px", color: "#888", marginBottom: "6px", fontFamily: "'Cairo', sans-serif" }}>اختر اللون:</div>
                    <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
                      {COLOR_PRESETS.map((p, i) => (
                        <div key={i} onClick={() => setForm(f => ({ ...f, color: p.color, bg: p.bg }))}
                          style={{ width: "32px", height: "32px", borderRadius: "50%", background: p.color, cursor: "pointer", border: form.color === p.color ? "3px solid #333" : "3px solid transparent" }} />
                      ))}
                    </div>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button onClick={saveEdit}
                        style={{ flex: 1, padding: "10px", background: "#e74c3c", color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>حفظ</button>
                      <button onClick={() => setEditingId(null)}
                        style={{ flex: 1, padding: "10px", background: "#f0f0f0", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", background: c.bg, border: "2px solid " + c.color + "44", borderRadius: "12px", padding: "12px 14px", marginBottom: "10px" }}>
                    <span style={{ flex: 1, fontWeight: "800", fontSize: "15px", color: c.color, fontFamily: "'Cairo', sans-serif" }}>{c.label}</span>
                    <span style={{ fontWeight: "900", fontSize: "18px", color: c.color, direction: "ltr" }}>{c.number}</span>
                    <button onClick={() => { setEditingId(c.id); setForm({ label: c.label, number: c.number, color: c.color, bg: c.bg }); }}
                      style={{ background: "rgba(255,255,255,.7)", border: "none", borderRadius: "8px", padding: "6px 8px", cursor: "pointer" }}>
                      <Icon name="edit" size={15} color={c.color} />
                    </button>
                    <button onClick={() => deleteContact(c.id)}
                      style={{ background: "rgba(255,255,255,.7)", border: "none", borderRadius: "8px", padding: "6px 8px", cursor: "pointer" }}>
                      <Icon name="trash" size={15} color="#c0392b" />
                    </button>
                  </div>
                )}
              </div>
            ))}
            {showAddForm ? (
              <div style={{ background: "#eafaf1", borderRadius: "12px", padding: "14px", marginBottom: "10px", border: "2px solid #a9dfbf" }}>
                <div style={{ fontWeight: "700", fontSize: "13px", color: "#27ae60", marginBottom: "10px", fontFamily: "'Cairo', sans-serif" }}>➕ رقم جديد</div>
                <input value={form.label} onChange={e => setForm(p => ({ ...p, label: e.target.value }))}
                  placeholder="الاسم (مثال: 🏥 مشفى)"
                  style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #a9dfbf", fontFamily: "'Cairo', sans-serif", marginBottom: "8px", boxSizing: "border-box" }} />
                <input value={form.number} onChange={e => setForm(p => ({ ...p, number: e.target.value }))}
                  placeholder="الرقم" type="tel"
                  style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #a9dfbf", fontFamily: "'Cairo', sans-serif", marginBottom: "10px", boxSizing: "border-box", direction: "ltr" }} />
                <div style={{ fontSize: "12px", color: "#888", marginBottom: "6px", fontFamily: "'Cairo', sans-serif" }}>اختر اللون:</div>
                <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
                  {COLOR_PRESETS.map((p, i) => (
                    <div key={i} onClick={() => setForm(f => ({ ...f, color: p.color, bg: p.bg }))}
                      style={{ width: "32px", height: "32px", borderRadius: "50%", background: p.color, cursor: "pointer", border: form.color === p.color ? "3px solid #333" : "3px solid transparent" }} />
                  ))}
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button onClick={addContact}
                    style={{ flex: 1, padding: "10px", background: "#27ae60", color: "#fff", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>إضافة</button>
                  <button onClick={() => { setShowAddForm(false); setForm({ label: "", number: "", color: "#e74c3c", bg: "#fdedec" }); }}
                    style={{ flex: 1, padding: "10px", background: "#f0f0f0", border: "none", borderRadius: "8px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
                </div>
              </div>
            ) : (
              <button onClick={() => { setShowAddForm(true); setForm({ label: "", number: "", color: "#e74c3c", bg: "#fdedec" }); }}
                style={{ width: "100%", padding: "12px", background: "#eafaf1", border: "2px dashed #a9dfbf", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", fontSize: "13px", color: "#27ae60", cursor: "pointer", marginBottom: "10px" }}>
                ➕ إضافة رقم جديد
              </button>
            )}
            <button onClick={() => setShowEditModal(false)}
              style={{ width: "100%", padding: "14px", background: "#f0f0f0", border: "none", borderRadius: "12px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", fontSize: "14px", cursor: "pointer" }}>
              إغلاق
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== MAIN APP ====================// ==================== MAIN APP ====================

function App() {
  const [currentPage, setCurrentPage]       = useState("home");
  const [installPrompt, setInstallPrompt] = useState(null);

useEffect(() => {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    setInstallPrompt(e);
  });
}, []);

const handleInstall = () => {
  if (installPrompt) {
    installPrompt.prompt();
  }
};
  const [drawerOpen, setDrawerOpen]         = useState(false);
  const [searchOpen, setSearchOpen]         = useState(false);
  const [errorMessage, setErrorMessage]     = useState("");
  const [isAdmin, setIsAdmin]               = useState(false);
  const [adminRole, setAdminRole]           = useState(null);
  const [adminName, setAdminName]           = useState("");
  const [darkMode, setDarkMode]             = useState(false);
  const [tickerText, setTickerText]         = useState(MOCK_TICKER);
  const [editingTicker, setEditingTicker]   = useState(false);
  const [tempTicker, setTempTicker]         = useState("");
const [elecStatus, setElecStatus] = useState(
  () => localStorage.getItem("elec_status") || "on"
);  
  const [elecTime, setElecTime]             = useState(null);
  const [elecTimer, setElecTimer]           = useState("");
  const [elecReason, setElecReason]         = useState("");
  const [showReasonModal, setShowReasonModal] = useState(false);
  const [tempReason, setTempReason]         = useState("");
  const [showElectricityPage, setShowElectricityPage] = useState(false);
  const [alertBanner, setAlertBanner]       = useState("");
  const [editingBanner, setEditingBanner]   = useState(false);
  const [tempBannerUrl, setTempBannerUrl] = useState("");
  const [tempBanner, setTempBanner]         = useState("");
  const [editorPerms, setEditorPerms]       = useState(DEFAULT_PERMS);
const [adBannerData, setAdBannerData] = useState(null); 
const [refreshing, setRefreshing] = useState(false);
const [pullStartY, setPullStartY] = useState(null);
const [pullDistance, setPullDistance] = useState(0);
const [showLoginModal, setShowLoginModal] = useState(false);
const [loginForm, setLoginForm] = useState({ username: "", password: "" });
const { showExitDialog, setShowExitDialog } = useBackButton(currentPage, setCurrentPage);

  useEffect(() => { logVisitor(); }, []);
  
  async function handleRefresh() {
  setRefreshing(true);
  clearCache("categories"); clearCache("contacts");
  clearCache("news"); clearCache("obituaries");
  clearCache("ads"); clearCache("lost_found");
  clearCache("real_estate"); clearCache("mosques");
  const [ticker, elec, elecT, elecR, banner] = await Promise.all([
    supabase("settings", "GET", null, "?key=eq.ticker"),
    supabase("settings", "GET", null, "?key=eq.electricity"),
    supabase("settings", "GET", null, "?key=eq.electricity_time"),
    supabase("settings", "GET", null, "?key=eq.electricity_reason"),
    supabase("settings", "GET", null, "?key=eq.alert_banner"),
  ]);
  if (ticker && ticker[0]) setTickerText(ticker[0].value);
if (elec && elec[0]) {
  setElecStatus(elec[0].value);
  localStorage.setItem("elec_status", elec[0].value);
}  
  if (elecT  && elecT[0]) setElecTime(elecT[0].value);
  if (elecR  && elecR[0]) setElecReason(elecR[0].value);
  if (banner && banner[0]) setAlertBanner(banner[0].value);
  const adBanner = await supabase("ads_banner", "GET", null, "?limit=1");
  if (adBanner && adBanner[0]) setAdBannerData(adBanner[0]);
  setRefreshing(false);
  setPullDistance(0);
}

  // Load all settings at once
  useEffect(() => {
    async function loadSettings() {
      const [ticker, elec, elecT, elecR, banner, perms] = await Promise.all([
        supabase("settings", "GET", null, "?key=eq.ticker"),
        supabase("settings", "GET", null, "?key=eq.electricity"),
        supabase("settings", "GET", null, "?key=eq.electricity_time"),
        supabase("settings", "GET", null, "?key=eq.electricity_reason"),
        supabase("settings", "GET", null, "?key=eq.alert_banner"),
        supabase("settings", "GET", null, "?key=eq.editor_permissions"),
      ]);
      if (ticker && ticker[0])  setTickerText(ticker[0].value);
if (elec && elec[0]) {
  setElecStatus(elec[0].value);
  localStorage.setItem("elec_status", elec[0].value);
}      
      if (elecT  && elecT[0])   setElecTime(elecT[0].value);
      if (elecR  && elecR[0])   setElecReason(elecR[0].value);
      if (banner && banner[0])  setAlertBanner(banner[0].value);
      if (perms  && perms[0])   { 
        try { setEditorPerms({ ...DEFAULT_PERMS, ...JSON.parse(perms[0].value) }); } catch {}
      }
      const adBanner = await supabase("ads_banner", "GET", null, "?limit=1");
if (adBanner && adBanner[0]) setAdBannerData(adBanner[0]);
    }
    loadSettings();
    const interval = setInterval(async () => {
      const [elec, elecR] = await Promise.all([
        supabase("settings", "GET", null, "?key=eq.electricity"),
        supabase("settings", "GET", null, "?key=eq.electricity_reason"),
      ]);
      if (elec  && elec[0])  setElecStatus(elec[0].value);
      if (elecR && elecR[0]) setElecReason(elecR[0].value);
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  // Electricity elapsed timer
  useEffect(() => {
    if (!elecTime) return;
    const update = () => {
      const diff = Date.now() - new Date(elecTime).getTime();
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      setElecTimer(h > 0 ? `منذ ${h} ساعة و${m} دقيقة` : `منذ ${m} دقيقة`);
    };
    update();
    const iv = setInterval(update, 60000);
    return () => clearInterval(iv);
  }, [elecTime]);

  // Save helpers
  const saveTicker = async (text) => {
    const ex = await supabase("settings", "GET", null, "?key=eq.ticker");
    if (ex && ex.length > 0) await supabase("settings", "PATCH", { value: text }, "?key=eq.ticker");
    else await supabase("settings", "POST", { key: "ticker", value: text });
    setTickerText(text);
  };


  const saveBanner = async (text, url = "") => {
  const value = url ? JSON.stringify({ text, url }) : text;
  const ex = await supabase("settings", "GET", null, "?key=eq.alert_banner");
  if (ex && ex.length > 0) await supabase("settings", "PATCH", { value }, "?key=eq.alert_banner");
  else await supabase("settings", "POST", { key: "alert_banner", value });
  setAlertBanner(value);
};

  // Electricity toggle — if turning off → show reason modal first
  const toggleElectricity = () => {
    if (elecStatus === "on") { setTempReason(""); setShowReasonModal(true); }
    else applyElecChange("on", "");
  };

  const applyElecChange = async (newStatus, reason) => {
    const now = new Date().toISOString();
    for (const [key, val] of [["electricity", newStatus], ["electricity_time", now], ["electricity_reason", reason]]) {
      const ex = await supabase("settings", "GET", null, `?key=eq.${key}`);
      if (ex && ex.length > 0) await supabase("settings", "PATCH", { value: val }, `?key=eq.${key}`);
      else await supabase("settings", "POST", { key, value: val });
    }
    // سجل الحدث في جدول electricity_events على Supabase (fallback إلى localStorage عند الفشل)
    try {
      await supabase("electricity_events", "POST", { status: newStatus, event_at: now, reason });
    } catch (e) {
      // إذا فشل الإدراج عن بعد، خزّن محلياً لعرض تجريبي
      try {
        const local = JSON.parse(localStorage.getItem("elec_events") || "[]");
        local.push({ id: Date.now(), status: newStatus, event_at: now, reason });
        localStorage.setItem("elec_events", JSON.stringify(local));
      } catch (e2) { console.warn("Failed to save electricity event locally:", e2); }
      console.warn("Supabase insert failed for electricity_events:", e);
    }
setElecStatus(newStatus);
localStorage.setItem("elec_status", newStatus);
setElecTime(now);
setElecReason(reason);    
    await sendNotification(
      newStatus === "off" ? "⚡ انقطاع الكهرباء" : "✅ عادت الكهرباء",
      newStatus === "off" ? (reason ? `السبب: ${reason}` : "تم إيقاف التيار الكهربائي") : "تم استعادة التيار الكهربائي",
      "electricity"
    );
  };

  const handleAdminToggle = async () => {
    if (isAdmin) { setIsAdmin(false); setAdminRole(null); setAdminName(""); return; }
    setShowLoginModal(true);
  };

  const handleLogin = async () => {
    if (!loginForm.username.trim() || !loginForm.password.trim()) {
      alert("اسم المستخدم وكلمة المرور مطلوبان!");
      return;
    }
    const hp = await hashPassword(loginForm.password);
    const data = await supabase("admins", "GET", null, `?username=eq.${encodeURIComponent(loginForm.username)}&password=eq.${encodeURIComponent(hp)}`);
    if (data && data.length > 0) { 
      setIsAdmin(true); 
      setAdminRole(data[0].role); 
      setAdminName(data[0].username);
      setShowLoginModal(false);
      setLoginForm({ username: "", password: "" });
    }
    else alert("اسم المستخدم أو كلمة المرور خاطئة!");
  };

  const pageTitle = {
    home: "دليل بنش", contacts: "جهات الاتصال", news: "الأخبار",
    obituary: "الوفيات", lost: "المفقودات والموجودات", ads: "الإعلانات",
    links: "روابط مهمة", transport: "التوصيل والمواصلات",
    mosques: "المساجد", cityservices: "خدمات المدينة", settings: "الإعدادات", 
    currency: "💱 حاسبة العملات",
  };

  const canElec = canDo("electricity", isAdmin, adminRole, editorPerms);

  return (
  <div
style={{ width: "100%", maxWidth: "100%", margin: "0 auto", minHeight: "100vh", background: darkMode ? "#1a1a2e" : "#f5f6fa", direction: "rtl", fontFamily: "'Cairo', sans-serif", overflowX: "hidden" }}  onTouchStart={e => {
    if (window.scrollY === 0) setPullStartY(e.touches[0].clientY);
  }}
  onTouchMove={e => {
    if (pullStartY === null) return;
    const dist = e.touches[0].clientY - pullStartY;
    if (dist > 0 && dist < 120) setPullDistance(dist);
  }}
  onTouchEnd={() => {
    if (pullDistance > 70) handleRefresh();
    else setPullDistance(0);
    setPullStartY(null);
  }}
>
      <ExtractedGlobalStyles />
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap');
        * { box-sizing: border-box; } body { margin: 0; }
        @keyframes fadeInUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } } 
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes flipToAd {
  0%   { transform: rotateY(0deg); }
  100% { transform: rotateY(180deg); }
}
@keyframes flipToElec {
  0%   { transform: rotateY(180deg); }
  100% { transform: rotateY(0deg); }
}
.flip-card {
  perspective: 1000px;
  height: auto;
  min-height: 88px;
}
.flip-card {
  perspective: 1000px;
}
.flip-card {
  perspective: 1000px;
  margin: 12px 16px;
}
.flip-card-inner {
  position: relative;
  width: 100%;
  height: 88px;
  transform-style: preserve-3d;
  transition: transform 0.7s cubic-bezier(.4,0,.2,1);
}
.flip-card-inner.flipped {
  transform: rotateY(180deg);
}
.flip-card-front,
.flip-card-back {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  backface-visibility: hidden;
  border-radius: 14px;
  overflow: hidden;
}
.flip-card-back {
  transform: rotateY(180deg);
}
      `}</style>

      {/* Error Alert */}
      <ErrorAlert message={errorMessage} onClose={() => setErrorMessage("")} />

      {/* مؤشر السحب للتحديث */}
{(pullDistance > 0 || refreshing) && (
  <div style={{
    position: "fixed", top: 0, left: "50%", transform: "translateX(-50%)",
    zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center",
    width: "100%", maxWidth: "430px",
    height: `${refreshing ? 60 : Math.min(pullDistance, 60)}px`,
    transition: refreshing ? "none" : "height 0.1s",
    background: darkMode ? "#1a1a2e" : "#f5f6fa",
    overflow: "hidden",
  }}>
    <div style={{
      display: "flex", flexDirection: "column", alignItems: "center", gap: "4px",
      opacity: refreshing ? 1 : pullDistance / 70,
      transition: "opacity 0.2s",
    }}>
      <div style={{
        width: "24px", height: "24px", border: "3px solid #2980b9",
        borderTopColor: "transparent", borderRadius: "50%",
        animation: refreshing ? "spin 0.8s linear infinite" : "none",
        transform: refreshing ? "none" : `rotate(${pullDistance * 3}deg)`,
      }} />
      <span style={{
        fontSize: "11px", color: "#2980b9",
        fontFamily: "'Cairo', sans-serif", fontWeight: "700",
      }}>
        {refreshing ? "جاري التحديث..." : pullDistance > 70 ? "اترك للتحديث" : "اسحب للتحديث"}
      </span>
    </div>
  </div>
)}

{/* ── Header ── */}



      <AppHeader
        currentPage={currentPage}
        pageTitle={pageTitle}
        onOpenDrawer={() => setDrawerOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onGoHome={() => setCurrentPage("home")}
        isAdmin={isAdmin}
        onNavigate={setCurrentPage}
        Icon={Icon}
        BanshLogo={BanshLogo}
        NotifBell={props => <LayoutNotifBell {...props} supabase={supabase} relativeTime={relativeTime} Icon={Icon} />}
      />

      
      <AlertBanner
        value={alertBanner}
        isAdmin={isAdmin}
        onEdit={() => { setTempBanner(""); setEditingBanner(true); }}
        onClear={() => saveBanner("")}
      />

      {/* ── Ticker ── */}
      <LayoutNewsTicker
        text={tickerText}
        isAdmin={isAdmin && adminRole === "super"}
        onEdit={() => { setTempTicker(tickerText); setEditingTicker(true); }}
        Icon={Icon}
      />

      {/* ── Pages ── */}
      <div style={{ paddingBottom: "20px" }}>
        {currentPage === "home" && (
          <>
            {showElectricityPage ? (
              <ElectricityAnalyticsPage
                elecStatus={elecStatus}
                elecTimer={elecTimer}
                elecReason={elecReason}
                isAdmin={canElec}
                onToggle={toggleElectricity}
                onBack={() => setShowElectricityPage(false)}
              />
            ) : (
              <>
                <ElectricityAdCard
                  elecStatus={elecStatus}
                  elecTimer={elecTimer}
                  elecReason={elecReason}
                  isAdmin={canElec}
                  onToggle={toggleElectricity}
                  onOpenAnalytics={() => setShowElectricityPage(true)}
                  adData={adBannerData}
                />
                <HomeGrid onNavigate={setCurrentPage} />
              </>
            )}
          </>
        )}
        {currentPage === "contacts"    && <ContactsPage    isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} />}
        {currentPage === "news"        && <NewsPage         isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} />}
        {currentPage === "obituary"    && <ObituaryPage     isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} />}
        {currentPage === "ads"         && <AdsPage          isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} />}
        {currentPage === "lost"        && <LostFoundPage    isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} />}
        {currentPage === "links"       && <LinksPage        isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} />}
        {currentPage === "transport"   && <TransportPage    isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} />}
        {currentPage === "mosques"     && <MosquesPage      isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} />}
        {currentPage === "cityservices"&& <CityServicesPage isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} />} 
        {currentPage === "currency" && <CurrencyCalculator onBack={() => setCurrentPage("home")} isAdmin={isAdmin} adminRole={adminRole} />}
          {currentPage === "realestate" && <RealEstatePage isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} />}
        {currentPage === "admin_dashboard" && <AdminDashboard onBack={() => setCurrentPage("settings")} isAdmin={isAdmin} adminRole={adminRole} supabase={supabase} />}
        {currentPage === "settings"    && <SettingsPage     isAdmin={isAdmin} adminRole={adminRole} darkMode={darkMode} setDarkMode={setDarkMode} editorPerms={editorPerms} setEditorPerms={setEditorPerms} onNavigate={setCurrentPage} />}
      </div>

      {/* ── Drawer ── */}
      <LayoutDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} currentPage={currentPage} onNavigate={setCurrentPage}
        isAdmin={isAdmin} adminRole={adminRole} adminName={adminName} onAdminToggle={handleAdminToggle} darkMode={darkMode}
        Icon={Icon} BanshLogo={BanshLogo} AdminUsersManager={AdminUsersManager} />

      {/* ── Global Search Overlay ── */}
      {searchOpen && <GlobalSearch onClose={() => setSearchOpen(false)} onNavigate={page => { setCurrentPage(page); setSearchOpen(false); }} supabase={supabase} Icon={Icon} />}

      {/* ── Edit Ticker Modal ── */}
      {editingTicker && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", width: "100%" }}>
            <div style={{ fontWeight: "800", marginBottom: "12px", fontSize: "15px" }}>تعديل الشريط الإخباري</div>
            <textarea value={tempTicker} onChange={e => setTempTicker(e.target.value)} rows={4}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1.5px solid #ddd", fontFamily: "'Cairo', sans-serif", fontSize: "13px", resize: "none", boxSizing: "border-box" }} />
            <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
              <button onClick={async () => { await saveTicker(tempTicker); setEditingTicker(false); }}
                style={{ flex: 1, padding: "12px", background: "#2980b9", color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>حفظ</button>
              <button onClick={() => setEditingTicker(false)}
                style={{ flex: 1, padding: "12px", background: "#f0f0f0", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Edit Banner Modal ── */}
      {editingBanner && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", width: "100%" }}>
            <div style={{ fontWeight: "800", marginBottom: "12px", fontSize: "15px" }}>✏️ إشعار خاص</div>
            <textarea value={tempBanner} onChange={e => setTempBanner(e.target.value)}
              placeholder="مثال: حان وقت صلاة الخسوف — اتجهوا للمساجد" rows={3}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1.5px solid #ddd", fontFamily: "'Cairo', sans-serif", fontSize: "13px", resize: "none", boxSizing: "border-box" }} />
            <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
              <button onClick={async () => { await saveBanner(tempBanner); setEditingBanner(false); }}
                style={{ flex: 1, padding: "12px", background: "#1a8a4a", color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>حفظ</button>
              <button onClick={() => setEditingBanner(false)}    

              
              
              
                style={{ flex: 1, padding: "12px", background: "#f0f0f0", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
            </div>
          </div>
        </div>
      )}
      {/* ── Electricity Reason Modal ── */}
      {showReasonModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", width: "100%" }}>
            <div style={{ fontWeight: "800", marginBottom: "6px", fontSize: "16px", color: "#e74c3c" }}>⚡ سبب قطع الكهرباء</div>
            <div style={{ fontSize: "12px", color: "#888", marginBottom: "14px", fontFamily: "'Cairo', sans-serif" }}>اكتب سبب الانقطاع (اختياري)</div>
            <textarea value={tempReason} onChange={e => setTempReason(e.target.value)}
              placeholder="مثال: صيانة في الشبكة • أعمال حفر • عطل مفاجئ..." rows={3}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1.5px solid #f0b27a", fontFamily: "'Cairo', sans-serif", fontSize: "13px", resize: "none", boxSizing: "border-box", marginBottom: "12px" }} />
            <div style={{ display: "flex", gap: "8px" }}>
              <button onClick={async () => { setShowReasonModal(false); await applyElecChange("off", tempReason); }}
                style={{ flex: 1, padding: "12px", background: "#e74c3c", color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>
                تأكيد القطع ⚡
              </button>
              <button onClick={() => setShowReasonModal(false)}
                style={{ flex: 1, padding: "12px", background: "#f0f0f0", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>إلغاء</button>
            </div>
          </div>
        </div>
      )}
<SOSButton isAdmin={isAdmin} adminRole={adminRole} />

      {/* ── Exit Confirmation Dialog ── */}
      {showExitDialog && (
        <div style={{
          position: "fixed", inset: 0,
          background: "rgba(0,0,0,0.6)",
          zIndex: 9999,
          display: "flex", alignItems: "center", justifyContent: "center",
          padding: "24px",
          animation: "fadeInUp 0.2s ease",
        }}>
          <div style={{
            background: "#fff",
            borderRadius: "20px",
            padding: "28px 24px",
            width: "100%",
            maxWidth: "320px",
            textAlign: "center",
            boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
          }}>
            <div style={{ fontSize: "48px", marginBottom: "12px" }}>👋</div>
            <div style={{
              fontFamily: "'Cairo', sans-serif",
              fontWeight: "800",
              fontSize: "18px",
              color: "#2c3e50",
              marginBottom: "8px",
            }}>
            إضغط مرة أخرى للخروج 
            </div>
            <div style={{
              fontFamily: "'Cairo', sans-serif",
              fontSize: "13px",
              color: "#888",
              marginBottom: "24px",
              lineHeight: "1.7",
            }}>
              سيتم إغلاق تطبيق دليل بنش
            </div>
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={() => {
                  setShowExitDialog(false);
                  if (window.navigator.standalone || window.matchMedia("(display-mode: standalone)").matches) {
                    window.close();
                  }
                }}
                style={{
                  flex: 1, padding: "13px",
                  background: "linear-gradient(135deg,#e74c3c,#c0392b)",
                  color: "#fff", border: "none",
                  borderRadius: "12px",
                  fontFamily: "'Cairo', sans-serif",
                  fontWeight: "800", fontSize: "14px",
                  cursor: "pointer",
                  boxShadow: "0 4px 12px rgba(231,76,60,0.4)",
                }}>
                خروج 🚪
              </button>
              <button
                onClick={() => setShowExitDialog(false)}
                style={{
                  flex: 1, padding: "13px",
                  background: "#f0f0f0",
                  color: "#2c3e50", border: "none",
                  borderRadius: "12px",
                  fontFamily: "'Cairo', sans-serif",
                  fontWeight: "700", fontSize: "14px",
                  cursor: "pointer",
                }}>
                تراجع
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Login Modal ── */}
      {showLoginModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", width: "100%" }}>
            <div style={{ textAlign: "center", marginBottom: "20px" }}>
              <div style={{ fontSize: "48px", marginBottom: "8px" }}>🔐</div>
              <div style={{ fontWeight: "800", fontSize: "18px", color: "#8e44ad", fontFamily: "'Cairo', sans-serif" }}>دخول الإدارة</div>
            </div>
            <input 
              type="text" 
              value={loginForm.username} 
              onChange={e => setLoginForm({ ...loginForm, username: e.target.value })}
              placeholder="اسم المستخدم"
              style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1.5px solid #ddd", fontFamily: "'Cairo', sans-serif", fontSize: "13px", marginBottom: "10px", boxSizing: "border-box" }} 
            />
            <input 
              type="password" 
              value={loginForm.password} 
              onChange={e => setLoginForm({ ...loginForm, password: e.target.value })}
              placeholder="كلمة المرور"
              style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1.5px solid #ddd", fontFamily: "'Cairo', sans-serif", fontSize: "13px", marginBottom: "16px", boxSizing: "border-box" }} 
            />
            <div style={{ display: "flex", gap: "8px" }}>
              <button onClick={handleLogin}
                style={{ flex: 1, padding: "12px", background: "#8e44ad", color: "#fff", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", fontWeight: "700", cursor: "pointer" }}>
                دخول
              </button>
              <button onClick={() => { setShowLoginModal(false); setLoginForm({ username: "", password: "" }); }}
                style={{ flex: 1, padding: "12px", background: "#f0f0f0", border: "none", borderRadius: "10px", fontFamily: "'Cairo', sans-serif", cursor: "pointer" }}>
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

{installPrompt && (
  <button onClick={handleInstall} style={{
    position: "fixed", bottom: "100px", right: "20px",
    background: "#667eea", color: "#fff",
    padding: "12px 20px", borderRadius: "12px",
    border: "none", fontFamily: "'Cairo', sans-serif",
    fontWeight: "700", fontSize: "14px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.3)",
    zIndex: 999, cursor: "pointer"
  }}>
    📲 تثبيت التطبيق
  </button>
)}


    </div>
  );
}

// ==================== EXPORT WITH ERROR BOUNDARY ====================
export default function AppWrapper() {
  return (
    <CommonErrorBoundary>
      <ExtractedGlobalStyles />
      <App />
    </CommonErrorBoundary>
  );
}