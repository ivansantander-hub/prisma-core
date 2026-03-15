/**
 * Quarks: tokens para modo de color (dark/light) y tono (morado/azul/verde).
 */

export const COLOR_MODE_STORAGE_KEY = "prisma-core-v2-color-mode";
export const TONE_STORAGE_KEY = "prisma-core-v2-tone";

export type ColorMode = "light" | "dark";
export type ColorModePreference = ColorMode | "system";

export type Tone = "purple" | "blue" | "green";

export interface TonePalette {
  /** Light: sidebar gradient CSS value */
  sidebarGradientLight: string;
  /** Light: primary main */
  primaryLight: string;
  /** Dark: sidebar background */
  sidebarBgDark: string;
  /** Dark: primary main (active bar, buttons, grid accents) */
  primaryDark: string;
  /** Dark: primary dark (darker variant for hover/emphasis) */
  primaryDarkVariant: string;
  /** Dark: primary light */
  primaryLightDark: string;
  /** Dark: selected item background tint */
  selectedBgDark: string;
  /** Dark: DataGrid container bg */
  dataGridBgDark: string;
  /** Dark: DataGrid header bg */
  dataGridHeaderBgDark: string;
  /** Dark: DataGrid pinned bg */
  dataGridPinnedBgDark: string;
}

export const TONE_PALETTES: Record<Tone, TonePalette> = {
  purple: {
    sidebarGradientLight: "linear-gradient(180deg, #4a3a6a 0%, #5c4a7a 100%)",
    primaryLight: "#5c4a7a",
    sidebarBgDark: "#1e1a24",
    primaryDark: "#9f7aea",
    primaryDarkVariant: "#805ad5",
    primaryLightDark: "#b794f4",
    selectedBgDark: "rgba(159, 122, 234, 0.14)",
    dataGridBgDark: "#1e1a24",
    dataGridHeaderBgDark: "#25212e",
    dataGridPinnedBgDark: "#2a2535",
  },
  blue: {
    sidebarGradientLight: "linear-gradient(180deg, #1e4976 0%, #2563ab 100%)",
    primaryLight: "#2563ab",
    sidebarBgDark: "#0f1729",
    primaryDark: "#3b82f6",
    primaryDarkVariant: "#2563eb",
    primaryLightDark: "#60a5fa",
    selectedBgDark: "rgba(59, 130, 246, 0.14)",
    dataGridBgDark: "#0f1729",
    dataGridHeaderBgDark: "#1e293b",
    dataGridPinnedBgDark: "#1a2742",
  },
  green: {
    sidebarGradientLight: "linear-gradient(180deg, #1a4d2e 0%, #22703d 100%)",
    primaryLight: "#22703d",
    sidebarBgDark: "#0f1a12",
    primaryDark: "#22c55e",
    primaryDarkVariant: "#16a34a",
    primaryLightDark: "#4ade80",
    selectedBgDark: "rgba(34, 197, 94, 0.14)",
    dataGridBgDark: "#0f1a12",
    dataGridHeaderBgDark: "#15261c",
    dataGridPinnedBgDark: "#1a2e1f",
  },
};
