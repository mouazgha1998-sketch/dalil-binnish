import { useEffect, useRef, useState } from "react";

export function useBackButton(currentPage, setCurrentPage) {
  const prevPageRef = useRef("home");
  const currentPageRef = useRef(currentPage);
  const [showExitDialog, setShowExitDialog] = useState(false);

  currentPageRef.current = currentPage;

  useEffect(() => {
    if (currentPage !== "home" && prevPageRef.current !== currentPage) {
      window.history.pushState({ page: currentPage }, "");
    }
    prevPageRef.current = currentPage;
  }, [currentPage]);

  useEffect(() => {
    window.history.replaceState({ page: "home" }, "");

    const handleBack = (event) => {
      const wasOnHome = currentPageRef.current === "home";
      const targetPage = event.state?.page || "home";

      if (targetPage === "home") {
        if (wasOnHome) setShowExitDialog(true);
        else {
          window.history.pushState({ page: "home" }, "");
          setCurrentPage("home");
        }
      } else {
        setCurrentPage(targetPage);
      }

    };

    window.addEventListener("popstate", handleBack);
    return () => window.removeEventListener("popstate", handleBack);
  }, [setCurrentPage]);

  return { prevPageRef, showExitDialog, setShowExitDialog };
}
