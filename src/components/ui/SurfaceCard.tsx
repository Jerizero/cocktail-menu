import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type SurfaceCardPadding = "none" | "compact" | "default" | "spacious";
export type SurfaceCardTone =
  | "default"
  | "subtle"
  | "cream"
  | "tinted"
  | "forest"
  | "amber";
export type SurfaceCardRadius = "card" | "modal";

export interface SurfaceCardStyleOptions {
  padding?: SurfaceCardPadding;
  tone?: SurfaceCardTone;
  radius?: SurfaceCardRadius;
  className?: string;
}

interface SurfaceCardProps extends SurfaceCardStyleOptions {
  as?: "div" | "article" | "section";
  children: ReactNode;
}

const PADDING_CLASSES: Record<SurfaceCardPadding, string> = {
  none: "",
  compact: "px-4 py-3",
  default: "p-5",
  spacious: "p-6",
};

const TONE_CLASSES: Record<SurfaceCardTone, string> = {
  default: "bg-white/60 border-border/50",
  subtle: "bg-cream-dark/50 border-border",
  cream: "bg-cream-dark border-border",
  tinted: "bg-amber-50/30 border-amber-200/40",
  forest: "bg-forest/5 border-forest/20",
  amber: "bg-amber/5 border-amber/20",
};

const RADIUS_CLASSES: Record<SurfaceCardRadius, string> = {
  card: "rounded-card",
  modal: "rounded-modal",
};

export const surfaceCardClasses = ({
  padding = "default",
  tone = "default",
  radius = "card",
  className,
}: SurfaceCardStyleOptions = {}) =>
  cn(
    "border",
    TONE_CLASSES[tone],
    RADIUS_CLASSES[radius],
    PADDING_CLASSES[padding],
    className
  );

export const SurfaceCard = ({
  as: Tag = "div",
  padding = "default",
  tone = "default",
  radius = "card",
  className,
  children,
}: SurfaceCardProps) => (
  <Tag className={surfaceCardClasses({ padding, tone, radius, className })}>
    {children}
  </Tag>
);
