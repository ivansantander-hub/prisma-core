"use client";

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  COLOR_MODE_STORAGE_KEY,
  type ColorMode,
  type ColorModePreference,
} from "@/quarks";

function getResolvedMode(preference: ColorModePreference): ColorMode {
  if (preference === "system" && typeof globalThis.window !== "undefined") {
    return globalThis.window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return preference === "dark" ? "dark" : "light";
}

function readStoredPreference(): ColorModePreference {
  if (typeof globalThis.window === "undefined") return "system";
  const stored = globalThis.localStorage.getItem(COLOR_MODE_STORAGE_KEY);
  if (stored === "dark" || stored === "light" || stored === "system")
    return stored;
  return "system";
}

export interface ColorModeContextValue {
  /** Preferencia guardada: light | dark | system */
  preference: ColorModePreference;
  /** Modo resuelto para pintar (light | dark) */
  resolvedMode: ColorMode;
  setPreference: (preference: ColorModePreference) => void;
  /** Alterna entre light y dark (ignora system para el toggle simple) */
  toggleMode: () => void;
}

const ColorModeContext = React.createContext<ColorModeContextValue | null>(null);

export function useColorMode(): ColorModeContextValue {
  const ctx = React.useContext(ColorModeContext);
  if (!ctx) throw new Error("useColorMode must be used within ColorModeProvider");
  return ctx;
}

/** Estado inicial fijo para que server y client coincidan y no haya hydration mismatch */
const INITIAL_PREFERENCE: ColorModePreference = "system";
const INITIAL_RESOLVED: ColorMode = "light";

export function ColorModeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ColorModePreference>(INITIAL_PREFERENCE);
  const [resolvedMode, setResolvedMode] = useState<ColorMode>(INITIAL_RESOLVED);

  useLayoutEffect(() => {
    const stored = readStoredPreference();
    const resolved = getResolvedMode(stored);
    setPreferenceState(stored);
    setResolvedMode(resolved);
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.colorScheme = resolved;
  }, []);

  useEffect(() => {
    const next = getResolvedMode(preference);
    setResolvedMode(next);
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    if (preference === "system") {
      globalThis.localStorage?.removeItem(COLOR_MODE_STORAGE_KEY);
    } else {
      globalThis.localStorage?.setItem(COLOR_MODE_STORAGE_KEY, preference);
    }
  }, [preference]);

  useEffect(() => {
    if (preference !== "system") return;
    const mq = globalThis.window.matchMedia("(prefers-color-scheme: dark)");
    const handle = () => setResolvedMode(mq.matches ? "dark" : "light");
    mq.addEventListener("change", handle);
    return () => mq.removeEventListener("change", handle);
  }, [preference]);

  const setPreference = useCallback((value: ColorModePreference) => {
    setPreferenceState(value);
  }, []);

  const toggleMode = useCallback(() => {
    setPreferenceState((p) => {
      const resolved = getResolvedMode(p);
      return resolved === "light" ? "dark" : "light";
    });
  }, []);

  const value = useMemo<ColorModeContextValue>(
    () => ({
      preference,
      resolvedMode,
      setPreference,
      toggleMode,
    }),
    [preference, resolvedMode, setPreference, toggleMode]
  );

  return (
    <ColorModeContext.Provider value={value}>
      {children}
    </ColorModeContext.Provider>
  );
}
