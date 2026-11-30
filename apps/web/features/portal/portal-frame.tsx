"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Briefcase, CheckSquare, FileText, Receipt, LayoutDashboard, LifeBuoy, MessageSquare, Settings } from "lucide-react";
import { api, ApiRequestError } from "@/lib/api";
import { RequireAuth, useAuth } from "@/lib/auth";
import { NotificationBell } from "@/components/notification-bell";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const links = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true }, { href: "/dashboard/projects", label: "My projects", icon: Briefcase },
  { href: "/dashboard/tasks", label: "My tasks", icon: CheckSquare }, { href: "/dashboard/reports", label: "SEO reports", icon: FileText }, { href: "/dashboard/invoices", label: "Invoices", icon: Receipt }, { href: "/dashboard/messages", label: "Messages", icon: MessageSquare },
  { href: "/dashboard/support", label: "Support", icon: LifeBuoy }, { href: "/dashboard/settings", label: "Settings", icon: Settings },
];
export type Overview = { activeProjects: number; completedProjects: number; averageCompletion: number; pendingTasks: number; completedTasks: number; openTickets: number; unreadMessages: number; recentUpdates: { _id: string; body: string; createdAt: string; project?: { name: string } }[]; openSeoIssues: number; outstandingInvoices: { currency: string; amountMinor: number }[]; overdueInvoices: number; latestReports: { _id: string; title: string; publishedAt: string }[] };

function Gate({ children }: { children: React.ReactNode }) {
  const q = useQuery({ queryKey: ["portal-overview"], queryFn: () => api<{ data: Overview }>("/portal/overview"), retry: false, refetchInterval: 60_000 });
  const e = q.error as ApiRequestError | null;
  if (e && (e.code === "NO_COMPANY" || e.code === "COMPANY_INACTIVE")) return <div className="max-w-lg rounded-lg border border-border p-6"><h1 className="text-2xl font-semibold">Account not ready</h1><p className="mt-2 text-muted-foreground">{e.message}</p></div>;
  return <>{children}</>;
}
export function PortalFrame({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth(); const router = useRouter(); const path = usePathname();
  return (
    <RequireAuth>
      <div className="min-h-screen">
        <header className="border-b border-border">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3"><span className="font-semibold" style={{ fontFamily: "var(--font-display)" }}>Webtivora · Client portal</span>
            <div className="flex items-center gap-3 text-sm"><NotificationBell /><span className="hidden text-muted-foreground sm:inline">{user?.name}</span><Button variant="outline" onClick={async () => { await logout(); router.replace("/login"); }}>Sign out</Button></div></div>
          <nav aria-label="Portal" className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-6">{links.map(({ href, label, icon: Icon, exact }) => { const active = exact ? path === href : path.startsWith(href); return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn("flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2 text-sm", active ? "border-accent font-medium" : "border-transparent text-muted-foreground hover:text-foreground")}><Icon size={16} aria-hidden />{label}</Link>; })}</nav>
        </header>
        <main className="mx-auto max-w-6xl px-6 py-8"><Gate>{children}</Gate></main>
      </div>
    </RequireAuth>
  );
}
