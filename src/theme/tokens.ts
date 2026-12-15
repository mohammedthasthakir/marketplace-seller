export const palette = {
  navy: "#163354",
  navyDeep: "#101F36",
  navySoft: "#203A5B",
  blue: "#2159C2",
  blueSoft: "#EAF1FF",
  teal: "#0d9488",
  tealSoft: "#e6f7f5",
  mint: "#77d7c0",
  ink: "#132538",
  secondary: "#4C5E70",
  muted: "#64748b",
  surface: "#ffffff",
  surfaceSubtle: "#F7F9FB",
  canvas: "#F2F5FA",
  border: "#E0E7F0",
  borderStrong: "#8999AA",
  selection: "#e3efff",
  focus: "#00796e",
  success: "#146c43",
  successSurface: "#e8f6ef",
  warning: "#9a5b00",
  warningSurface: "#fff6e5",
  error: "#8a2122",
  errorSurface: "#fff0ef",
  demo: "#5b21b6",
  demoSurface: "#f3e8ff",
  demoBorder: "#d8b4fe",
} as const;
export const space = { xxs: 2, xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 40 } as const;
export const radii = { sm: 8, md: 12, lg: 16, pill: 999 } as const;
export const typefaces = { regular: "Inter_400Regular", semibold: "Inter_600SemiBold", bold: "Inter_800ExtraBold" } as const;

export type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "demo";
export function toneColors(tone: Tone): { bg: string; fg: string; border: string } {
  switch (tone) {
    case "success": return { bg: palette.successSurface, fg: palette.success, border: "#b7e4cc" };
    case "warning": return { bg: palette.warningSurface, fg: palette.warning, border: "#f6d592" };
    case "danger": return { bg: palette.errorSurface, fg: palette.error, border: "#f5c2c7" };
    case "info": return { bg: palette.blueSoft, fg: palette.blue, border: "#bfd7fa" };
    case "demo": return { bg: palette.demoSurface, fg: palette.demo, border: palette.demoBorder };
    default: return { bg: palette.surfaceSubtle, fg: palette.secondary, border: palette.border };
  }
}
