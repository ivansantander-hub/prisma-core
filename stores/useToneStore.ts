"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Tone } from "@/quarks/theme";
import { TONE_STORAGE_KEY } from "@/quarks/theme";

const noopStorage = {
  getItem: (): string | null => null,
  setItem: (): void => {},
  removeItem: (): void => {},
};

function getStorage() {
  if (globalThis.window === undefined) return noopStorage;
  return globalThis.localStorage;
}

interface ToneState {
  tone: Tone;
  setTone: (tone: Tone) => void;
}

export const useToneStore = create<ToneState>()(
  persist(
    (set) => ({
      tone: "purple",
      setTone: (tone) => set({ tone }),
    }),
    {
      name: TONE_STORAGE_KEY,
      storage: createJSONStorage<ToneState>(() => getStorage()),
    }
  )
);
