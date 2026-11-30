import { Briefcase, Building2, CreditCard, FileEdit, Inbox, KanbanSquare, LayoutDashboard, Receipt, ScrollText, SearchCheck, Settings, Users, type LucideIcon } from "lucide-react";
import { hasPermission, type Permission, type Role } from "@webtivora/shared";

export type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean; perm?: Permission };
export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/leads", label: "Leads", icon: Users, perm: "leads:read" },
  { href: "/admin/pipeline", label: "CRM Pipeline", icon: KanbanSquare, perm: "leads:read" },
  { href: "/admin/clients", label: "Clients", icon: Building2, perm: "clients:read" },
  { href: "/admin/projects", label: "Projects", icon: Briefcase, perm: "projects:read" },
  { href: "/admin/seo", label: "SEO Audits", icon: SearchCheck, perm: "seo:read" },
  { href: "/admin/invoices", label: "Invoices", icon: Receipt, perm: "invoices:read" },
  { href: "/admin/payments", label: "Payments", icon: CreditCard, perm: "payments:read" },
  { href: "/admin/inbox", label: "Inbox", icon: Inbox, perm: "messages:manage" },
  { href: "/admin/content", label: "Website content", icon: FileEdit, perm: "content:write" },
  { href: "/admin/settings", label: "Settings", icon: Settings, perm: "content:write" },
  { href: "/admin/audit-logs", label: "Audit log", icon: ScrollText, perm: "audit:read" },
];
/** Role-based navigation: a link is shown only if the role has the permission the page needs. (The API enforces this independently.) */
export const navFor = (role: Role) => ADMIN_NAV.filter((n) => !n.perm || hasPermission(role, n.perm));
