import Link from "next/link";
import { CMS_TYPES } from "@/features/admin/cms-config";
export default function ContentIndex() {
  return (
    <div className="space-y-6"><h1 className="text-3xl font-semibold">Website content</h1><p className="max-w-2xl text-sm text-muted-foreground">Edit the public website without touching code. Changes appear on the live site within about a minute.</p>
      <ul className="grid gap-4 sm:grid-cols-2">{CMS_TYPES.map((t) => <li key={t.key}><Link href={`/admin/content/${t.key}`} className="block rounded-lg border border-border p-5 hover:border-accent"><h2 className="font-semibold">{t.label}</h2><p className="mt-1 text-sm text-muted-foreground">{t.blurb}</p></Link></li>)}
        <li><Link href="/admin/settings" className="block rounded-lg border border-border p-5 hover:border-accent"><h2 className="font-semibold">Site settings</h2><p className="mt-1 text-sm text-muted-foreground">Business profile, contact details, social links, default currency and SEO defaults.</p></Link></li></ul></div>
  );
}
