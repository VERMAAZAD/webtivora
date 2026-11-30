"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CURRENCIES, SERVICE_SLUGS } from "@webtivora/shared";
import { api } from "@/lib/api";
import { badgeClass, fmtDate, pretty, type Paged, type Wrapped } from "@/lib/leads";
import { fromMinor, toMinor } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/markdown";
import { Card, Empty, Note, Skeleton, inputCls, toDateInput, useAction } from "@/lib/ui";
import type { CmsType, Field } from "@/features/admin/cms-config";

type Item = Record<string, any>; type Cat = { _id: string; name: string };

// Form state <-> API payload conversion (e.g. prices are typed in major units but stored in minor units).
function toForm(t: CmsType, i: Item | null): Record<string, any> {
  const v: Record<string, any> = {};
  for (const f of t.fields) { const x = i?.[f.name];
    v[f.name] = f.type === "tags" || f.type === "lines" ? (x ?? []).join(f.type === "tags" ? ", " : "\n") : f.type === "prices" ? Object.fromEntries(CURRENCIES.map((c) => [c, x?.[c] != null ? fromMinor(x[c]) : ""])) : f.type === "image" ? { url: x?.url ?? "", alt: x?.alt ?? "" } : f.type === "category" ? (x?._id ?? x ?? "") : f.type === "faqs" ? (x ?? []).map((q: any) => ({ q: q.q, a: q.a })) : f.type === "services" ? (x ?? []) : f.type === "checkbox" ? (x ?? (f.name === "visible")) : f.type === "number" ? (x ?? "") : (x ?? (f.type === "select" ? f.options?.[0] : "")); }
  return v;
}
function toPayload(t: CmsType, v: Record<string, any>, editing: boolean): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  for (const f of t.fields) { const x = v[f.name];
    if (f.type === "tags") o[f.name] = String(x).split(",").map((s) => s.trim()).filter(Boolean);
    else if (f.type === "lines") o[f.name] = String(x).split("\n").map((s) => s.trim()).filter(Boolean);
    else if (f.type === "prices") { const p: Record<string, number> = {}; for (const c of CURRENCIES) { const s = String(x[c] ?? "").trim(); if (s) { const m = toMinor(s); if (!Number.isFinite(m)) throw new Error(`Price in ${c} must look like 999 or 999.00`); p[c] = m; } } o[f.name] = p; }
    else if (f.type === "image") o[f.name] = x.url ? { url: x.url, alt: x.alt } : null;
    else if (f.type === "category") o[f.name] = x || null;
    else if (f.type === "number") { if (x !== "") o[f.name] = Number(x); }
    else if (f.type === "faqs") o[f.name] = x.filter((q: any) => q.q.trim() && q.a.trim());
    else if (f.name === "slug") { if (x) o[f.name] = x; }
    else if (f.type === "text" || f.type === "textarea") { if (x !== "" || editing) o[f.name] = x; }
    else o[f.name] = x;
  }
  return o;
}

