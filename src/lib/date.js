export function relativeTime(dateStr) {
  try {
    if (!dateStr) return "تاريخ غير صحيح";

    const date = new Date(dateStr);
    if (isNaN(date.getTime())) {
      throw new Error("صيغة التاريخ غير صحيحة");
    }

    const diff = Date.now() - date.getTime();
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (mins < 1) return "الآن";
    if (mins < 60) return `منذ ${mins} دقيقة`;
    if (hours < 24) return `منذ ${hours} ساعة`;
    if (days < 30) return `منذ ${days} يوم`;
    return date.toLocaleDateString("ar-SY");
  } catch (e) {
    console.error("relativeTime error:", e);
    return "تاريخ غير صحيح";
  }
}
