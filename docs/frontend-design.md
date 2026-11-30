# Public site design system ("Signal")

**Palette** (tokens in `apps/web/styles/globals.css`): void-blue black, violet `--accent`, cyan `--accent-2`, blue `--accent-3`. Dark is the default; the saved light theme still works. Admin and portal share the tokens.
**Type**: Bricolage Grotesque (`font-display`, headlines) and Geist (`font-sans`), self-hosted in `apps/web/app/fonts` (OFL). Data/URLs use the system mono stack.

## Motion system
All timing lives in `components/fx/presets.ts` (easings, springs, durations, stagger); CSS twins are `--ease-out`, `.w-rise`, `.fade-up`.
- Above-the-fold entrances are **CSS only** (no JS gate, no flash, nothing waits for hydration).
- Scroll-linked work uses GSAP ScrollTrigger (`SplitReveal`, `ScrubText`, `Parallax`, process rail, ambient light, marquee).
- Pointer/state-linked work uses Motion springs (`Tilt`, `Magnetic`, hero parallax, nav indicator, severity tabs).
- Only `transform` and `opacity` are animated. `prefers-reduced-motion` disables loops, entrances, Lenis and GSAP scrubs.

## Hero globe (`fx/hero-scene.tsx`)
A site graph: nodes = pages, edges = links, a beacon sweeps and "finds" nodes. Loaded after idle via `next/dynamic`, `low` quality on touch/small/weak devices (190 nodes, DPR 1, no AA), paused off-screen, static SVG fallback (`hero-globe.tsx`) is server-rendered.

## Demo data
`fx/audit-demo-data.ts` is **invented sample data** for the home page audit console (reserved `.example` domain), labelled "Demo data" in the UI. The console does not crawl anything; real audits are specialist-reviewed (`/free-seo-audit`). The hero URL box hands the address to that form as `?url=`.
