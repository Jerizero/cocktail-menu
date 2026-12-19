import { useRef, useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useFocusTrap } from "@/hooks/useFocusTrap";

function TrapHarness({
  useInitialFocus = true,
  onEscapeSpy,
}: {
  useInitialFocus?: boolean;
  onEscapeSpy?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useFocusTrap({
    active: open,
    containerRef: dialogRef,
    triggerRef,
    initialFocusRef: useInitialFocus ? closeRef : undefined,
    onEscape: () => {
      onEscapeSpy?.();
      setOpen(false);
    },
  });

  return (
    <>
      <header data-testid="bg-header">
        <button ref={triggerRef} type="button" onClick={() => setOpen(true)}>
          Open dialog
        </button>
      </header>
      <main data-testid="bg-main">
        <button type="button">Main action</button>
      </main>
      <footer data-testid="bg-footer">
        <a href="#top">Footer link</a>
      </footer>
      {open && (
        <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Test dialog">
          <button type="button">First item</button>
          <button ref={closeRef} type="button" onClick={() => setOpen(false)}>
            Close dialog
          </button>
          <button type="button">Last item</button>
        </div>
      )}
    </>
  );
}

describe("useFocusTrap", () => {
  it("does not mark landmarks inert or steal focus when inactive", () => {
    render(<TrapHarness />);

    expect(screen.getByTestId("bg-header")).not.toHaveAttribute("inert");
    expect(screen.getByTestId("bg-main")).not.toHaveAttribute("inert");
    expect(screen.getByTestId("bg-footer")).not.toHaveAttribute("inert");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("moves initial focus to initialFocusRef and marks background landmarks inert", () => {
    render(<TrapHarness useInitialFocus />);

    fireEvent.click(screen.getByRole("button", { name: "Open dialog" }));

    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Close dialog" })
    );
    expect(screen.getByTestId("bg-header")).toHaveAttribute("inert");
    expect(screen.getByTestId("bg-main")).toHaveAttribute("inert");
    expect(screen.getByTestId("bg-footer")).toHaveAttribute("inert");
  });

  it("falls back to first focusable element when initialFocusRef is omitted", () => {
    render(<TrapHarness useInitialFocus={false} />);

    fireEvent.click(screen.getByRole("button", { name: "Open dialog" }));

    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "First item" })
    );
  });

  it("wraps Tab and Shift+Tab inside the container", () => {
    render(<TrapHarness useInitialFocus={false} />);

    fireEvent.click(screen.getByRole("button", { name: "Open dialog" }));

    const first = screen.getByRole("button", { name: "First item" });
    const last = screen.getByRole("button", { name: "Last item" });

    expect(document.activeElement).toBe(first);

    // Shift+Tab from first wraps to last
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);

    // Tab from last wraps to first
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(first);
  });

  it("calls onEscape, clears inert, and restores focus to triggerRef on Escape", () => {
    const onEscapeSpy = vi.fn();
    render(<TrapHarness onEscapeSpy={onEscapeSpy} />);

    const trigger = screen.getByRole("button", { name: "Open dialog" });
    fireEvent.click(trigger);

    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(onEscapeSpy).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByTestId("bg-header")).not.toHaveAttribute("inert");
    expect(screen.getByTestId("bg-main")).not.toHaveAttribute("inert");
    expect(screen.getByTestId("bg-footer")).not.toHaveAttribute("inert");
    expect(document.activeElement).toBe(trigger);
  });

  it("restores focus to triggerRef when closed via button click", () => {
    render(<TrapHarness />);

    const trigger = screen.getByRole("button", { name: "Open dialog" });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });
});
