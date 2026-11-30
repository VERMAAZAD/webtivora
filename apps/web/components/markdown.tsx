import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { headingId } from "@/lib/markdown";

const text = (n: ReactNode): string => (typeof n === "string" || typeof n === "number" ? String(n) : Array.isArray(n) ? n.map(text).join("") : n && typeof n === "object" && "props" in n ? text((n as { props: { children?: ReactNode } }).props.children) : "");

/** Renders Markdown safely: raw HTML is NOT rendered (react-markdown default), and unsafe URL schemes such as javascript: are stripped. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-content space-y-4 leading-relaxed [&_blockquote]:border-l-4 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-semibold [&_img]:max-w-full [&_img]:rounded-lg [&_ol]:list-decimal [&_ol]:pl-6 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-4 [&_table]:w-full [&_td]:border [&_td]:border-border [&_td]:p-2 [&_th]:border [&_th]:border-border [&_th]:p-2 [&_ul]:list-disc [&_ul]:pl-6">
      <ReactMarkdown skipHtml remarkPlugins={[remarkGfm]} components={{
        h2: ({ children: c }) => <h2 id={headingId(text(c))}>{c}</h2>, h3: ({ children: c }) => <h3 id={headingId(text(c))}>{c}</h3>,
        a: ({ href, children: c }) => { const ext = /^https?:/i.test(href ?? ""); return <a href={href} className="text-accent underline" {...(ext ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}>{c}</a>; },
        img: ({ src, alt }) => (typeof src === "string" ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={src} alt={alt ?? ""} loading="lazy" /> : null),
      }}>{children}</ReactMarkdown>
    </div>
  );
}
