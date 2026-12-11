"use client";

import { useState, useEffect } from "react";

export const useScrollSpy = (sectionIds: string[]): string => {
  const [activeId, setActiveId] = useState(sectionIds[0] ?? "");

  useEffect(() => {
    const visibleIds = new Set<string>();

    const updateActive = () => {
      if (visibleIds.size === 0) return;
      const atBottom =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 2;
      if (atBottom) {
        const lastVisible = [...sectionIds]
          .reverse()
          .find((id) => visibleIds.has(id));
        if (lastVisible) {
          setActiveId(lastVisible);
          return;
        }
      }
      const firstVisible = sectionIds.find((id) => visibleIds.has(id));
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

    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean) as HTMLElement[];

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [sectionIds]);

  return activeId;
};
