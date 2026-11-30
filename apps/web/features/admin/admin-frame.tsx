"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Menu } from "lucide-react";
import { navFor } from "@/features/admin/nav";
import { NotificationBell } from "@/components/notification-bell";
import { RequireAuth, useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";


export function AdminFrame({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth(); const router = useRouter(); const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  return (
    <RequireAuth staffOnly>
      <div className="flex min-h-screen">
        <aside aria-label="Admin navigation" className={cn("shrink-0 border-r border-border bg-muted/30 p-3 transition-all", collapsed ? "w-16" : "w-56")}>
          <p className={cn("mb-6 px-2 pt-2 font-semibold", collapsed && "sr-only")} style={{ fontFamily: "var(--font-display)" }}>Webtivora</p>
          <nav className="space-y-1">
            {(user ? navFor(user.role) : []).map(({ href, label, icon: Icon, exact }) => {
              const active = exact ? path === href : path.startsWith(href);
              return (
                <Link key={href} href={href} aria-current={active ? "page" : undefined} title={label}
                  className={cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm", active ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
                  <Icon size={18} aria-hidden /><span className={cn(collapsed && "sr-only")}>{label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between border-b border-border px-4 py-2">
            <button aria-label="Toggle sidebar" aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)} className="rounded p-2 hover:bg-muted"><Menu size={18} /></button>
            <div className="flex items-center gap-3 text-sm">
              <NotificationBell />
              <span className="hidden text-muted-foreground sm:inline">{user?.name} · {user?.role.replace("_", " ")}</span>
              <Button variant="outline" onClick={async () => { await logout(); router.replace("/login"); }}>Sign out</Button>
            </div>
          </header>
          <main className="min-w-0 flex-1 p-6">{children}</main>
        </div>
      </div>
    </RequireAuth>
  );
}
