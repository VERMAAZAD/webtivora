import { describe, it, expect, beforeAll, afterAll } from "vitest";
import mongoose, { Types, type Model } from "mongoose";
import { startDb, stopDb } from "./helpers";
import { Lead } from "../src/models/Lead"; import { LeadActivity } from "../src/models/LeadActivity"; import { Notification } from "../src/models/Notification"; import { Message } from "../src/models/Message"; import { Conversation } from "../src/models/Conversation";
import { SupportTicket } from "../src/models/SupportTicket"; import { Project } from "../src/models/Project"; import { Task } from "../src/models/Task"; import { SEOAudit } from "../src/models/SEOAudit"; import { SEOIssue } from "../src/models/SEOIssue";
import { Invoice } from "../src/models/Invoice"; import { Payment } from "../src/models/Payment"; import { ActivityLog } from "../src/models/ActivityLog"; import { BlogPost } from "../src/models/cms"; import { RefreshSession } from "../src/models/RefreshSession"; import { User } from "../src/models/User"; import { Milestone } from "../src/models/Milestone"; import { ProjectUpdate } from "../src/models/ProjectUpdate";

// Index audit: every query below is a real query from a controller. A COLLSCAN would get slower as the business grows.
// `unboundedSort`: a list that can grow large and is sorted, so it must be served in index order (no blocking in-memory SORT).
const id = new Types.ObjectId(), now = new Date(), past = new Date(Date.now() - 864e5);
type Q = { m: Model<any>; name: string; f: Record<string, any>; sort?: Record<string, 1 | -1>; unboundedSort?: boolean };
const queries: Q[] = [
  { m: Lead, name: "lead list (newest first)", f: { deletedAt: null }, sort: { createdAt: -1 }, unboundedSort: true },
  { m: Lead, name: "lead by status", f: { deletedAt: null, status: "new" }, sort: { createdAt: -1 }, unboundedSort: true },
  { m: Lead, name: "lead by assignee", f: { deletedAt: null, assignedTo: id }, sort: { createdAt: -1 } },
  { m: Lead, name: "lead by service", f: { deletedAt: null, service: "local-seo" }, sort: { createdAt: -1 } },
  { m: Lead, name: "lead duplicate check by email", f: { email: "a@b.com", deletedAt: null } },
  { m: Lead, name: "lead follow-ups due", f: { deletedAt: null, followUpAt: { $lte: now }, status: { $nin: ["won", "lost"] } } },
  { m: Lead, name: "lead analytics date range", f: { deletedAt: null, createdAt: { $gte: past, $lte: now } } },
  { m: Lead, name: "lead by reference", f: { reference: "WV-1" } },
  { m: LeadActivity, name: "lead activity timeline", f: { lead: id }, sort: { createdAt: -1 } },
  { m: Notification, name: "notification bell", f: { user: id }, sort: { createdAt: -1 } },
  { m: Notification, name: "unread count", f: { user: id, readAt: null } },
  { m: Message, name: "message thread", f: { conversation: id }, sort: { createdAt: 1 } },
  { m: Message, name: "unread messages", f: { conversation: { $in: [id] }, senderRole: "staff", readAt: null } },
  { m: Conversation, name: "client conversations", f: { client: id }, sort: { lastMessageAt: -1 } },
  { m: Conversation, name: "staff inbox (all)", f: {}, sort: { lastMessageAt: -1 }, unboundedSort: true },
  { m: SupportTicket, name: "client tickets", f: { client: id }, sort: { updatedAt: -1 } },
  { m: SupportTicket, name: "staff tickets by status", f: { status: "open" }, sort: { updatedAt: -1 }, unboundedSort: true },
  { m: SupportTicket, name: "staff tickets (all)", f: {}, sort: { updatedAt: -1 }, unboundedSort: true },
  { m: Project, name: "client projects", f: { client: id, deletedAt: null } },
  { m: Project, name: "project list", f: { deletedAt: null }, sort: { createdAt: -1 }, unboundedSort: true },
  { m: Project, name: "project by status", f: { deletedAt: null, status: "in_progress" }, sort: { createdAt: -1 } },
  { m: Milestone, name: "project milestones", f: { project: id } },
  { m: ProjectUpdate, name: "project updates", f: { project: id, clientVisible: true }, sort: { createdAt: -1 } },
  { m: Task, name: "project tasks", f: { project: id } },
  { m: Task, name: "tasks by assignee", f: { assignee: id } },
  { m: Task, name: "client-visible tasks", f: { project: { $in: [id] }, clientVisible: true, status: { $ne: "done" } } },
  { m: SEOAudit, name: "client published audits", f: { client: id, status: "published", deletedAt: null }, sort: { publishedAt: -1 } },
  { m: SEOAudit, name: "audit list", f: { deletedAt: null }, sort: { createdAt: -1 }, unboundedSort: true },
  { m: SEOIssue, name: "audit issues", f: { audit: id, clientVisible: true } },
  { m: Invoice, name: "client invoices", f: { client: id, state: { $ne: "draft" }, deletedAt: null }, sort: { issueDate: -1 } },
  { m: Invoice, name: "invoice list", f: { deletedAt: null }, sort: { createdAt: -1 }, unboundedSort: true },
  { m: Invoice, name: "invoices issued in range (analytics)", f: { state: "issued", deletedAt: null, issueDate: { $gte: past, $lte: now } } },
  { m: Invoice, name: "all open issued invoices", f: { state: "issued", deletedAt: null } },
  { m: Invoice, name: "invoice by number", f: { number: "INV-2026-0001" } },
  { m: Payment, name: "invoice payments", f: { invoice: id }, sort: { paymentDate: -1 } },
  { m: Payment, name: "payment list", f: {}, sort: { paymentDate: -1 }, unboundedSort: true },
  { m: Payment, name: "collected in range (analytics)", f: { status: "completed", paymentDate: { $gte: past, $lte: now } } },
  { m: ActivityLog, name: "audit log (newest first)", f: {}, sort: { createdAt: -1 }, unboundedSort: true },
  { m: ActivityLog, name: "audit log by action", f: { action: "invoice.issued" }, sort: { createdAt: -1 } },
  { m: ActivityLog, name: "audit log by actor", f: { actor: id }, sort: { createdAt: -1 } },
  { m: BlogPost, name: "public blog list", f: { status: "published", publishedAt: { $lte: now } }, sort: { publishedAt: -1 }, unboundedSort: true },
  { m: BlogPost, name: "public blog by tag", f: { status: "published", publishedAt: { $lte: now }, tags: "seo" }, sort: { publishedAt: -1 } },
  { m: BlogPost, name: "blog by slug", f: { slug: "x", status: "published" } },
  { m: RefreshSession, name: "refresh token lookup", f: { tokenHash: "abc" } },
  { m: RefreshSession, name: "live session check", f: { family: "f", revokedAt: null, expiresAt: { $gt: now } } },
  { m: RefreshSession, name: "user sessions", f: { user: id, revokedAt: null } },
  { m: User, name: "login by email", f: { email: "a@b.com" } },
  { m: User, name: "company users", f: { client: id, role: "client", status: "active" } },
  { m: User, name: "admin recipients", f: { role: { $in: ["admin"] }, status: "active" } },
];
beforeAll(async () => { await startDb(); await Promise.all([...new Set(queries.map((q) => q.m))].map((m) => m.syncIndexes())); });
afterAll(stopDb);

const stages = (plan: any): string[] => (plan ? [plan.stage, ...stages(plan.inputStage), ...(plan.inputStages ?? []).flatMap(stages), ...stages(plan.queryPlan)] : []);
describe("database indexes cover the real queries", () => {
  for (const q of queries) it(q.name, async () => {
    let c = q.m.find(q.f); if (q.sort) c = c.sort(q.sort); const ex: any = await c.explain("queryPlanner"); const s = stages(ex.queryPlanner.winningPlan);
    expect(s, `${q.m.modelName}: ${q.name} -> ${s.join(" > ")}`).not.toContain("COLLSCAN");
    if (q.unboundedSort) expect(s, `${q.m.modelName}: ${q.name} needs an index that provides the sort order`).not.toContain("SORT");
  });
});
void mongoose;
