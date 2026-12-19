import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useScrollSpy } from "@/hooks/useScrollSpy";

type ObserverInstance = {
  callback: IntersectionObserverCallback;
  options?: IntersectionObserverInit;
  observed: Element[];
  observe: ReturnType<typeof vi.fn<(el: Element) => void>>;
  unobserve: ReturnType<typeof vi.fn<(el: Element) => void>>;
  disconnect: ReturnType<typeof vi.fn<() => void>>;
};

let observers: ObserverInstance[] = [];
const originalIntersectionObserver = globalThis.IntersectionObserver;

beforeEach(() => {
  observers = [];
  document.body.innerHTML = "";

  class MockIntersectionObserver implements IntersectionObserver {
    readonly root = null;
    readonly rootMargin: string;
    readonly thresholds: readonly number[] = [];
    private instance: ObserverInstance;

    constructor(
      callback: IntersectionObserverCallback,
      options?: IntersectionObserverInit
    ) {
      this.rootMargin = options?.rootMargin ?? "";
      const observe = vi.fn<(el: Element) => void>((el: Element) => {
        this.instance.observed.push(el);
      });
      const unobserve = vi.fn<(el: Element) => void>();
      const disconnect = vi.fn<() => void>();
      this.instance = {
        callback,
        options,
        observed: [],
        observe,
        unobserve,
        disconnect,
      };
      observers.push(this.instance);
    }

    observe(el: Element) {
      this.instance.observe(el);
    }

    unobserve(el: Element) {
      this.instance.unobserve(el);
    }

    disconnect() {
      this.instance.disconnect();
    }

    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
  }

  globalThis.IntersectionObserver =
    MockIntersectionObserver as unknown as typeof IntersectionObserver;
});

afterEach(() => {
  globalThis.IntersectionObserver = originalIntersectionObserver;
  document.body.innerHTML = "";
});

const createSections = (ids: string[]) => {
  for (const id of ids) {
    const el = document.createElement("section");
    el.id = id;
    document.body.appendChild(el);
  }
};

describe("useScrollSpy", () => {
  it("creates one IntersectionObserver on mount and observes all matching sections", () => {
    const ids = ["hero", "philosophy", "menu", "roots"];
    createSections(ids);

    const { result } = renderHook(() => useScrollSpy(ids));

    expect(result.current).toBe("hero");
    expect(observers).toHaveLength(1);
    expect(observers[0].observed.map((el) => el.id)).toEqual(ids);
    expect(observers[0].disconnect).not.toHaveBeenCalled();
  });

  it("updates activeId when an observed section intersects without reconnecting", () => {
    const ids = ["hero", "philosophy", "menu", "roots"];
    createSections(ids);

    const { result } = renderHook(() => useScrollSpy(ids));

    const rootsEl = document.getElementById("roots")!;
    act(() => {
      observers[0].callback(
        [{ isIntersecting: true, target: rootsEl } as unknown as IntersectionObserverEntry],
        {} as IntersectionObserver
      );
    });

    expect(result.current).toBe("roots");
    expect(observers).toHaveLength(1);
    expect(observers[0].disconnect).not.toHaveBeenCalled();
  });

  it("does not disconnect or recreate IntersectionObserver when given a new array reference with identical IDs", () => {
    const ids = ["hero", "philosophy", "menu"];
    createSections(ids);

    const { rerender } = renderHook(
      ({ sectionIds }) => useScrollSpy(sectionIds),
      { initialProps: { sectionIds: [...ids] } }
    );

    expect(observers).toHaveLength(1);

    rerender({ sectionIds: [...ids] });
    rerender({ sectionIds: [...ids] });

    expect(observers).toHaveLength(1);
    expect(observers[0].disconnect).not.toHaveBeenCalled();
  });

  it("disconnects the observer on unmount", () => {
    const ids = ["hero", "menu"];
    createSections(ids);

    const { unmount } = renderHook(() => useScrollSpy(ids));
    expect(observers).toHaveLength(1);

    unmount();
    expect(observers[0].disconnect).toHaveBeenCalledTimes(1);
  });
});
