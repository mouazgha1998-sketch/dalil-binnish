import { retryPendingRequests } from "./pendingRequests";

export function initApp() {
  if (typeof window === "undefined") return;

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch((err) => console.log("SW error:", err));
    });
  }

  window.addEventListener("online", () => {
    console.log("Browser is online — retrying pending requests");
    retryPendingRequests();
  });

  setTimeout(() => {
    retryPendingRequests();
  }, 3000);
}
