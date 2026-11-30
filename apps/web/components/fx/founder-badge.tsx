import { Parallax } from "./gsap-fx";
export function FounderBadge({ name }: { name: string }) {
  const initials = name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <Parallax speed={40} className="relative mx-auto h-64 w-64 md:h-80 md:w-80">
      <svg aria-hidden viewBox="0 0 200 200" className="absolute inset-0 animate-[spin_40s_linear_infinite] text-muted-foreground motion-reduce:animate-none">
        <defs><path id="ring" d="M100,100 m-82,0 a82,82 0 1,1 164,0 a82,82 0 1,1 -164,0" /></defs>
        <text fontSize="11.5" letterSpacing="3.2" fill="currentColor"><textPath href="#ring">TECHNICAL SEO • AI SEARCH • WEBSITE GROWTH • </textPath></text>
      </svg>
      <div className="absolute inset-[18%] grid place-items-center rounded-full bg-gradient-to-br from-accent via-accent-3 to-accent-2 shadow-[0_0_80px_hsl(var(--accent)/.4)]">
        <span className="font-display text-6xl font-semibold text-white/90 md:text-7xl">{initials}</span>
      </div>
    </Parallax>
  );
}
