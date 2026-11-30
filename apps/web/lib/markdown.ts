export const headingId = (text: string) => text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "section";
const plain = (s: string) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[`*_~]/g, "").trim();
/** Table of contents from ## and ### headings; fenced code blocks are skipped. Duplicate heading text shares one anchor (the first). */
export function extractToc(md: string) {
  const out: { level: 2 | 3; text: string; id: string }[] = []; let fence = false;
  for (const line of md.split("\n")) { if (/^\s*(```|~~~)/.test(line)) { fence = !fence; continue; } if (fence) continue; const m = /^(#{2,3})\s+(.+?)\s*#*\s*$/.exec(line); if (m) { const text = plain(m[2]); out.push({ level: m[1].length as 2 | 3, text, id: headingId(text) }); } }
  return out;
}
