"use client";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CURRENCIES, hasPermission } from "@webtivora/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Wrapped } from "@/lib/leads";
import { Button } from "@/components/ui/button";
import { Card, Note, Skeleton, inputCls, useAction } from "@/lib/ui";

type S = { businessName: string; contactEmail: string; phone: string; socialLinks: { label: string; url: string }[]; defaultCurrency: string; timezone: string; seoTitleSuffix: string; seoDefaultDescription: string };
export default function Settings() {
  const { user } = useAuth(); const qc = useQueryClient(); const canEdit = !!user && hasPermission(user.role, "settings:manage"); const act = useAction(() => qc.invalidateQueries({ queryKey: ["site-settings"] }));
  const q = useQuery({ queryKey: ["site-settings"], queryFn: () => api<Wrapped<S>>("/settings/site") }); const [f, setF] = useState<S | null>(null);
  useEffect(() => { if (q.data && !f) setF(q.data.data); }, [q.data, f]);
  if (q.isLoading || !f) return <Skeleton />; if (q.isError) return <p role="alert" className="text-destructive">Could not load settings.</p>;
  const set = (p: Partial<S>) => setF({ ...f, ...p });
  return (
    <div className="max-w-2xl space-y-6"><h1 className="text-3xl font-semibold">Site settings</h1>{!canEdit && <p className="text-sm text-muted-foreground">You can view these settings. Only administrators can change them.</p>}
      <form onSubmit={(e) => { e.preventDefault(); act.run(() => api("/settings/site", { method: "PUT", body: JSON.stringify({ businessName: f.businessName, contactEmail: f.contactEmail, phone: f.phone, socialLinks: f.socialLinks, defaultCurrency: f.defaultCurrency, timezone: f.timezone, seoTitleSuffix: f.seoTitleSuffix, seoDefaultDescription: f.seoDefaultDescription }) }), "Settings saved."); }} className="space-y-6">
        <Card title="Business profile" id="bp"><fieldset disabled={!canEdit} className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium">Business name<input required className={`${inputCls} mt-1`} value={f.businessName} onChange={(e) => set({ businessName: e.target.value })} /></label>
          <label className="text-sm font-medium">Contact email (shown in the site footer)<input type="email" className={`${inputCls} mt-1`} value={f.contactEmail} onChange={(e) => set({ contactEmail: e.target.value })} /></label>
          <label className="text-sm font-medium">Phone<input className={`${inputCls} mt-1`} value={f.phone} onChange={(e) => set({ phone: e.target.value })} /></label>
          <label className="text-sm font-medium">Default display currency (pricing page)<select className={`${inputCls} mt-1`} value={f.defaultCurrency} onChange={(e) => set({ defaultCurrency: e.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="text-sm font-medium">Timezone (stored; reports currently use UTC)<input className={`${inputCls} mt-1`} value={f.timezone} onChange={(e) => set({ timezone: e.target.value })} /></label></fieldset></Card>
        <Card title="Social links" id="sl"><fieldset disabled={!canEdit} className="space-y-2">{f.socialLinks.map((l, n) => <div key={n} className="grid gap-2 sm:grid-cols-[10rem_1fr_auto]"><input aria-label="Label" placeholder="LinkedIn" className={inputCls} value={l.label} onChange={(e) => set({ socialLinks: f.socialLinks.map((x, k) => (k === n ? { ...x, label: e.target.value } : x)) })} /><input aria-label="URL" placeholder="https://…" className={inputCls} value={l.url} onChange={(e) => set({ socialLinks: f.socialLinks.map((x, k) => (k === n ? { ...x, url: e.target.value } : x)) })} /><button type="button" className="text-xs text-destructive underline" onClick={() => set({ socialLinks: f.socialLinks.filter((_, k) => k !== n) })}>Remove</button></div>)}<button type="button" className="text-sm text-accent underline" onClick={() => set({ socialLinks: [...f.socialLinks, { label: "", url: "" }] })}>Add link</button></fieldset></Card>
        <Card title="SEO defaults" id="sd"><fieldset disabled={!canEdit} className="space-y-3"><label className="block text-sm font-medium">Default meta description<textarea rows={2} maxLength={170} className={`${inputCls} mt-1`} value={f.seoDefaultDescription} onChange={(e) => set({ seoDefaultDescription: e.target.value })} /></label><label className="block text-sm font-medium">Title suffix<input maxLength={40} className={`${inputCls} mt-1`} value={f.seoTitleSuffix} onChange={(e) => set({ seoTitleSuffix: e.target.value })} /></label></fieldset></Card>
        {canEdit && <div><Button type="submit" disabled={act.busy}>Save settings</Button><Note msg={act.msg} /></div>}
      </form></div>
  );
}
