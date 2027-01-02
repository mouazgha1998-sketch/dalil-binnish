// ==================== IMPORTS ====================
import React, { useState, useEffect, useRef } from "react";
import AdminDashboard from "./AdminDashboard";
import { SITE_URL, MOCK_CATEGORIES, MOCK_CONTACTS, MOCK_TICKER, DEFAULT_PERMS } from "@/config/constants";
import { SECTION_COLORS } from "@/config/sectionColors";
import { invokeEdgeFunction, supabase } from "@/lib/supabase";
import { getCache, setCache, clearCache } from "@/lib/cache";
import { ErrorLogger, getErrorMessage } from "@/lib/errors";
import { canDo } from "@/lib/auth";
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
import PrayerTimesPage from "@/pages/cityservices/PrayerTimesPage";
import DuasPage from "@/pages/cityservices/DuasPage";
import WaterSchedulePage from "@/pages/cityservices/WaterSchedulePage";
import PollPage from "@/pages/cityservices/PollPage";
import EventsPage from "@/pages/cityservices/EventsPage";
import WeatherPage from "@/pages/cityservices/WeatherPage";
import CityServicesPage from "@/pages/cityservices/CityServicesPage";
import GalleryPage from "@/pages/cityservices/GalleryPage";
import PharmacyDutyPage from "@/pages/cityservices/PharmacyDutyPage";
import VisitorStats from "@/components/admin/VisitorStats";
import AdminUsersManager from "@/components/admin/AdminUsersManager";
import EditorPermissionsManager from "@/components/admin/EditorPermissionsManager";
import AdBannerManager from "@/components/admin/AdBannerManager";
import EditTickerModal from "@/components/modals/EditTickerModal";
import EditBannerModal from "@/components/modals/EditBannerModal";
import ElectricityReasonModal from "@/components/modals/ElectricityReasonModal";
import ExitDialog from "@/components/modals/ExitDialog";
import LoginModal from "@/components/modals/LoginModal";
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
function ElectricityAdCard({ elecStatus, elecTimer, elecReason, isAdmin, onToggle, adData }) {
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
    <div className="flip-card" style={{ pointerEvents: "auto" }}>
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
  { id: "contacts", label: "دليل الهاتف", icon: "contacts" },
  { id: "pharmacy", label: "الصيدليات", icon: "pharmacy" },
  { id: "news", label: "الأخبار", icon: "news" },
  { id: "transport", label: "التوصيل", icon: "transport" },
  { id: "cityservices", label: "خدمات المدينة", icon: "city" },
  { id: "mosques", label: "المساجد", icon: "mosque" },
  { id: "currency", label: "حاسبة العملات", icon: "currencyExchange" },
  { id: "ads", label: "الإعلانات", icon: "ads" },
  { id: "realestate", label: "العقارات", icon: "home" },
  { id: "lost", label: "المفقودات", icon: "lost" },
  { id: "links", label: "روابط مهمة", icon: "links" },
];

function HomeGrid({ onNavigate }) {
  const [ripple, setRipple] = useState(null);

  const showRipple = (event, sectionId) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const size = Math.max(bounds.width, bounds.height) * 2;
    setRipple({
      sectionId,
      size,
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
      key: Date.now(),
    });
  };

  return (
    <>
    <style>{`
      @media (max-width: 599px) {
        .home-grid-button {
          height: 102px !important;
          min-height: 102px !important;
          padding: 8px !important;
          gap: 10px !important;
          box-sizing: border-box !important;
        }
        .home-grid-icon {
          width: 48px !important;
          height: 48px !important;
          flex: 0 0 48px !important;
        }
        .home-grid-icon svg {
          width: 24px;
          height: 24px;
        }
        .home-grid-label {
          font-size: 14px !important;
        }
        .home-grid-button.home-grid-wide {
          height: 74px !important;
          min-height: 74px !important;
          grid-column: 1 / -1 !important;
          flex-direction: row !important;
          justify-content: center !important;
        }
        .home-grid {
          gap: 10px !important;
          padding-bottom: 120px !important;
        }
      }
    `}</style>
    <div className="home-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "16px", padding: "20px", background: "linear-gradient(180deg, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0.5) 100%)" }}>
      {SECTIONS.map((s, i) => (
        <button key={s.id} className={`home-grid-button${s.id === "contacts" || s.id === "links" ? " home-grid-wide" : ""}`} onClick={e => {
          if (e.detail === 0) showRipple(e, s.id);
          setTimeout(() => onNavigate(s.id), 200);
        }} onPointerDown={e => showRipple(e, s.id)} style={{ 
          background: SECTION_COLORS[s.id].gradient,
          border: "none", 
          borderRadius: "18px", 
          position: "relative",
          overflow: "hidden",
          gridColumn: s.id === "contacts" ? "1 / -1" : undefined,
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
          <div className="home-grid-icon" style={{ width: "52px", height: "52px", borderRadius: "16px", background: "rgba(255,255,255,0.3)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.5)", backdropFilter: "blur(10px)", position: "relative", zIndex: 1 }}>
            <Icon name={s.icon} size={28} color="#fff" />
          </div>
          <span className="home-grid-label" style={{ fontFamily: "'Cairo', sans-serif", fontSize: "13px", fontWeight: "800", color: "#fff", textAlign: "center", lineHeight: "1.3", textShadow: "0 2px 4px rgba(0,0,0,0.2)", letterSpacing: "0.3px", position: "relative", zIndex: 1 }}>{s.label}</span>
          {ripple?.sectionId === s.id && (
            <span
              key={ripple.key}
              className="home-card-ripple"
              onAnimationEnd={() => setRipple(current => current?.key === ripple.key ? null : current)}
              style={{ width: ripple.size, height: ripple.size, left: ripple.x, top: ripple.y }}
            />
          )}
        </button>
      ))}
    </div>
    </>
  );
}

