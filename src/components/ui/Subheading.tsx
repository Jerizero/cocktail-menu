import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type SubheadingTier = "section" | "card";
export type SubheadingTag = "h3" | "h4" | "p";
export type SubheadingTone = "primary" | "amber";

const TIER_CLASSES: Record<SubheadingTier, string> = {
  section: "font-serif text-subheading tracking-tight leading-tight",
  card: "font-serif text-card-title leading-snug",
};
const TONE_CLASSES: Record<SubheadingTone, string> = { primary: "text-text-primary", amber: "text-amber-900" };

export const Subheading = ({ tier = "section", as: Tag = "h3", tone = "primary", children, className }: { tier?: SubheadingTier; as?: SubheadingTag; tone?: SubheadingTone; children: ReactNode; className?: string }) => (
  <Tag className={cn(TIER_CLASSES[tier], TONE_CLASSES[tone], className)}>{children}</Tag>
);
