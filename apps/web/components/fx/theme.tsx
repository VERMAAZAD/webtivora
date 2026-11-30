"use client";
import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { motion } from "motion/react";

type Theme = "dark" | "light";
const subscribe = (cb: () => void) => {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => o.disconnect();
};
export const useTheme = (): Theme =>
  useSyncExternalStore(subscribe, () => (document.documentElement.dataset.theme === "light" ? "light" : "dark"), () => "dark");

export function setTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem("wt-theme", t); } catch { /* storage blocked: choice lasts for this visit */ }
}

/** Runs before paint (inline in <head>): picks the saved theme, else the OS preference, and flags JS-enabled. */
export const themeInitScript = `(function(){try{var s=localStorage.getItem('wt-theme');var t=s==='light'||s==='dark'?s:'dark';document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='dark'}document.documentElement.classList.add('js')})()`;

export function ThemeToggle() {
  const theme = useTheme();
  const next: Theme = theme === "dark" ? "light" : "dark";
  return (
    <motion.button type="button" whileTap={{ scale: 0.88 }} whileHover={{ rotate: 12 }} onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} mode`} className="relative grid h-10 w-10 place-items-center rounded-full border border-border bg-surface/60 text-foreground">
      <Sun aria-hidden className="absolute h-[18px] w-[18px] rotate-0 scale-100 transition-all duration-500 dark:-rotate-90 dark:scale-0" />
      <Moon aria-hidden className="absolute h-[18px] w-[18px] rotate-90 scale-0 transition-all duration-500 dark:rotate-0 dark:scale-100" />
    </motion.button>
  );
}
