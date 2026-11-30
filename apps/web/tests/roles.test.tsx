import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { ROLES, type Role } from "@webtivora/shared";

const replace = vi.fn(); const apiMock = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, push: vi.fn() }), usePathname: () => "/admin" }));
vi.mock("@/lib/api", async (orig) => ({ ...(await orig<typeof import("@/lib/api")>()), api: (...a: unknown[]) => apiMock(...a), setCsrfToken: vi.fn() }));
import { AuthProvider, RequireAuth } from "@/lib/auth";
import { navFor } from "@/features/admin/nav";

const asUser = (role: Role | null) => (role ? apiMock.mockResolvedValue({ success: true, data: { csrfToken: "t", user: { id: "1", email: "u@x.com", name: "U", role, status: "active", emailVerified: true } } }) : apiMock.mockImplementation(async () => { throw new Error("401"); }));
const page = (staffOnly?: boolean) => render(<AuthProvider><RequireAuth staffOnly={staffOnly}><p>secret area</p></RequireAuth></AuthProvider>);
beforeEach(() => { replace.mockReset(); apiMock.mockReset(); });

describe("role-based route guards (UX layer; the API enforces the real rules)", () => {
  it("sends anonymous visitors to /login and never renders the content", async () => { asUser(null); page(true); await waitFor(() => expect(replace).toHaveBeenCalledWith("/login")); expect(screen.queryByText("secret area")).toBeNull(); });
  it("lets staff into the admin area", async () => { asUser("manager"); page(true); expect(await screen.findByText("secret area")).toBeInTheDocument(); expect(replace).not.toHaveBeenCalled(); });
  it("bounces a client out of the admin area to their portal", async () => { asUser("client"); page(true); await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard")); expect(screen.queryByText("secret area")).toBeNull(); });
  it("bounces staff out of the client portal to the admin area", async () => { asUser("admin"); page(false); await waitFor(() => expect(replace).toHaveBeenCalledWith("/admin")); expect(screen.queryByText("secret area")).toBeNull(); });
  it("lets a client into the portal", async () => { asUser("client"); page(false); expect(await screen.findByText("secret area")).toBeInTheDocument(); });
});
describe("role-based navigation", () => {
  const labels = (r: Role) => navFor(r).map((n) => n.label);
  it("super admin and admin see everything", () => { for (const r of ["super_admin", "admin"] as Role[]) { expect(labels(r)).toEqual(expect.arrayContaining(["Leads", "Invoices", "Payments", "Website content", "Settings", "Audit log"])); } });
  it("a manager has no website content, settings or audit log", () => { const l = labels("manager"); expect(l).toEqual(expect.arrayContaining(["Leads", "Clients", "Projects", "Invoices"])); for (const hidden of ["Website content", "Settings", "Audit log"]) expect(l).not.toContain(hidden); });
  it("an SEO specialist has no finance or audit log", () => { const l = labels("seo_specialist"); expect(l).toEqual(expect.arrayContaining(["SEO Audits", "Projects", "Website content"])); for (const hidden of ["Invoices", "Payments", "Audit log"]) expect(l).not.toContain(hidden); });
  it("a client account gets no staff navigation at all", () => { expect(labels("client")).toEqual(["Overview"]); });
  it("every role resolves to a defined list", () => { for (const r of ROLES) expect(navFor(r).length).toBeGreaterThan(0); });
});
