"use client";

import { useState, useEffect } from "react";

export const useScrollSpy = (sectionIds: readonly string[]): string => {
  const [activeId, setActiveId] = useState(sectionIds[0] ?? "");
  const sectionIdsKey = sectionIds.join("\0");

  useEffect(() => {
    const ids = sectionIdsKey ? sectionIdsKey.split("\0") : [];
    if (ids.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: "-20% 0px -70% 0px" }
    );

    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [sectionIdsKey]);

  return activeId;
};
