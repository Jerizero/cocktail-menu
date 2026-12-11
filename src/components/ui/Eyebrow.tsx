import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type EyebrowTag = "h3" | "p" | "span";

interface EyebrowProps {
  as?: EyebrowTag;
  children: ReactNode;
  className?: string;
}

export const Eyebrow = ({
  as: Tag = "p",
  children,
  className,
}: EyebrowProps) => (
  <Tag
    className={cn(
      "font-sans text-eyebrow font-semibold uppercase tracking-wider text-text-muted",
      className
    )}
  >
    {children}
  </Tag>
);
