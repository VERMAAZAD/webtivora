"use client";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";

// Minimal authenticated shell; the full dashboards arrive in Phases 5 and 6.
export function AppShell({ title, children }: { title: string; children: React.ReactNode }) {
  const { user, logout } = useAuth(); const router = useRouter();
  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b border-border px-6 py-3">
        <span className="font-semibold" style={{ fontFamily: "var(--font-display)" }}>Webtivora · {title}</span>
        <div className="flex items-center gap-3 text-sm"><span className="text-muted-foreground">{user?.name} ({user?.role.replace("_", " ")})</span>
          <Button variant="outline" onClick={async () => { await logout(); router.replace("/login"); }}>Sign out</Button></div>
      </header>
      <main className="mx-auto max-w-4xl px-6 py-10">{children}</main>
    </div>
  );
}
