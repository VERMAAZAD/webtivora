"use client";
import Link from "next/link";
import { hasPermission } from "@webtivora/shared";
import { useAuth } from "@/lib/auth";
import { DashboardView } from "@/features/admin/dashboard";

export default function Admin() {
  const { user } = useAuth();
  if (user && !hasPermission(user.role, "analytics:read")) {
    return <div className="max-w-xl"><h1 className="text-3xl font-semibold">Welcome, {user.name}</h1><p className="mt-3 text-muted-foreground">Business analytics are available to managers and administrators. You can work with <Link className="text-accent underline" href="/admin/leads">leads</Link> here.</p></div>;
  }
  return <DashboardView />;
}
