"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

// The active theme lives as a `dark` class on <html>, set before React
// hydrates by the script in app/layout.tsx. Observe that class so the
// button label always names the theme a click will switch to, without
// reading the DOM during the first (server-matching) render.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => observer.disconnect();
}

function isDark() {
  return document.documentElement.classList.contains("dark");
}

export function ThemeToggle() {
  // null until mounted: keep the neutral label for the server render.
  const dark = useSyncExternalStore<boolean | null>(
    subscribe,
    isDark,
    () => null,
  );
  const toggle = () => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try { localStorage.setItem("theme", next ? "dark" : "light"); } catch {}
  };
  const label =
    dark === null
      ? "Toggle light and dark theme"
      : dark
        ? "Switch to light theme"
        : "Switch to dark theme";
  return (
    <Button variant="outline" size="icon" onClick={toggle} aria-label={label}>
      <Moon className="size-4 dark:hidden" />
      <Sun className="hidden size-4 dark:block" />
    </Button>
  );
}
