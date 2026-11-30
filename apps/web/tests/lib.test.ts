import { describe, it, expect } from "vitest";
import { toMinor, fromMinor, money } from "@/lib/money";
import { extractToc, headingId } from "@/lib/markdown";
import { pctChange } from "@/lib/analytics";

describe("money helpers", () => {
  it("parses decimal input into whole minor units without float drift", () => {
    expect(toMinor("12")).toBe(1200); expect(toMinor("12.5")).toBe(1250); expect(toMinor("12.50")).toBe(1250); expect(toMinor("0.07")).toBe(7); expect(toMinor("1.10")).toBe(110); expect(toMinor("19.99")).toBe(1999);
  });
  it("rejects anything that is not a plain amount with at most two decimals", () => {
    for (const bad of ["", "abc", "-5", "1.005", "1,000", "1e3", "$5", "5.", " ", "1 000"]) expect(Number.isNaN(toMinor(bad)), bad).toBe(true);
  });
  it("formats per currency without converting", () => { expect(money(123456, "USD")).toBe("$1,234.56"); expect(money(123456, "GBP")).toBe("£1,234.56"); expect(money(123456, "CAD")).toBe("CA$1,234.56"); expect(money(123456, "AUD")).toBe("A$1,234.56"); expect(fromMinor(1999)).toBe("19.99"); });
});
describe("analytics helpers", () => {
  it("never invents a percentage when there is no baseline", () => { expect(pctChange(5, 0)).toBeNull(); expect(pctChange(5, null)).toBeNull(); expect(pctChange(15, 10)).toBe(50); expect(pctChange(5, 10)).toBe(-50); });
});
describe("markdown table of contents", () => {
  it("lists ## and ### headings and ignores code fences and other levels", () => {
    const toc = extractToc("# Title\n\n## First\n\ntext\n\n### Sub **bold** [link](http://x.com)\n\n```\n## inside code\n```\n\n#### Too deep\n\n## Last ##\n");
    expect(toc).toEqual([{ level: 2, text: "First", id: "first" }, { level: 3, text: "Sub bold link", id: "sub-bold-link" }, { level: 2, text: "Last", id: "last" }]);
  });
  it("makes URL-safe, accent-free anchors", () => { expect(headingId("Café & Crème: What's New?")).toBe("cafe-creme-what-s-new"); expect(headingId("!!!")).toBe("section"); });
});
