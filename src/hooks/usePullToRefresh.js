import { useState } from "react";

export function usePullToRefresh({ onRefresh }) {
  const [pullStartY, setPullStartY] = useState(null);
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  async function handleRefresh() {
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
    setPullDistance(0);
  }

  return {
    pullStartY,
    setPullStartY,
    pullDistance,
    setPullDistance,
    refreshing,
    setRefreshing,
    handleRefresh,
    onTouchStart: (e) => {
      if (window.scrollY === 0) setPullStartY(e.touches[0].clientY);
    },
    onTouchMove: (e) => {
      if (pullStartY === null) return;
      const dist = e.touches[0].clientY - pullStartY;
      if (dist > 0 && dist < 120) setPullDistance(dist);
    },
    onTouchEnd: () => {
      if (pullDistance > 70) handleRefresh();
      else setPullDistance(0);
      setPullStartY(null);
    },
  };
}
