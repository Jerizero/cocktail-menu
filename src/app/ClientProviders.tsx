"use client";

import { type ReactNode } from "react";
import { DrinkNavigationProvider } from "@/hooks/useDrinkNavigation";
import { ThemeProvider } from "@/hooks/useTheme";

export const ClientProviders = ({ children }: { children: ReactNode }) => {
  return (
    <ThemeProvider>
      <DrinkNavigationProvider>{children}</DrinkNavigationProvider>
    </ThemeProvider>
  );
};
