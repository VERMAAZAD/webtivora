import type { Metadata } from "next";
import { site } from "@/content/site";

export function pageMeta(o: { title: string | { absolute: string }; description: string; path: string }): Metadata {
  const url = `${site.url}${o.path}`;
  return {
    title: o.title, description: o.description,
    alternates: { canonical: url },
    openGraph: { title: typeof o.title === "string" ? o.title : o.title.absolute, description: o.description, url, siteName: site.name, type: "website" },
    twitter: { card: "summary_large_image", title: typeof o.title === "string" ? o.title : o.title.absolute, description: o.description },
  };
}
