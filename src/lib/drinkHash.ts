import { drinks } from "@/data/drinks";
import type { Drink } from "@/data/types";
import { slugify } from "@/lib/utils";

export const DRINK_HASH_PREFIX = "#drink-";

export type DrinkHashMatch =
  | { status: "none" }
  | { status: "found"; drink: Drink }
  | { status: "not-found"; slug: string };

export const parseDrinkHash = (hash: string): DrinkHashMatch => {
  if (!hash.startsWith(DRINK_HASH_PREFIX)) {
    return { status: "none" };
  }

  const rawSlug = hash.slice(DRINK_HASH_PREFIX.length);
  let slug = rawSlug;
  try {
    slug = decodeURIComponent(rawSlug);
  } catch {
    // Fall back to raw slug if hash contains malformed percent-encoding.
  }

  const normalized = slug.trim();
  if (!normalized) {
    return { status: "not-found", slug: "" };
  }

  const slugified = slugify(normalized);
  const drink = drinks.find(
    (d) =>
      d.slug === normalized ||
      slugify(d.name) === normalized ||
      (slugified !== "" && (d.slug === slugified || slugify(d.name) === slugified))
  );

  if (drink) {
    return { status: "found", drink };
  }

  return { status: "not-found", slug: normalized };
};

export const clearDrinkHash = (): void => {
  if (typeof window === "undefined") return;
  if (window.location.hash.startsWith(DRINK_HASH_PREFIX)) {
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}`
    );
  }
};
