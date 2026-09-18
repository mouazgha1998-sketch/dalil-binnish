import { ErrorLogger, getErrorMessage } from "./errors";

export async function hashPassword(password) {
  try {
    if (!password || typeof password !== "string") {
      throw new Error("كلمة المرور يجب أن تكون نصاً غير فارغ");
    }

    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch (e) {
    ErrorLogger.log(e, "hashPassword");
    throw new Error(getErrorMessage(e, "خطأ في تشفير كلمة المرور"));
  }
}

export function canDo(section, isAdmin, adminRole, editorPerms) {
  if (!isAdmin) return false;
  if (adminRole === "super") return true;
  return editorPerms?.[section] !== false;
}
