"use client";

import { cloneElement, isValidElement, useEffect, useId, useState } from "react";

interface Props {
  content: string;
  children: React.ReactNode;
}

const FOCUSABLE_TAGS = new Set(["button", "input", "select", "textarea"]);

function isFocusableElement(node: React.ReactNode): node is React.ReactElement<Record<string, unknown>> {
  if (!isValidElement<Record<string, unknown>>(node)) return false;
  if (typeof node.props.tabIndex === "number") return node.props.tabIndex >= 0;
  return typeof node.type === "string" && (FOCUSABLE_TAGS.has(node.type) || (node.type === "a" && node.props.href !== undefined));
}

export const Tooltip = ({ content, children }: Props) => {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const show = hovered || focused;
  const tooltipId = useId();

  useEffect(() => {
    if (!show) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setHovered(false); setFocused(false); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [show]);

  const handleBlur = (e: React.FocusEvent<HTMLSpanElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) { setFocused(false); setHovered(false); }
  };

  const hasFocusableChild = isFocusableElement(children);
  let triggerContent: React.ReactNode = children;
  if (hasFocusableChild) {
    const existing = typeof children.props["aria-describedby"] === "string" ? children.props["aria-describedby"] : undefined;
    const describedBy = show ? [existing, tooltipId].filter(Boolean).join(" ") : existing;
    triggerContent = cloneElement(children, { "aria-describedby": describedBy });
  }

  return (
    <span
      className="relative inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 rounded-sm"
      tabIndex={hasFocusableChild ? undefined : 0}
      aria-describedby={!hasFocusableChild && show ? tooltipId : undefined}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={handleBlur}
      onTouchStart={() => { if (show) { setHovered(false); setFocused(false); } else setHovered(true); }}
    >
      {triggerContent}
      {show && (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 pb-2 z-50">
          <span
            id={tooltipId}
            role="tooltip"
            className="relative block px-3 py-1.5 text-xs bg-text-primary text-cream rounded-md whitespace-nowrap"
          >
            {content}
            <span
              aria-hidden="true"
              className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-text-primary"
            />
          </span>
        </span>
      )}
    </span>
  );
};
