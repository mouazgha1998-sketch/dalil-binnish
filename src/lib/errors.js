export class ErrorLogger {
  static log(error, context = "") {
    const timestamp = new Date().toISOString();
    const errorInfo = {
      timestamp,
      context,
      message: error?.message || "خطأ غير معروف",
      stack: error?.stack || "",
      type: error?.name || "Error",
    };

    if (error?.name === "NetworkError" || error?.message?.includes("Supabase")) {
      try {
        const logs = JSON.parse(localStorage.getItem("error_logs") || "[]");
        logs.push(errorInfo);
        if (logs.length > 50) logs.shift();
        localStorage.setItem("error_logs", JSON.stringify(logs));
      } catch (e) {
        console.warn("خطأ في حفظ السجلات:", e);
      }
    }

    console.error(`[${context}] ${errorInfo.type}:`, error);
    return errorInfo;
  }

  static clear() {
    try {
      localStorage.removeItem("error_logs");
    } catch (e) {
      console.warn("خطأ في حذف السجلات:", e);
    }
  }
}

export function getErrorMessage(error, defaultMsg = "حدث خطأ. يرجى المحاولة لاحقاً") {
  if (!error) return defaultMsg;

  if (typeof error === "string") return error;

  if (error.message?.includes("Failed to fetch")) {
    return "خطأ في الاتصال بالشبكة. تحقق من اتصالك بالإنترنت";
  }

  if (error.message?.includes("401")) {
    return "جلسة انتهاء صلاحيتها. يرجى تسجيل الدخول مجدداً";
  }

  if (error.message?.includes("403")) {
    return "ليس لديك صلاحية للقيام بهذا الإجراء";
  }

  if (error.message?.includes("404")) {
    return "البيانات المطلوبة غير موجودة";
  }

  if (error.message?.includes("500")) {
    return "خطأ في الخادم. يرجى المحاولة لاحقاً";
  }

  return error.message || defaultMsg;
}
