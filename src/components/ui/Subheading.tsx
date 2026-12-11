import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type SubheadingTier = "section" | "card";
export type SubheadingTag = "h3" | "h4" | "p";

interface SubheadingProps {
  tier?: SubheadingTier;
  as?: SubheadingTag;
  children: ReactNode;
  className?: string;
}

const TIER_CLASSES: Record<SubheadingTier, string> = {
  section: "font-serif text-subheading text-text-primary tracking-tight leading-tight",
  card: "font-serif text-card-title text-text-primary leading-snug",
};

export const Subheading = ({
  tier = "section",
  as: Tag = "h3",
  children,
  className,
}: SubheadingProps) => (
  <Tag className={cn(TIER_CLASSES[tier], className)}>{children}</Tag>
);
