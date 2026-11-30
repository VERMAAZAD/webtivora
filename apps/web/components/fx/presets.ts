/**
 * Webtivora motion system. Every animation in the public site reads from here so timing feels like one hand made it.
 * CSS twins live in styles/globals.css (--ease-out, --ease-soft, .w-rise, .fade-up).
 *
 * Rules of use:
 *  - Entrances that must be visible on first paint (hero) are CSS-only, never JS-gated.
 *  - Scroll-linked work uses GSAP ScrollTrigger; pointer/state-linked work uses Motion springs.
 *  - Only transform and opacity are animated.
 */
export const ease = {
  out: [0.16, 1, 0.3, 1] as const, // expo-out: fast start, long settle (reveals)
  soft: [0.22, 1, 0.36, 1] as const, // gentler (cards, panels)
  inOut: [0.76, 0, 0.24, 1] as const, // symmetrical (menus, wipes)
};
export const gsapEase = { out: "expo.out", soft: "power3.out", scrub: "none" } as const;

export const spring = {
  snappy: { type: "spring", stiffness: 420, damping: 32 } as const, // toggles, indicators
  soft: { type: "spring", stiffness: 180, damping: 18 } as const, // tilt, hover lift
  magnetic: { stiffness: 220, damping: 16 } as const, // pull toward cursor (useSpring config)
  float: { stiffness: 60, damping: 14, mass: 0.8 } as const, // hero parallax: slow, weighty
};

export const dur = { fast: 0.2, base: 0.5, slow: 0.9, hero: 1.15 } as const;
export const stagger = { words: 0.06, list: 0.08, grid: 0.1 } as const;

/** Standard viewport reveal used by <Reveal>. */
export const reveal = { y: 28, duration: dur.slow, ease: ease.out, margin: "-70px" } as const;
