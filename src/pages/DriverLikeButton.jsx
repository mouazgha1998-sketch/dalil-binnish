import React, { useEffect, useRef, useState } from "react";
import { SITE_URL } from "@/config/constants";
import { supabase } from "@/lib/supabase";
import { getCache, setCache, clearCache } from "@/lib/cache";
import { getErrorMessage } from "@/lib/errors";
import { canDo } from "@/lib/auth";
import { savePendingRequest } from "@/lib/pendingRequests";
import { relativeTime } from "@/lib/date";
import Icon from "@/components/common/Icon";
import { SECTION_COLORS } from "@/config/sectionColors";

export default function DriverLikeButton({ driverId }) {
  const sectionColor = SECTION_COLORS.transport;
  const [likes, setLikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [loading, setLoading] = useState(false);

  function getUserToken() {
    let token = localStorage.getItem("user_token");
    if (!token) {
      token = Math.random().toString(36).substring(2) + Date.now().toString(36);
      localStorage.setItem("user_token", token);
    }
    return token;
  }

  useEffect(() => { loadLikes(); }, [driverId]);

  async function loadLikes() {
    const token = getUserToken();
    const data = await supabase("driver_likes", "GET", null, `?driver_id=eq.${driverId}`);
    console.log("likes data:", data);
    if (data && Array.isArray(data)) {
      setLikes(data.length);
      setLiked(data.some(like => like.user_token === token));
    }
  }

  async function toggleLike() {
    if (loading) return;
    setLoading(true);
    const token = getUserToken();
    console.log("token:", token, "driverId:", driverId, "liked:", liked);

    if (!liked) {
      const res = await supabase("driver_likes", "POST", { 
        driver_id: String(driverId), 
        user_token: token 
      });
      console.log("POST result:", res);
      setLiked(true);
      setLikes(prev => prev + 1);
    } else {
      const res = await supabase("driver_likes", "DELETE", null, 
        `?driver_id=eq.${driverId}&user_token=eq.${token}`
      );
      console.log("DELETE result:", res);
      setLiked(false);
      setLikes(prev => Math.max(0, prev - 1));
    }
    setLoading(false);
  }

  return (
    <button onClick={toggleLike} disabled={loading}
      style={{ 
        position: "absolute", top: "8px", right: "8px", 
        background: liked ? `${sectionColor.primary}20` : "#fff",
        border: liked ? `1.5px solid ${sectionColor.primary}` : "1.5px solid #ddd",
        borderRadius: "20px", padding: "6px 12px", 
        cursor: loading ? "wait" : "pointer", 
        display: "flex", alignItems: "center", gap: "5px", 
        fontSize: "13px", fontWeight: "700", 
        fontFamily: "'Cairo', sans-serif", 
        color: liked ? sectionColor.strong : "#65676b",
        boxShadow: "0 2px 8px rgba(0,0,0,.2)", 
        userSelect: "none", zIndex: 10,
        transition: "all 0.2s",
        opacity: loading ? 0.7 : 1,
      }}>
      <span style={{ 
        fontSize: "18px", 
        transform: liked ? "scale(1.2)" : "scale(1)", 
        transition: "transform .2s" 
      }}>
        {loading ? "⏳" : liked ? "👍" : "👍🏻"}
      </span>
      <span style={{ fontSize: "13px", fontWeight: "600", minWidth: "16px", textAlign: "center" }}>
        {likes}
      </span>
    </button>
  );
}

