"use client";

import { useState, useEffect } from "react";

export const useScrollSpy = (sectionIds: readonly string[]): string => {
  const [activeId, setActiveId] = useState(sectionIds[0] ?? "");
  const sectionIdsKey = sectionIds.join("\0");

  useEffect(() => {
    const ids = sectionIdsKey ? sectionIdsKey.split("\0") : [];
    if (ids.length === 0) return;

    const visibleIds = new Set<string>();

    const updateActive = () => {
      const atBottom =
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >=
          document.documentElement.scrollHeight - 2;
      if (atBottom && ids.length > 0) {
        setActiveId(ids[ids.length - 1]);
        return;
      }
      if (visibleIds.size === 0) return;
      const firstVisible = ids.find((id) => visibleIds.has(id));
      if (firstVisible) {
        setActiveId(firstVisible);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            visibleIds.add(entry.target.id);
          } else {
            visibleIds.delete(entry.target.id);
          }
        }
        updateActive();
      },
      { rootMargin: "-80px 0px -55% 0px" }
    );

    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    for (const el of elements) {
      observer.observe(el);
    }

    window.addEventListener("scroll", updateActive, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", updateActive);
    };
  }, [sectionIdsKey]);

  return activeId;
};
