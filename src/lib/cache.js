import { CACHE_DURATION } from "../config/constants";

export function getCache(key) {
  try {
    const item = localStorage.getItem("cache_" + key);
    if (!item) return null;
    const { data, timestamp } = JSON.parse(item);
    if (Date.now() - timestamp > CACHE_DURATION) {
      localStorage.removeItem("cache_" + key);
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export function setCache(key, data) {
  try {
    localStorage.setItem("cache_" + key, JSON.stringify({ data, timestamp: Date.now() }));
  } catch {}
}

export function clearCache(key) {
  localStorage.removeItem("cache_" + key);
}
