import { useEffect, useMemo, useState } from "react";
import { SITE_URL } from "@/config/constants";
import { invokeEdgeFunction, supabase } from "@/lib/supabase";
import { SECTION_COLORS } from "@/config/sectionColors";

const EMPTY_PHARMACY = {
  name: "",
  phone: "",
  whatsapp: "",
  address: "",
  neighborhood: "",
  map_url: "",
  working_hours: "",
  notes: "",
};

const PHARMACY_FIELDS = [
  ["name", "اسم الصيدلية", true],
  ["phone", "رقم الهاتف"],
  ["whatsapp", "رقم واتساب"],
  ["address", "العنوان"],
  ["neighborhood", "الحي"],
  ["map_url", "رابط الموقع على الخريطة"],
  ["working_hours", "ساعات الدوام"],
  ["notes", "ملاحظات"],
];

const DUTY_SCHEDULE = {
  summer: {
    startDate: "04-01",
    endDate: "09-30",
    startHour: 21,
    endHour: 1,
    otherPharmacyCloseHour: 21,
  },
  winter: {
    startHour: 20,
    endHour: 24,
    otherPharmacyCloseHour: 20,
  },
};

function damascusDate(offset = 0, referenceDate = new Date()) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Damascus",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(referenceDate);
  const dateParts = Object.fromEntries(parts.map(part => [part.type, part.value]));
  const date = new Date(Date.UTC(
    Number(dateParts.year),
    Number(dateParts.month) - 1,
    Number(dateParts.day) + offset,
  ));
  return date.toISOString().slice(0, 10);
}

function damascusClock(referenceDate = new Date()) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Damascus",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(referenceDate);
  const timeParts = Object.fromEntries(parts.map(part => [part.type, part.value]));
  const hour = Number(timeParts.hour);
  return { hour: hour === 24 ? 0 : hour, minute: Number(timeParts.minute) };
}

function dutyScheduleForDate(date) {
  const monthDay = date.slice(5);
  return monthDay >= DUTY_SCHEDULE.summer.startDate && monthDay <= DUTY_SCHEDULE.summer.endDate
    ? DUTY_SCHEDULE.summer
    : DUTY_SCHEDULE.winter;
}

function formatDutyHour(hour) {
  if (hour === 0 || hour === 24) return "12 ليلاً";
  if (hour === 1) return "1 بعد منتصف الليل";
  if (hour === 12) return "12 ظهراً";
  return hour > 12 ? `${hour - 12} مساءً` : `${hour} صباحاً`;
}

function dateRange(start, length) {
  if (!start) return [];
  const [year, month, day] = start.split("-").map(Number);
  if (!year || !month || !day) return [];
  return Array.from({ length }, (_, index) =>
    new Date(Date.UTC(year, month - 1, day + index)).toISOString().slice(0, 10)
  );
}

