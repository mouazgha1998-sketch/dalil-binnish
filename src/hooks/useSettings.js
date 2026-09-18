import { useEffect, useState } from "react";
import { DEFAULT_PERMS } from "../config/constants";

export function useSettings({ supabaseFn, setAdBannerData }) {
  const [tickerText, setTickerText] = useState("تأكد من إتصالك بالإنترن");
  const [alertBanner, setAlertBanner] = useState("");
  const [elecStatus, setElecStatus] = useState(() => localStorage.getItem("elec_status") || "on");
  const [elecTime, setElecTime] = useState(null);
  const [elecReason, setElecReason] = useState("");
  const [editorPerms, setEditorPerms] = useState(DEFAULT_PERMS);

  useEffect(() => {
    async function loadSettings() {
      const [ticker, elec, elecT, elecR, banner, perms] = await Promise.all([
        supabaseFn("settings", "GET", null, "?key=eq.ticker"),
        supabaseFn("settings", "GET", null, "?key=eq.electricity"),
        supabaseFn("settings", "GET", null, "?key=eq.electricity_time"),
        supabaseFn("settings", "GET", null, "?key=eq.electricity_reason"),
        supabaseFn("settings", "GET", null, "?key=eq.alert_banner"),
        supabaseFn("settings", "GET", null, "?key=eq.editor_permissions"),
      ]);

      if (ticker && ticker[0]) setTickerText(ticker[0].value);
      if (elec && elec[0]) {
        setElecStatus(elec[0].value);
        localStorage.setItem("elec_status", elec[0].value);
      }
      if (elecT && elecT[0]) setElecTime(elecT[0].value);
      if (elecR && elecR[0]) setElecReason(elecR[0].value);
      if (banner && banner[0]) setAlertBanner(banner[0].value);
      if (perms && perms[0]) {
        try { setEditorPerms({ ...DEFAULT_PERMS, ...JSON.parse(perms[0].value) }); } catch {}
      }

      const adBanner = await supabaseFn("ads_banner", "GET", null, "?limit=1");
      if (adBanner && adBanner[0]) setAdBannerData(adBanner[0]);
    }

    loadSettings();
    const interval = setInterval(async () => {
      const [elec, elecR] = await Promise.all([
        supabaseFn("settings", "GET", null, "?key=eq.electricity"),
        supabaseFn("settings", "GET", null, "?key=eq.electricity_reason"),
      ]);
      if (elec && elec[0]) {
        setElecStatus(elec[0].value);
        localStorage.setItem("elec_status", elec[0].value);
      }
      if (elecR && elecR[0]) setElecReason(elecR[0].value);
    }, 30000);

    return () => clearInterval(interval);
  }, [setAdBannerData, supabaseFn]);

  return {
    tickerText,
    setTickerText,
    alertBanner,
    setAlertBanner,
    elecStatus,
    setElecStatus,
    elecTime,
    setElecTime,
    elecReason,
    setElecReason,
    editorPerms,
    setEditorPerms,
  };
}