function FieldInput({ f, v, set, cats }: { f: Field; v: any; set: (x: any) => void; cats: Cat[] }) {
  const id = `f-${f.name}`; const label = <label htmlFor={id} className="text-sm font-medium">{f.label}</label>;
  switch (f.type) {
    case "checkbox": return <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={!!v} onChange={(e) => set(e.target.checked)} />{f.label}</label>;
    case "textarea": return <div>{label}<textarea id={id} rows={3} maxLength={f.max} required={f.required} className={`${inputCls} mt-1`} value={v} onChange={(e) => set(e.target.value)} /></div>;
    case "lines": return <div>{label}<textarea id={id} rows={4} className={`${inputCls} mt-1`} value={v} onChange={(e) => set(e.target.value)} /></div>;
    case "markdown": return <MarkdownField label={label} id={id} v={v} set={set} required={f.required} />;
    case "select": return <div>{label}<select id={id} className={`${inputCls} mt-1`} value={v} onChange={(e) => set(e.target.value)}>{f.options!.map((o) => <option key={o} value={o}>{pretty(o)}</option>)}</select></div>;
    case "category": return <div>{label}<select id={id} className={`${inputCls} mt-1`} value={v} onChange={(e) => set(e.target.value)}><option value="">None</option>{cats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></div>;
    case "number": return <div>{label}<input id={id} type="number" min={0} className={`${inputCls} mt-1`} value={v} onChange={(e) => set(e.target.value)} /></div>;
    case "prices": return <fieldset><legend className="text-sm font-medium">{f.label}</legend><div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">{CURRENCIES.map((c) => <label key={c} className="text-xs">{c}<input inputMode="decimal" placeholder="Custom quote" className={`${inputCls} mt-1`} value={v[c]} onChange={(e) => set({ ...v, [c]: e.target.value })} /></label>)}</div></fieldset>;
    case "image": return <fieldset><legend className="text-sm font-medium">{f.label}</legend><div className="mt-1 grid gap-2 sm:grid-cols-2"><input aria-label="Image URL" placeholder="https://…" className={inputCls} value={v.url} onChange={(e) => set({ ...v, url: e.target.value })} /><input aria-label="Image description" placeholder="Describe the image" className={inputCls} value={v.alt} onChange={(e) => set({ ...v, alt: e.target.value })} /></div><p className="mt-1 text-xs text-muted-foreground">Image uploads need a media library (not built yet): use a hosted https image.</p></fieldset>;
    case "services": return <fieldset><legend className="text-sm font-medium">{f.label}</legend><div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">{SERVICE_SLUGS.map((s) => <label key={s} className="flex items-center gap-1 text-sm"><input type="checkbox" checked={v.includes(s)} onChange={() => set(v.includes(s) ? v.filter((x: string) => x !== s) : [...v, s])} />{pretty(s)}</label>)}</div></fieldset>;
    case "faqs": return <fieldset><legend className="text-sm font-medium">{f.label}</legend><div className="mt-1 space-y-2">{v.map((q: any, n: number) => <div key={n} className="grid gap-2 rounded border border-border p-2 sm:grid-cols-2"><input aria-label={`Question ${n + 1}`} placeholder="Question" className={inputCls} value={q.q} onChange={(e) => set(v.map((x: any, k: number) => (k === n ? { ...x, q: e.target.value } : x)))} /><input aria-label={`Answer ${n + 1}`} placeholder="Answer" className={inputCls} value={q.a} onChange={(e) => set(v.map((x: any, k: number) => (k === n ? { ...x, a: e.target.value } : x)))} /><button type="button" className="text-left text-xs text-destructive underline" onClick={() => set(v.filter((_: any, k: number) => k !== n))}>Remove</button></div>)}<button type="button" className="text-sm text-accent underline" onClick={() => set([...v, { q: "", a: "" }])}>Add FAQ</button></div></fieldset>;
    default: return <div>{label}<input id={id} maxLength={f.max} required={f.required} className={`${inputCls} mt-1`} value={v} onChange={(e) => set(e.target.value)} />{f.help && <p className="mt-1 text-xs text-muted-foreground">{f.help}</p>}</div>;
  }
}
function MarkdownField({ label, id, v, set, required }: { label: React.ReactNode; id: string; v: string; set: (x: string) => void; required?: boolean }) {
  const [preview, setPreview] = useState(false);
  return <div>{label}<div className="ml-2 inline-flex gap-2 text-xs"><button type="button" className={!preview ? "font-semibold" : "text-accent underline"} onClick={() => setPreview(false)}>Write</button><button type="button" className={preview ? "font-semibold" : "text-accent underline"} onClick={() => setPreview(true)}>Preview</button></div>
    {preview ? <div className="mt-1 min-h-40 rounded-md border border-border p-4">{v.trim() ? <Markdown>{v}</Markdown> : <p className="text-sm text-muted-foreground">Nothing to preview.</p>}</div> : <textarea id={id} rows={14} required={required} className={`${inputCls} mt-1 font-mono`} value={v} onChange={(e) => set(e.target.value)} />}
    <p className="mt-1 text-xs text-muted-foreground">Use ## and ### headings (they become the table of contents). Raw HTML is not rendered.</p></div>;
}

export function CollectionAdmin({ type: t }: { type: CmsType }) {
  const qc = useQueryClient(); const [status, setStatus] = useState(""); const [q, setQ] = useState(""); const [editing, setEditing] = useState<Item | "new" | null>(null); const [form, setForm] = useState<Record<string, any>>({}); const [when, setWhen] = useState("");
  const act = useAction(() => qc.invalidateQueries({ queryKey: ["cms", t.key] }));
  const list = useQuery({ queryKey: ["cms", t.key, status, q], queryFn: () => api<Paged<Item>>(`/cms/${t.key}?limit=100${status ? `&status=${status}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`) });
  const cats = useQuery({ queryKey: ["cms", "blog-categories-all"], queryFn: () => api<Paged<Cat>>("/cms/blog-categories?limit=100"), enabled: t.key === "blog" });
  const open = (i: Item | "new") => { setEditing(i); setForm(toForm(t, i === "new" ? null : i)); setWhen(""); act.setMsg(null); };
  const call = (path: string, method: string, body?: object, ok?: string) => act.run(() => api(path, { method, body: body ? JSON.stringify(body) : undefined }), ok);
  const save = async (e: React.FormEvent) => { e.preventDefault(); let payload; try { payload = toPayload(t, form, editing !== "new"); } catch (err) { return act.setMsg({ ok: false, text: (err as Error).message }); }
    const ok = editing === "new" ? await call(`/cms/${t.key}`, "POST", payload, "Created as a draft.") : await call(`/cms/${t.key}/${(editing as Item)._id}`, "PATCH", payload, "Saved."); if (ok) setEditing(null); };
  const cur = editing && editing !== "new" ? editing : null;
  return (
    <div className="space-y-6">
      <div><p className="max-w-2xl text-sm text-muted-foreground">{t.blurb}</p></div>
      {!editing && (<>
        <div className="flex flex-wrap items-center gap-2">
          <input aria-label="Search" placeholder="Search…" className={`${inputCls} max-w-xs`} value={q} onChange={(e) => setQ(e.target.value)} />
          {t.hasStatus && <select aria-label="Filter by status" className={`${inputCls} max-w-[10rem]`} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select>}
          {t.canCreate && <Button onClick={() => open("new")}>New {t.singular}</Button>}
        </div>
        <Note msg={act.msg} />
        {list.isLoading ? <Skeleton /> : list.isError ? <p role="alert" className="text-destructive">Could not load.</p> : list.data!.data.length === 0 ? <Empty>Nothing here yet.</Empty> : (
          <div className="overflow-x-auto rounded-lg border border-border"><table className="w-full text-left text-sm"><thead className="bg-muted/50 text-muted-foreground"><tr><th className="p-3">Title</th>{t.hasStatus && <th className="p-3">Status</th>}<th className="p-3">Updated</th><th className="p-3" /></tr></thead>
            <tbody>{list.data!.data.map((i) => <tr key={i._id} className="border-t border-border"><td className="p-3 font-medium">{i[t.titleField]}{i.visible === false && <span className="ml-2 text-xs text-muted-foreground">(hidden)</span>}</td>{t.hasStatus && <td className="p-3"><span className={badgeClass(i.status === "published" ? "qualified" : i.status === "archived" ? "lost" : "nurture")}>{pretty(i.status)}</span>{i.status === "published" && i.publishedAt && new Date(i.publishedAt) > new Date() && <span className="ml-1 text-xs text-muted-foreground">scheduled {fmtDate(i.publishedAt)}</span>}</td>}<td className="p-3">{fmtDate(i.updatedAt)}</td><td className="p-3 text-right"><button className="text-accent underline" onClick={() => open(i)}>Edit</button></td></tr>)}</tbody></table></div>
        )}
      </>)}
      {editing && (
        <Card title={editing === "new" ? `New ${t.singular}` : `Edit ${t.singular}`} id="ed">
          <form className="space-y-4" onSubmit={save}>{t.fields.map((f) => <FieldInput key={f.name} f={f} v={form[f.name]} set={(x) => setForm({ ...form, [f.name]: x })} cats={cats.data?.data ?? []} />)}
            <div className="flex flex-wrap gap-2"><Button type="submit" disabled={act.busy}>{editing === "new" ? "Create draft" : "Save changes"}</Button><Button type="button" variant="outline" onClick={() => setEditing(null)}>Back to list</Button></div><Note msg={act.msg} /></form>
          {cur && t.hasStatus && (
            <div className="mt-6 space-y-3 border-t border-border pt-4"><h3 className="font-semibold">Publishing</h3><p className="text-sm text-muted-foreground">Status: <strong>{pretty(cur.status)}</strong>{cur.publishedAt ? ` · publish date ${fmtDate(cur.publishedAt)}` : ""}</p>
              <div className="flex flex-wrap items-end gap-2">
                <label className="text-sm font-medium">Publish date (optional, future = scheduled)<input type="date" className={`${inputCls} mt-1`} value={when} onChange={(e) => setWhen(e.target.value)} /></label>
                {cur.status !== "published" && <Button disabled={act.busy} onClick={() => call(`/cms/${t.key}/${cur._id}/status`, "POST", { status: "published", ...(when ? { publishedAt: new Date(when).toISOString() } : {}) }, when && new Date(when) > new Date() ? "Scheduled." : "Published.").then(() => setEditing(null))}>{when && new Date(when) > new Date() ? "Schedule" : "Publish"}</Button>}
                {cur.status === "published" && <Button variant="outline" disabled={act.busy} onClick={() => call(`/cms/${t.key}/${cur._id}/status`, "POST", { status: "archived" }, "Archived.").then(() => setEditing(null))}>Archive</Button>}
                {cur.status !== "draft" && <Button variant="outline" disabled={act.busy} onClick={() => call(`/cms/${t.key}/${cur._id}/status`, "POST", { status: "draft" }, "Moved to draft.").then(() => setEditing(null))}>Move to draft</Button>}
                {cur.status === "published" && t.publicPath && <Link className="text-sm text-accent underline" href={t.publicPath(cur)} target="_blank">View on site</Link>}
              </div></div>)}
          {cur && t.canDelete && cur.status !== "published" && <button className="mt-6 text-sm text-destructive underline" onClick={() => window.confirm(`Delete this ${t.singular}? This cannot be undone.`) && call(`/cms/${t.key}/${cur._id}`, "DELETE", undefined, "Deleted.").then((ok) => ok && setEditing(null))}>Delete {t.singular}</button>}
        </Card>
      )}
    </div>
  );
}
void toDateInput;
