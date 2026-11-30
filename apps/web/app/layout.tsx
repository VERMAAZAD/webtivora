import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/providers";
import { themeInitScript } from "@/components/fx/theme";
import { display, sans } from "./fonts";
import "@/styles/globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Webtivora | Technical SEO, AI Search Visibility & Website Growth", template: "%s | Webtivora" },
  description:
    "Webtivora helps businesses improve website performance, search visibility and growth through technical SEO, AI search visibility and website development.",
};
export const viewport: Viewport = { themeColor: "#060811", colorScheme: "dark light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" className={`${display.variable} ${sans.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeInitScript }} /></head>
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
