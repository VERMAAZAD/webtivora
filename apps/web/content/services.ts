import { defaultServices, type Service } from "@webtivora/shared";
// Built-in defaults: used for static route generation and as a fallback if the API is unreachable.
// The live copy is edited in the admin CMS and read from the API (see lib/cms.ts).
export type { Service };
export const services = defaultServices;
export const getService = (slug: string) => services.find((s) => s.slug === slug);
