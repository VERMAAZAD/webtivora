import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { Markdown } from "@/components/markdown";

describe("Markdown renderer safety", () => {
  const html = (md: string) => render(<Markdown>{md}</Markdown>).container;
  it("drops raw HTML completely: no script, no event handlers, no stray text", () => {
    const c = html("Hello\n\n<script>alert('xss')</script>\n\n<img src=x onerror=alert(1)>\n\n<iframe src='https://evil.example'></iframe>\n\nBye");
    expect(c.querySelector("script")).toBeNull(); expect(c.querySelector("iframe")).toBeNull(); expect(c.querySelector("[onerror]")).toBeNull(); expect(c.innerHTML).not.toMatch(/alert|onerror|evil\.example/); expect(c.textContent).toContain("Hello"); expect(c.textContent).toContain("Bye");
  });
  it("removes javascript: and data: link targets", () => {
    const c = html("[bad](javascript:alert(1)) and [also bad](data:text/html;base64,AAAA) and [good](https://example.com)");
    const hrefs = [...c.querySelectorAll("a")].map((a) => a.getAttribute("href")); expect(hrefs.some((h) => /^(javascript|data):/i.test(h ?? ""))).toBe(false); expect(hrefs).toContain("https://example.com");
  });
  it("opens external links safely", () => { const a = html("[x](https://example.com/page)").querySelector("a")!; expect(a).toHaveAttribute("target", "_blank"); expect(a.getAttribute("rel")).toMatch(/noopener/); expect(a.getAttribute("rel")).toMatch(/noreferrer/); });
  it("gives h2/h3 headings anchor ids that match the table of contents", () => {
    const c = html("## Why it matters\n\n### Spot the waste\n"); expect(c.querySelector("h2")).toHaveAttribute("id", "why-it-matters"); expect(c.querySelector("h3")).toHaveAttribute("id", "spot-the-waste");
  });
  it("renders GitHub-flavoured tables and lists", () => { const c = html("| A | B |\n|---|---|\n| 1 | 2 |\n\n- one\n- two\n"); expect(c.querySelector("table")).not.toBeNull(); expect(c.querySelectorAll("li")).toHaveLength(2); });
});
