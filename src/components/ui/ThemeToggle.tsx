"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { applyTheme, readTheme, type ThemeMode } from "@/lib/theme";

const MODES = [
  { mode: "light", label: "Light theme", Icon: Sun },
  { mode: "dark", label: "Dark theme", Icon: Moon },
  { mode: "system", label: "Use the device's theme", Icon: Monitor },
] as const;

// Every toggle on the page (and other tabs, via "storage") re-reads the choice when it changes.
const listeners = new Set<() => void>();
function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Light / dark / system switch. `onDark` for navy headers. */
export function ThemeToggle({ onDark = false }: { onDark?: boolean }) {
  // null on the server: nothing is shown as chosen until the browser knows the saved choice.
  const current = useSyncExternalStore<ThemeMode | null>(subscribe, readTheme, () => null);

  const choose = (mode: ThemeMode) => {
    applyTheme(mode);
    listeners.forEach((l) => l());
  };

  return (
    <div role="group" aria-label="Colour theme" className={`theme-toggle ${onDark ? "on-dark" : ""}`}>
      {MODES.map(({ mode, label, Icon }) => (
        <button key={mode} type="button" aria-label={label} title={label} aria-pressed={current === mode} onClick={() => choose(mode)}>
          <Icon size={16} strokeWidth={2.2} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