function formatDutyDate(date) {
  return new Intl.DateTimeFormat("ar-SY", {
    timeZone: "Asia/Damascus",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${date}T12:00:00Z`));
}

function phoneLink(phone) {
  return String(phone || "").replace(/[^\d+]/g, "");
}

async function fetchPharmacyPageData(dutyDates) {
  const dutyFilter = `?select=id,duty_date,pharmacy_id&duty_date=in.(${dutyDates.join(",")})&order=duty_date.asc`;
  const [pharmacyData, dutyData] = await Promise.all([
    supabase("pharmacy_directory", "GET", null, "?order=name.asc"),
    supabase("pharmacy_duty_assignments", "GET", null, dutyFilter),
  ]);
  return { pharmacyData, dutyData };
}

function mapLink(pharmacy) {
  return pharmacy.map_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    [pharmacy.name, pharmacy.address, pharmacy.neighborhood].filter(Boolean).join(" "),
  )}`;
}

function PharmacyActions({ pharmacy }) {
  const phone = phoneLink(pharmacy.phone);
  const whatsapp = phoneLink(pharmacy.whatsapp || pharmacy.phone).replace(/\D/g, "");
  const message = [
    `💊 ${pharmacy.name}`,
    pharmacy.phone && `📞 ${pharmacy.phone}`,
    pharmacy.address && `📍 ${pharmacy.address}`,
    pharmacy.neighborhood && `الحي: ${pharmacy.neighborhood}`,
    `🗺️ ${mapLink(pharmacy)}`,
    "",
    `للمزيد من خدمات وأخبار بنش، تفضل بزيارة دليل بنش: ${SITE_URL}`,
  ].filter(Boolean).join("\n");
  const buttonStyle = {
    display: "inline-flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "8px 10px",
    borderRadius: "8px",
    color: "#fff",
    fontSize: "12px",
    fontWeight: 700,
    textDecoration: "none",
    whiteSpace: "nowrap",
  };

  return (
    <div className="pharmacy-actions">
      {phone && <a href={`tel:${phone}`} style={{ ...buttonStyle, background: "#059669" }}>اتصال</a>}
      <a href={mapLink(pharmacy)} target="_blank" rel="noopener noreferrer" style={{ ...buttonStyle, background: "#2563eb" }}>الخريطة</a>
      <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" style={{ ...buttonStyle, background: "#128c7e" }}>واتساب</a>
    </div>
  );
}

export default function PharmacyDutyPage({ onBack, isAdmin, adminRole }) {
  const sectionColor = SECTION_COLORS.pharmacy;
  const [tab, setTab] = useState("duty");
  const [pharmacies, setPharmacies] = useState([]);
  const [duties, setDuties] = useState([]);
  const [clockNow, setClockNow] = useState(() => new Date());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showAdminTools, setShowAdminTools] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [pharmacyForm, setPharmacyForm] = useState(EMPTY_PHARMACY);
  const [savingPharmacy, setSavingPharmacy] = useState(false);
  const [scheduleStart, setScheduleStart] = useState(() => damascusDate());
  const [scheduleLength, setScheduleLength] = useState(7);
  const [scheduleDuties, setScheduleDuties] = useState([]);
  const [loadingScheduleRange, setLoadingScheduleRange] = useState(false);
  const [scheduleRangeReady, setScheduleRangeReady] = useState(false);
  const [selectedByDate, setSelectedByDate] = useState({});
  const [selectedScheduleDate, setSelectedScheduleDate] = useState(null);
  const [scheduleSearch, setScheduleSearch] = useState("");
  const [savingSchedule, setSavingSchedule] = useState(false);

  const isSuperAdmin = Boolean(isAdmin && adminRole === "super");
  const today = damascusDate(0, clockNow);
  const tomorrow = damascusDate(1, clockNow);
  const yesterday = damascusDate(-1, clockNow);
  const clock = damascusClock(clockNow);
  const previousDutySchedule = dutyScheduleForDate(yesterday);
  const showPreviousDuty = clock.hour === 0 && previousDutySchedule.endHour < previousDutySchedule.startHour;
  const dutyDates = useMemo(
    () => showPreviousDuty ? [yesterday, today, tomorrow] : [today, tomorrow],
    [showPreviousDuty, yesterday, today, tomorrow],
  );
  const scheduleDates = useMemo(
    () => dateRange(scheduleStart, Number(scheduleLength)),
    [scheduleStart, scheduleLength],
  );
  const filteredSchedulePharmacies = useMemo(() => {
    const query = scheduleSearch.trim().toLocaleLowerCase();
    if (!query) return pharmacies;
    return pharmacies.filter(pharmacy =>
      String(pharmacy.name || "").toLocaleLowerCase().includes(query)
    );
  }, [pharmacies, scheduleSearch]);
  const filteredPharmacies = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return pharmacies;
    return pharmacies.filter(pharmacy =>
      `${pharmacy.name} ${pharmacy.neighborhood || ""}`.toLocaleLowerCase().includes(query)
    );
  }, [pharmacies, search]);
  const hasDutyToShare = duties.some(duty =>
    (duty.duty_date === today || duty.duty_date === tomorrow) &&
    pharmacies.some(pharmacy => String(pharmacy.id) === String(duty.pharmacy_id))
  );
  const dutyShareText = [
    "الصيدليات المناوبة",
    ...[[today, "مناوبة اليوم"], [tomorrow, "مناوبة الغد"]].flatMap(([date, label]) => {
      const pharmacyLines = duties
        .filter(duty => duty.duty_date === date)
        .map(duty => pharmacies.find(pharmacy => pharmacy.id === duty.pharmacy_id))
        .filter(Boolean)
        .map(pharmacy => `• ${pharmacy.name}${pharmacy.neighborhood ? ` — ${pharmacy.neighborhood}` : ""}${pharmacy.phone ? ` — ${pharmacy.phone}` : ""}`);
      return [`${label} (${formatDutyDate(date)}):`, ...(pharmacyLines.length ? pharmacyLines : ["لا توجد صيدليات مسجلة"]), ""];
    }),
    "مع تمنياتنا لكم بالصحة والعافية",
    "للمزيد من المعلومات والخدمات تفضلوا بزيارة دليل بنش:",
    "https://dalil-binnish.netlify.app",
  ].join("\n");

  async function loadPageData() {
    try {
      const { pharmacyData, dutyData } = await fetchPharmacyPageData(dutyDates);
      setPharmacies(pharmacyData || []);
      setDuties(dutyData || []);
      setError("");
    } catch (loadError) {
      setError(loadError.message || "تعذر تحميل بيانات الصيدليات.");
    } finally {
      setLoading(false);
    }
  }

  async function loadScheduleRange(start = scheduleStart, length = Number(scheduleLength)) {
    const dates = dateRange(start, length);
    if (!isSuperAdmin || dates.length === 0) return;
    setLoadingScheduleRange(true);
    setScheduleRangeReady(false);
    try {
      const filter = `?select=id,duty_date,pharmacy_id&duty_date=gte.${dates[0]}&duty_date=lte.${dates[dates.length - 1]}&order=duty_date.asc`;
      const records = await supabase("pharmacy_duty_assignments", "GET", null, filter);
      setScheduleDuties(records || []);
      setScheduleRangeReady(true);
    } catch (loadError) {
      setError(loadError.message || "تعذر تحميل جدول المناوبات.");
    } finally {
      setLoadingScheduleRange(false);
    }
  }

  useEffect(() => {
    let timeoutId;
    const updateClock = () => {
      setClockNow(new Date());
      timeoutId = window.setTimeout(updateClock, 60_000 - (Date.now() % 60_000));
    };
    timeoutId = window.setTimeout(updateClock, 60_000 - (Date.now() % 60_000));
    return () => window.clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    let active = true;
    fetchPharmacyPageData(dutyDates)
      .then(({ pharmacyData, dutyData }) => {
        if (!active) return;
        setPharmacies(pharmacyData || []);
        setDuties(dutyData || []);
        setError("");
      })
      .catch(loadError => {
        if (active) setError(loadError.message || "تعذر تحميل بيانات الصيدليات.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dutyDates]);

  async function savePharmacy(event) {
    event.preventDefault();
    setSavingPharmacy(true);
    setError("");
    try {
      await invokeEdgeFunction("pharmacy-management", {
        action: editingId ? "update_pharmacy" : "create_pharmacy",
        id: editingId,
        pharmacy: pharmacyForm,
      });
      setPharmacyForm(EMPTY_PHARMACY);
      setEditingId(null);
      await loadPageData();
    } catch (saveError) {
      setError(saveError.message || "تعذر حفظ بيانات الصيدلية.");
    } finally {
      setSavingPharmacy(false);
    }
  }

  async function deletePharmacy(pharmacy) {
    if (!window.confirm(`هل تريد حذف ${pharmacy.name} وجميع مناوباتها؟`)) return;
    setError("");
    try {
      await invokeEdgeFunction("pharmacy-management", {
        action: "delete_pharmacy",
        id: pharmacy.id,
      });
      await loadPageData();
      await loadScheduleRange();
    } catch (deleteError) {
      setError(deleteError.message || "تعذر حذف الصيدلية.");
    }
  }

  async function saveSchedule() {
    if (!selectedScheduleDate) {
      setError("اختر تاريخاً لتعديل مناوباته.");
      return;
    }

    const selectedIds = new Set((selectedByDate[selectedScheduleDate] || []).map(String));
    const existingDuties = scheduleDuties.filter(duty => duty.duty_date === selectedScheduleDate);
    const existingIds = new Set(existingDuties.map(duty => String(duty.pharmacy_id)));
    const pharmacyIds = new Map(pharmacies.map(pharmacy => [String(pharmacy.id), pharmacy.id]));
    const assignments = [...selectedIds]
      .filter(id => !existingIds.has(id) && pharmacyIds.has(id))
      .map(id => ({ duty_date: selectedScheduleDate, pharmacy_id: pharmacyIds.get(id) }));
    const dutiesToDelete = existingDuties.filter(duty => !selectedIds.has(String(duty.pharmacy_id)));

    setSavingSchedule(true);
    setError("");
    try {
      if (assignments.length > 0) {
        await invokeEdgeFunction("pharmacy-management", {
          action: "add_duties",
          assignments,
        });
      }
      for (const duty of dutiesToDelete) {
        await invokeEdgeFunction("pharmacy-management", {
          action: "delete_duty",
          id: duty.id,
        });
      }
      setSelectedByDate({});
      setSelectedScheduleDate(null);
      setScheduleSearch("");
      await Promise.all([loadPageData(), loadScheduleRange()]);
    } catch (saveError) {
      await loadScheduleRange();
      setError(saveError.message || "تعذر حفظ جدول المناوبات.");
    } finally {
      setSavingSchedule(false);
    }
  }

  function togglePharmacyForDate(date, pharmacyId, checked) {
    setSelectedByDate(current => {
      const selected = new Set((current[date] || []).map(String));
      if (checked) selected.add(String(pharmacyId));
      else selected.delete(String(pharmacyId));
      return {
        ...current,
        [date]: [...selected],
      };
    });
  }

  function openScheduleDate(date) {
    if (selectedScheduleDate === date) {
      setSelectedScheduleDate(null);
      return;
    }
    setSelectedScheduleDate(date);
    setSelectedByDate(current => Object.prototype.hasOwnProperty.call(current, date)
      ? current
      : {
        ...current,
        [date]: scheduleDuties
          .filter(duty => duty.duty_date === date)
          .map(duty => String(duty.pharmacy_id)),
      });
    setScheduleSearch("");
  }

  function startEditing(pharmacy) {
    setEditingId(pharmacy.id);
    setShowAdminTools(true);
    setPharmacyForm(Object.fromEntries(
      Object.keys(EMPTY_PHARMACY).map(key => [key, pharmacy[key] || ""]),
    ));
  }

  useEffect(() => {
    if (editingId && showAdminTools) {
      document.getElementById("pharmacy-data-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [editingId, showAdminTools]);

  return (
    <div dir="rtl" style={{ padding: "16px", paddingBottom: "80px", fontFamily: "'Cairo', sans-serif", color: "#1f2937" }}>
      <style>{`
        .pharmacy-desktop-table { display: block; }
        .pharmacy-mobile-cards { display: none; }
        .pharmacy-actions { display: flex; flex-wrap: wrap; gap: 6px; }
        @media (max-width: 700px) {
          .pharmacy-desktop-table { display: none; }
          .pharmacy-mobile-cards { display: grid; gap: 10px; }
        }
      `}</style>

      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "18px" }}>
        <button onClick={onBack} aria-label="رجوع" style={{ background: "#f1f5f9", border:  0, borderRadius: "9px", padding: "8px 12px", cursor: "pointer", fontSize: "18px" }}>←</button>
        <h1 style={{ margin: 0, flex: 1, fontSize: "21px", fontWeight: 800 }}>💊 الصيدليات المناوبة</h1>
      </div>

      <div role="tablist" aria-label="أقسام الصيدليات" style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
        {[["duty", "المناوبة"], ["directory", "دليل الصيدليات"]].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => {
            setTab(id);
            if (id === "duty" && isSuperAdmin && showAdminTools) loadScheduleRange();
          }} style={{
            flex: 1,
            padding: "11px",
            border: "none",
            borderRadius: "10px",
            cursor: "pointer",
            fontFamily: "inherit",
            fontWeight: 800,
            background: tab === id ? sectionColor.strong : "#e2e8f0",
            color: tab === id ? "#fff" : "#334155",
          }}>{label}</button>
        ))}
      </div>

      {error && (
        <div role="alert" style={{ background: "#fef2f2", color: "#b91c1c", border: "1px solid #fecaca", padding: "12px", borderRadius: "10px", marginBottom: "14px" }}>
          {error}
          <button onClick={() => setError("")} aria-label="إغلاق" style={{ float: "left", border: 0, background: "transparent", color: "inherit", cursor: "pointer" }}>✕</button>
        </div>
      )}

      {isSuperAdmin && (
        <div style={{ marginBottom: "16px" }}>
          <button onClick={() => {
            setShowAdminTools(value => !value);
            if (!showAdminTools && tab === "duty") loadScheduleRange();
          }} style={{ width: "100%", padding: "11px", border: 0, borderRadius: "10px", background: sectionColor.strong, color: "#fff", fontFamily: "inherit", fontWeight: 800, cursor: "pointer" }}>
            {showAdminTools ? "إخفاء لوحة الإدارة" : tab === "directory" ? "إدارة دليل الصيدليات" : "إدارة جدول المناوبات"}
          </button>
          {showAdminTools && (
            <section style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "14px", marginTop: "10px" }}>
              {tab === "directory" && (
                <>
                  <h2 style={{ margin: "0 0 12px", fontSize: "17px" }}>{editingId ? "تعديل بيانات صيدلية" : "إضافة صيدلية"}</h2>
                  <form id="pharmacy-data-form" onSubmit={savePharmacy}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "10px" }}>
                      {PHARMACY_FIELDS.map(([key, label, required]) => (
                        <label key={key} style={{ display: "grid", gap: "5px", fontSize: "13px", fontWeight: 700 }}>
                          {label}
                          {key === "notes" ? (
                            <textarea value={pharmacyForm[key]} required={required} rows={2} onChange={event => setPharmacyForm(value => ({ ...value, [key]: event.target.value }))} style={{ width: "100%", padding: "9px", borderRadius: "8px", border: "1px solid #cbd5e1", font: "inherit" }} />
                          ) : (
                            <input value={pharmacyForm[key]} required={required} type={key === "phone" || key === "whatsapp" ? "tel" : "text"} onChange={event => setPharmacyForm(value => ({ ...value, [key]: event.target.value }))} style={{ width: "100%", padding: "9px", borderRadius: "8px", border: "1px solid #cbd5e1", font: "inherit" }} />
                          )}
                        </label>
                      ))}
                    </div>
                    <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                      <button disabled={savingPharmacy} type="submit" style={{ flex: 1, padding: "10px", border: 0, borderRadius: "8px", background: sectionColor.strong, color: "#fff", fontFamily: "inherit", fontWeight: 800, cursor: "pointer" }}>
                        {savingPharmacy ? "جارٍ الحفظ..." : editingId ? "حفظ التعديل" : "إضافة الصيدلية"}
                      </button>
                      {editingId && <button type="button" onClick={() => { setEditingId(null); setPharmacyForm(EMPTY_PHARMACY); }} style={{ padding: "10px 16px", border: 0, borderRadius: "8px", background: "#e2e8f0", fontFamily: "inherit", cursor: "pointer" }}>إلغاء</button>}
                    </div>
                  </form>
                </>
              )}

              {tab === "duty" && (
                <>
                  <hr style={{ margin: "18px 0", border: 0, borderTop: "1px solid #e2e8f0" }} />
                  <h2 style={{ margin: "0 0 10px", fontSize: "17px" }}>جدولة المناوبين مسبقاً</h2>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "end", gap: "10px", marginBottom: "12px" }}>
                <label style={{ display: "grid", gap: "5px", fontSize: "13px", fontWeight: 700 }}>
                  بداية الجدول
                  <input type="date" value={scheduleStart} onChange={event => {
                    const start = event.target.value;
                    setScheduleStart(start);
                    setSelectedByDate({});
                    setSelectedScheduleDate(null);
                    setScheduleSearch("");
                    loadScheduleRange(start);
                  }} style={{ padding: "8px", border: "1px solid #cbd5e1", borderRadius: "8px", font: "inherit" }} />
                </label>
                <label style={{ display: "grid", gap: "5px", fontSize: "13px", fontWeight: 700 }}>
                  المدة
                  <select value={scheduleLength} onChange={event => {
                    const length = Number(event.target.value);
                    setScheduleLength(length);
                    setSelectedByDate({});
                    setSelectedScheduleDate(null);
                    setScheduleSearch("");
                    loadScheduleRange(scheduleStart, length);
                  }} style={{ padding: "9px", border: "1px solid #cbd5e1", borderRadius: "8px", font: "inherit" }}>
                    <option value={7}>أسبوع (7 أيام)</option>
                    <option value={30}>شهر (30 يوماً)</option>
                  </select>
                </label>
                  </div>

                  {pharmacies.length === 0 ? (
                    <div style={{ color: "#64748b", fontSize: "13px" }}>أضف الصيدليات إلى الدليل أولاً لتتمكن من جدولتها.</div>
                  ) : (
                    <>
                      <div style={{ display: "grid", gap: "8px", maxHeight: "420px", overflowY: "auto" }}>
                    {scheduleDates.map(date => {
                      const assigned = scheduleDuties.filter(duty => duty.duty_date === date);
                      const assignedNames = assigned.map(duty =>
                        pharmacies.find(pharmacy => String(pharmacy.id) === String(duty.pharmacy_id))?.name || "صيدلية غير معروفة"
                      );
                      const isSelectedDate = selectedScheduleDate === date;
                      return (
                        <div key={date} style={{ borderRadius: "9px", background: "#f8fafc", border: "1px solid #e2e8f0", overflow: "hidden" }}>
                          <button type="button" disabled={!scheduleRangeReady || loadingScheduleRange} onClick={() => openScheduleDate(date)} style={{ width: "100%", padding: "10px", border: 0, background: isSelectedDate ? "#f1f5f9" : "transparent", textAlign: "right", fontFamily: "inherit", cursor: scheduleRangeReady && !loadingScheduleRange ? "pointer" : "wait" }}>
                            <span style={{ display: "flex", justifyContent: "space-between", gap: "8px", fontSize: "13px" }}>
                              <strong>{formatDutyDate(date)}</strong>
                              <strong>{assigned.length} مناوب</strong>
                            </span>
                            <span style={{ display: "block", marginTop: "5px", color: "#64748b", fontSize: "12px" }}>
                              {assignedNames.length ? assignedNames.join("، ") : "لا يوجد مناوبون"}
                            </span>
                          </button>
                          {isSelectedDate && (
                            <div style={{ padding: "10px", borderTop: "1px solid #e2e8f0", background: "#fff" }}>
                              <label style={{ display: "block", marginBottom: "8px", fontSize: "12px", fontWeight: 700 }}>
                                البحث باسم الصيدلية
                                <input value={scheduleSearch} onChange={event => setScheduleSearch(event.target.value)} placeholder="اكتب اسم الصيدلية" style={{ display: "block", width: "100%", marginTop: "5px", padding: "9px", border: "1px solid #cbd5e1", borderRadius: "8px", font: "inherit" }} />
                              </label>
                              <div style={{ display: "grid", gap: "6px", maxHeight: "220px", overflowY: "auto" }}>
                                {filteredSchedulePharmacies.map(pharmacy => (
                                  <label key={pharmacy.id} style={{ display: "flex", gap: "8px", alignItems: "center", padding: "7px", background: "#f8fafc", borderRadius: "7px", fontSize: "13px" }}>
                                    <input
                                      type="checkbox"
                                      checked={(selectedByDate[date] || []).some(id => String(id) === String(pharmacy.id))}
                                      onChange={event => togglePharmacyForDate(date, pharmacy.id, event.target.checked)}
                                    />
                                    {pharmacy.name}
                                  </label>
                                ))}
                                {filteredSchedulePharmacies.length === 0 && <span style={{ color: "#64748b", fontSize: "12px" }}>لا توجد صيدليات مطابقة.</span>}
                              </div>
                              <button type="button" onClick={saveSchedule} disabled={savingSchedule} style={{ width: "100%", marginTop: "10px", padding: "11px", border: 0, borderRadius: "8px", background: sectionColor.strong, color: "#fff", fontFamily: "inherit", fontWeight: 800, cursor: savingSchedule ? "wait" : "pointer" }}>
                                {savingSchedule ? "جارٍ الحفظ..." : "حفظ"}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                      </div>
                    </>
                  )}
                </>
              )}
            </section>
          )}
        </div>
      )}

      {loading ? (
        <div style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>جارٍ تحميل بيانات الصيدليات...</div>
      ) : tab === "duty" ? (
        <div style={{ display: "grid", gap: "18px" }}>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(dutyShareText)}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!hasDutyToShare}
            onClick={event => {
              if (!hasDutyToShare) event.preventDefault();
            }}
            style={{
              display: "block",
              padding: "11px",
              borderRadius: "9px",
              background: hasDutyToShare ? "#128c7e" : "#94a3b8",
              color: "#fff",
              textAlign: "center",
              textDecoration: "none",
              fontSize: "13px",
              fontWeight: 800,
              pointerEvents: hasDutyToShare ? "auto" : "none",
            }}
          >
            📤 مشاركة مناوبات اليوم والغد على واتساب
          </a>
          {[
            ...(showPreviousDuty ? [[yesterday, "المناوبة الحالية (مناوبة الأمس)"]] : []),
            [today, "مناوبة اليوم"],
            [tomorrow, "مناوبة الغد"],
          ].map(([date, label]) => {
            const dayDuties = duties.filter(duty => duty.duty_date === date);
            const dutySchedule = dutyScheduleForDate(date);
            const seasonLabel = dutySchedule === DUTY_SCHEDULE.summer ? "صيفاً" : "شتاءً";
            return (
              <section key={date}>
                <h2 style={{ margin: "0 0 10px", fontSize: "17px" }}>{label} <span style={{ fontSize: "12px", fontWeight: 500, color: "#64748b" }}>— {formatDutyDate(date)}</span></h2>
                <div style={{ padding: "10px", borderRadius: "9px", background: "#f8fafc", color: "#475569", fontSize: "12px", lineHeight: 1.8, marginBottom: "10px" }}>
                  <div>دوام المناوبة: من {formatDutyHour(dutySchedule.startHour)} حتى {formatDutyHour(dutySchedule.endHour)}.</div>
                  <div>ملاحظة: بقية الصيدليات تغلق الساعة {formatDutyHour(dutySchedule.otherPharmacyCloseHour)} {seasonLabel} بقرار مديرية الصحة.</div>
                </div>
                {dayDuties.length === 0 ? (
                  <div style={{ padding: "14px", borderRadius: "10px", background: "#f8fafc", color: "#64748b", fontSize: "13px" }}>لم تُسجل صيدليات مناوبة لهذا اليوم.</div>
                ) : (
                  <div style={{ display: "grid", gap: "10px" }}>
                    {dayDuties.map(duty => {
                      const pharmacy = pharmacies.find(item => String(item.id) === String(duty.pharmacy_id));
                      if (!pharmacy) return null;
                      return (
                        <article key={duty.id} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "14px", boxShadow: "0 2px 8px rgba(15,23,42,.05)" }}>
                          <h3 style={{ margin: "0 0 5px", fontSize: "16px" }}>{pharmacy.name}</h3>
                          <div style={{ color: "#475569", fontSize: "13px", lineHeight: 1.8 }}>
                            {pharmacy.neighborhood && <div>الحي: {pharmacy.neighborhood}</div>}
                            {pharmacy.address && <div>العنوان: {pharmacy.address}</div>}
                            {pharmacy.working_hours && <div>ساعات الدوام: {pharmacy.working_hours}</div>}
                            {pharmacy.notes && <div>ملاحظات: {pharmacy.notes}</div>}
                          </div>
                          <div style={{ marginTop: "10px" }}><PharmacyActions pharmacy={pharmacy} /></div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <section>
          <label style={{ display: "block", marginBottom: "10px", fontSize: "13px", fontWeight: 700 }}>
            البحث بالاسم أو الحي
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="اكتب اسم الصيدلية أو الحي" style={{ display: "block", width: "100%", marginTop: "5px", padding: "11px", border: "1px solid #cbd5e1", borderRadius: "9px", font: "inherit" }} />
          </label>
          {filteredPharmacies.length === 0 ? (
            <div style={{ padding: "28px", textAlign: "center", color: "#64748b" }}>{pharmacies.length ? "لا توجد نتائج مطابقة." : "لا توجد صيدليات في الدليل حالياً."}</div>
          ) : (
            <>
              <div className="pharmacy-desktop-table" style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: "10px", background: "#fff" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "right", fontSize: "13px" }}>
                  <thead><tr style={{ background: "#f1f5f9" }}>{["الصيدلية", "الحي والعنوان", "ساعات الدوام", "التواصل", ...(isSuperAdmin ? ["إجراء"] : [])].map(title => <th key={title} style={{ padding: "11px", borderBottom: "1px solid #e2e8f0" }}>{title}</th>)}</tr></thead>
                  <tbody>
                    {filteredPharmacies.map(pharmacy => (
                      <tr key={pharmacy.id}>
                        <td style={{ padding: "11px", borderBottom: "1px solid #f1f5f9", fontWeight: 800 }}>{pharmacy.name}</td>
                        <td style={{ padding: "11px", borderBottom: "1px solid #f1f5f9" }}>{[pharmacy.neighborhood, pharmacy.address].filter(Boolean).join("، ") || "—"}</td>
                        <td style={{ padding: "11px", borderBottom: "1px solid #f1f5f9" }}>{pharmacy.working_hours || "—"}</td>
                        <td style={{ padding: "11px", borderBottom: "1px solid #f1f5f9" }}><PharmacyActions pharmacy={pharmacy} /></td>
                        {isSuperAdmin && <td style={{ padding: "11px", borderBottom: "1px solid #f1f5f9" }}><button type="button" onClick={() => startEditing(pharmacy)} style={{ border: 0, borderRadius: "7px", padding: "7px 10px", background: "#dbeafe", color: sectionColor.strong, fontFamily: "inherit", cursor: "pointer" }}>تعديل</button></td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="pharmacy-mobile-cards">
                {filteredPharmacies.map(pharmacy => (
                  <article key={pharmacy.id} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "12px" }}>
                    <h2 style={{ margin: "0 0 5px", fontSize: "16px" }}>{pharmacy.name}</h2>
                    {pharmacy.neighborhood && <div style={{ fontSize: "13px", color: "#475569" }}>الحي: {pharmacy.neighborhood}</div>}
                    {pharmacy.address && <div style={{ fontSize: "13px", color: "#475569" }}>العنوان: {pharmacy.address}</div>}
                    {pharmacy.working_hours && <div style={{ fontSize: "13px", color: "#475569", marginBottom: "8px" }}>ساعات الدوام: {pharmacy.working_hours}</div>}
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px" }}>
                      <PharmacyActions pharmacy={pharmacy} />
                      {isSuperAdmin && <button type="button" onClick={() => startEditing(pharmacy)} style={{ border: 0, borderRadius: "7px", padding: "7px 10px", background: "#dbeafe", color: sectionColor.strong, fontFamily: "inherit", cursor: "pointer" }}>تعديل</button>}
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {isSuperAdmin && showAdminTools && (
            <div style={{ marginTop: "16px" }}>
              <h2 style={{ fontSize: "17px" }}>تعديل أو حذف الصيدليات</h2>
              {pharmacies.map(pharmacy => (
                <div key={pharmacy.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", padding: "9px", borderBottom: "1px solid #e2e8f0" }}>
                  <span style={{ fontSize: "13px", fontWeight: 700 }}>{pharmacy.name}</span>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button onClick={() => startEditing(pharmacy)} style={{ border: 0, borderRadius: "7px", padding: "7px 10px", background: "#dbeafe", color: sectionColor.strong, fontFamily: "inherit", cursor: "pointer" }}>تعديل</button>
                    <button onClick={() => deletePharmacy(pharmacy)} style={{ border: 0, borderRadius: "7px", padding: "7px 10px", background: "#fee2e2", color: "#b91c1c", fontFamily: "inherit", cursor: "pointer" }}>حذف</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
