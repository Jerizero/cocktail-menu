import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type SurfaceCardPadding = "none" | "compact" | "default" | "spacious";
export type SurfaceCardTone = "none" | "default" | "subtle" | "cream" | "tinted" | "forest" | "amber";
export type SurfaceCardRadius = "card" | "modal";

export interface SurfaceCardStyleOptions { padding?: SurfaceCardPadding; tone?: SurfaceCardTone; radius?: SurfaceCardRadius; className?: string }

const PADDING: Record<SurfaceCardPadding, string> = { none: "", compact: "px-4 py-3", default: "p-5", spacious: "p-6" };
const TONE: Record<SurfaceCardTone, string> = {
  none: "", default: "bg-white/60 border-border/50", subtle: "bg-cream-dark/50 border-border",
  cream: "bg-cream-dark border-border", tinted: "bg-amber-50/30 border-amber-200/40",
  forest: "bg-forest/5 border-forest/20", amber: "bg-amber/5 border-amber/20",
};
const RADIUS: Record<SurfaceCardRadius, string> = { card: "rounded-card", modal: "rounded-modal" };

export const surfaceCardClasses = ({ padding = "default", tone = "default", radius = "card", className }: SurfaceCardStyleOptions = {}) =>
  cn("border", TONE[tone], RADIUS[radius], PADDING[padding], className);

export const SurfaceCard = ({ as: Tag = "div", padding = "default", tone = "default", radius = "card", className, children }: SurfaceCardStyleOptions & { as?: "div" | "article" | "section"; children: ReactNode }) => (
  <Tag className={surfaceCardClasses({ padding, tone, radius, className })}>{children}</Tag>
);
