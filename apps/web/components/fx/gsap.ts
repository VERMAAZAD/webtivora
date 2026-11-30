import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
if (typeof window !== "undefined" && typeof window.matchMedia === "function") gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger };
export const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
