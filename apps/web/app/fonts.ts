import localFont from "next/font/local";

/** Headlines: tight, editorial grotesque. One weight axis only (41 KB) keeps the font payload small. */
export const display = localFont({
  src: "./fonts/bricolage-grotesque-latin-wght-normal.woff2",
  variable: "--font-display",
  weight: "200 800",
  display: "swap",
  adjustFontFallback: "Arial",
  fallback: ["system-ui", "sans-serif"],
});

/** Interface and body copy. */
export const sans = localFont({
  src: "./fonts/geist-latin-wght-normal.woff2",
  variable: "--font-sans",
  weight: "100 900",
  display: "swap",
  adjustFontFallback: "Arial",
  fallback: ["system-ui", "sans-serif"],
});
