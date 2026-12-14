import { describe, it, expect } from "vitest";
import { act, render, screen, fireEvent } from "@testing-library/react";
import { Tooltip } from "@/components/ui/Tooltip";

describe("Tooltip", () => {
  const renderBtn = (content: string, label: string) => {
    render(<Tooltip content={content}><button type="button">{label}</button></Tooltip>);
    return screen.getByRole("button", { name: label });
  };

  it("opens on focus, links aria-describedby, and closes on blur", () => {
    const trigger = renderBtn("Clarified using whole milk", "Milk punch");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(trigger).not.toHaveAttribute("aria-describedby");
    fireEvent.focus(trigger);
    const tooltip = screen.getByRole("tooltip");
    expect(tooltip).toHaveTextContent("Clarified using whole milk");
    expect(tooltip.id).toBeTruthy();
    expect(trigger).toHaveAttribute("aria-describedby", tooltip.id);
    fireEvent.blur(trigger);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(trigger).not.toHaveAttribute("aria-describedby");
  });

  it("dismisses on Escape for focused and hovered triggers without moving focus", () => {
    const trigger = renderBtn("Dominican spiced herbal infusion", "Mamajuana");
    act(() => trigger.focus());
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
    expect(trigger).not.toHaveAttribute("aria-describedby");
    fireEvent.mouseEnter(trigger);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("remains hoverable without pointer-events-none on the tooltip popup", () => {
    const trigger = renderBtn("Sweet plantain infusion", "Plátano");
    fireEvent.mouseEnter(trigger);
    const tooltip = screen.getByRole("tooltip");
    expect(tooltip.className).not.toContain("pointer-events-none");
    expect(tooltip.parentElement?.className).not.toContain("pointer-events-none");
    fireEvent.mouseEnter(tooltip);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    fireEvent.mouseLeave(trigger.parentElement as HTMLElement);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    act(() => trigger.focus());
    fireEvent.mouseEnter(trigger);
    fireEvent.mouseLeave(trigger.parentElement as HTMLElement);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    fireEvent.blur(trigger);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("toggles on touch tap and closes on second tap or blur without preventDefault", () => {
    const trigger = renderBtn("Dominican spiced herbal infusion", "Mamajuana");
    expect(fireEvent.touchStart(trigger)).toBe(true);
    fireEvent.focus(trigger);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    expect(fireEvent.touchStart(trigger)).toBe(true);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(fireEvent.touchStart(trigger)).toBe(true);
    fireEvent.focus(trigger);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    fireEvent.blur(trigger);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("adds tabIndex=0 only when wrapping a non-focusable element", () => {
    render(<><Tooltip content="Aged Dominican rum"><span>Ron Añejo</span></Tooltip><Tooltip content="Info tooltip"><button type="button">Details</button></Tooltip></>);
    const wrapper = screen.getByText("Ron Añejo").parentElement as HTMLElement;
    expect(wrapper).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("button", { name: "Details" }).parentElement).not.toHaveAttribute("tabindex");
    act(() => wrapper.focus());
    const tooltip = screen.getByRole("tooltip");
    expect(tooltip).toHaveTextContent("Aged Dominican rum");
    expect(wrapper).toHaveAttribute("aria-describedby", tooltip.id);
    fireEvent.keyDown(wrapper, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(wrapper);
  });
});
