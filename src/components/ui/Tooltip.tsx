"use client";

import { cloneElement, isValidElement, useEffect, useId, useState } from "react";

interface Props {
  content: string;
  children: React.ReactNode;
}

const NATIVELY_FOCUSABLE_TAGS = new Set([
  "button",
  "input",
  "select",
  "textarea",
]);

function isFocusableElement(
  node: React.ReactNode
): node is React.ReactElement<Record<string, unknown>> {
  if (!isValidElement<Record<string, unknown>>(node)) return false;
  if (typeof node.props.tabIndex === "number") return node.props.tabIndex >= 0;
  if (typeof node.type === "string") {
    if (NATIVELY_FOCUSABLE_TAGS.has(node.type)) return true;
    if (node.type === "a" && node.props.href !== undefined) return true;
  }
  return false;
}

export const Tooltip = ({ content, children }: Props) => {
  const [show, setShow] = useState(false);
  const tooltipId = useId();

  useEffect(() => {
    if (!show) return;

    const handleDocumentKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShow(false);
      }
    };

    document.addEventListener("keydown", handleDocumentKeyDown);
    return () => document.removeEventListener("keydown", handleDocumentKeyDown);
  }, [show]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLSpanElement>) => {
    if (event.key === "Escape" && show) {
      setShow(false);
    }
  };

  const handleBlur = (event: React.FocusEvent<HTMLSpanElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setShow(false);
    }
  };

  const hasFocusableChild = isFocusableElement(children);

  let triggerContent: React.ReactNode = children;
  if (hasFocusableChild) {
    const existingDescribedBy =
      typeof children.props["aria-describedby"] === "string"
        ? children.props["aria-describedby"]
        : undefined;
    const describedBy = show
      ? existingDescribedBy
        ? `${existingDescribedBy} ${tooltipId}`
        : tooltipId
      : existingDescribedBy;

    triggerContent = cloneElement(children, {
      "aria-describedby": describedBy,
    });
  }

  return (
    <span
      className="relative inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 rounded-sm"
      tabIndex={hasFocusableChild ? undefined : 0}
      aria-describedby={
        !hasFocusableChild && show ? tooltipId : undefined
      }
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
      onFocus={() => setShow(true)}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      onTouchStart={() => setShow((v) => !v)}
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