// ==================== TRANSPORT PAGE ====================// ==================== TRANSPORT PAGE ====================
// ==================== SOS BUTTON ====================// ==================== SOS BUTTON ====================
function SOSButton({ isAdmin, adminRole }) {
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState({ label: "", number: "", color: "#e74c3c", bg: "#fdedec" });
  const [buttonOpacity, setButtonOpacity] = useState(1);
  const initialFadeTimer = useRef(null);
  const hoverTimer = useRef(null);

  const showButtonForSeconds = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    setButtonOpacity(1);
    hoverTimer.current = setTimeout(() => setButtonOpacity(0.2), 3000);
  };

  useEffect(() => {
    initialFadeTimer.current = setTimeout(() => setButtonOpacity(0.2), 3000);
    return () => {
      if (initialFadeTimer.current) clearTimeout(initialFadeTimer.current);
      if (hoverTimer.current) clearTimeout(hoverTimer.current);
    };
  }, []);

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
        onMouseEnter={() => showButtonForSeconds()}
        onMouseLeave={() => showButtonForSeconds()}
        style={{
          position: "fixed",
          bottom: "28px",
          left: "24px",
          width: "74px",
          height: "74px",
          borderRadius: "50%",
          background: "linear-gradient(135deg, rgba(255, 91, 94, 0.96) 0%, rgba(210, 28, 41, 0.9) 100%)",
          border: "3px solid rgba(255,255,255,0.9)",
          boxShadow: "0 18px 38px rgba(220, 38, 38, 0.42), 0 0 0 10px rgba(255, 91, 94, 0.12)",
          color: "#fff",
          fontWeight: "900",
          fontSize: "26px",
          fontFamily: "'Cairo', sans-serif",
          cursor: "pointer",
          zIndex: 500,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          letterSpacing: "1.5px",
          transition: "all 0.8s ease, opacity 0.5s ease",
          opacity: buttonOpacity,
          transform: buttonOpacity < 1 ? "scale(0.96)" : "scale(1)",
          backdropFilter: "blur(4px)",
          WebkitTapHighlightColor: "transparent"
        }}
        onMouseEnterCapture={e => {
          e.currentTarget.style.transform = "scale(1.08)";
          e.currentTarget.style.boxShadow = "0 20px 46px rgba(220, 38, 38, 0.52), 0 0 0 12px rgba(255, 91, 94, 0.14)";
        }}
        onMouseLeaveCapture={e => {
          e.currentTarget.style.transform = buttonOpacity < 1 ? "scale(0.96)" : "scale(1)";
          e.currentTarget.style.boxShadow = "0 18px 38px rgba(220, 38, 38, 0.42), 0 0 0 10px rgba(255, 91, 94, 0.12)";
        }}
      >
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
  const [cityServicePage, setCityServicePage] = useState("cityservices");
  const [installPrompt, setInstallPrompt] = useState(null);

