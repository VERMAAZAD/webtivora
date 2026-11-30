"use client";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { CollectionAdmin } from "@/features/admin/collection-admin";
import { CMS_TYPES, getType } from "@/features/admin/cms-config";
import { useAuth } from "@/lib/auth";
import { hasPermission } from "@webtivora/shared";

export default function ContentType() {
  const { type } = useParams<{ type: string }>(); const t = getType(type); const { user } = useAuth(); if (!t) notFound();
  if (user && !hasPermission(user.role, "content:write")) return <p className="text-muted-foreground">You do not have access to website content.</p>;
  return (
    <div className="space-y-4">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground"><Link href="/admin/content" className="hover:text-foreground">Content</Link> / {t.label}</nav>
      <div className="flex flex-wrap gap-2" role="tablist">{CMS_TYPES.map((x) => <Link key={x.key} href={`/admin/content/${x.key}`} aria-current={x.key === t.key ? "page" : undefined} className={`rounded-md border px-3 py-1 text-sm ${x.key === t.key ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted"}`}>{x.label}</Link>)}</div>
      <h1 className="text-3xl font-semibold">{t.label}</h1>
      <CollectionAdmin key={t.key} type={t} />
    </div>
  );
}
