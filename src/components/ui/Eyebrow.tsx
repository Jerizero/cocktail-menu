import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type EyebrowTag = "h3" | "p" | "span";
export type EyebrowTone = "muted" | "amber" | "forest";

const TONE: Record<EyebrowTone, string> = { muted: "text-text-muted", amber: "text-amber", forest: "text-forest" };

export const Eyebrow = ({ as: Tag = "p", tone = "muted", children, className }: { as?: EyebrowTag; tone?: EyebrowTone; children: ReactNode; className?: string }) => (
  <Tag className={cn("font-sans text-eyebrow font-semibold uppercase tracking-wider", TONE[tone], className)}>{children}</Tag>
);