useEffect(() => {
  if (currentPage !== "cityservices") setCityServicePage("cityservices");
}, [currentPage]);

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
  const [darkMode, setDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem("dark_mode");
      return saved === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("dark_mode", String(darkMode));
    } catch (error) {
      console.warn("Could not persist dark mode:", error);
    }
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
  }, [darkMode]);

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

  useEffect(() => {
    let active = true;
    invokeEdgeFunction("admin-session", null, "GET")
      .then((data) => {
        if (!active || !data?.session) return;
        setIsAdmin(true);
        setAdminRole(data.session.role || null);
        setAdminName(data.session.username || "");
      })
      .catch(() => {
        if (!active) return;
        setIsAdmin(false);
        setAdminRole(null);
        setAdminName("");
      });
    return () => { active = false; };
  }, []);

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
    if (isAdmin) {
      try { await invokeEdgeFunction("admin-logout"); } catch (error) { console.warn("Logout failed:", error); }
      setIsAdmin(false); setAdminRole(null); setAdminName(""); return;
    }
    setShowLoginModal(true);
  };

  const handleLogin = async () => {
    if (!loginForm.username.trim() || !loginForm.password.trim()) {
      alert("اسم المستخدم وكلمة المرور مطلوبان!");
      return;
    }
    try {
      const data = await invokeEdgeFunction("admin-login", {
        username: loginForm.username,
        password: loginForm.password,
      });
      if (data?.user) {
        const sessionData = await invokeEdgeFunction("admin-session", null, "GET");
        const session = sessionData?.session;
        if (!session) throw new Error("Session was not created");
        setIsAdmin(true);
        setAdminRole(session.role || null);
        setAdminName(session.username || "");
        setShowLoginModal(false);
        setLoginForm({ username: "", password: "" });
        return;
      }
    } catch (error) {
      console.warn("Login failed:", error);
      if (error?.status === 401 || error?.code === "UNAUTHORIZED") {
        alert("اسم المستخدم أو كلمة المرور خاطئة!");
      } else {
        alert("تعذر إكمال تسجيل الدخول بسبب مشكلة في الاتصال أو الخادم. حاول مجدداً.");
      }
      return;
    }
    alert("اسم المستخدم أو كلمة المرور خاطئة!");
  };

  const pageTitle = {
    home: "دليل بنش", contacts: "دليل الهاتف", news: "الأخبار",
    obituary: "الوفيات", lost: "المفقودات والموجودات", ads: "الإعلانات",
    links: "روابط مهمة", transport: "التوصيل والمواصلات",
    mosques: "المساجد", cityservices: "خدمات المدينة", pharmacy: "مناوبة الصيدليات", settings: "الإعدادات",
    currency: "💱 حاسبة العملات",
    prayer: "أوقات الصلاة", water: "جدول المياه", poll: "استطلاع رأي",
    events: "الفعاليات", weather: "الطقس", gallery: "معرض الصور",
  };

  const canElec = canDo("electricity", isAdmin, adminRole, editorPerms);
  const headerSection = currentPage === "cityservices" ? cityServicePage : currentPage;

  return (
  <div
data-theme={darkMode ? "dark" : "light"}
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
        sectionId={headerSection}
        titleOverride={pageTitle[headerSection]}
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
            <ElectricityAdCard
              elecStatus={elecStatus}
              elecTimer={elecTimer}
              elecReason={elecReason}
              isAdmin={canElec}
              onToggle={toggleElectricity}
              adData={adBannerData}
            />
            <HomeGrid onNavigate={setCurrentPage} />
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
        {currentPage === "cityservices"&& <CityServicesPage isAdmin={isAdmin} adminRole={adminRole} editorPerms={editorPerms} darkMode={darkMode} onSectionChange={setCityServicePage} />}
        {currentPage === "pharmacy" && <PharmacyDutyPage onBack={() => setCurrentPage("home")} isAdmin={isAdmin} adminRole={adminRole} />}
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

      <EditTickerModal
        visible={editingTicker}
        value={tempTicker}
        onChange={setTempTicker}
        onSave={async () => { await saveTicker(tempTicker); setEditingTicker(false); }}
        onClose={() => setEditingTicker(false)}
      />

      <EditBannerModal
        visible={editingBanner}
        value={tempBanner}
        onChange={setTempBanner}
        onSave={async () => { await saveBanner(tempBanner); setEditingBanner(false); }}
        onClose={() => setEditingBanner(false)}
      />

      <ElectricityReasonModal
        visible={showReasonModal}
        value={tempReason}
        onChange={setTempReason}
        onConfirm={async () => { setShowReasonModal(false); await applyElecChange("off", tempReason); }}
        onClose={() => setShowReasonModal(false)}
      />

      <SOSButton isAdmin={isAdmin} adminRole={adminRole} />

      <ExitDialog
        visible={showExitDialog}
        onConfirm={() => {
          setShowExitDialog(false);
          if (window.navigator.standalone || window.matchMedia("(display-mode: standalone)").matches) {
            window.close();
          }
        }}
        onClose={() => setShowExitDialog(false)}
      />

      <LoginModal
        visible={showLoginModal}
        form={loginForm}
        onChange={setLoginForm}
        onSubmit={handleLogin}
        onClose={() => { setShowLoginModal(false); setLoginForm({ username: "", password: "" }); }}
      />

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