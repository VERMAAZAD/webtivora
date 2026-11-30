import { Router } from "express";
import * as S from "@webtivora/shared";
import { authenticate, requirePermission as can } from "../middleware/auth";
import { validate as v } from "../middleware/validate";
import { validateIds } from "../middleware/params";
import * as clients from "../controllers/clients.controller";
import * as pr from "../controllers/projects.controller";
import * as inbox from "../controllers/inbox.controller";
import * as seo from "../controllers/seo.controller";
import * as inv from "../controllers/invoices.controller";

export const clientsRouter = Router(); validateIds(clientsRouter, "id", "leadId");
clientsRouter.use(authenticate);
clientsRouter.get("/", can("clients:read"), clients.list);
clientsRouter.post("/", can("clients:write"), v(S.clientCreateSchema), clients.create);
clientsRouter.post("/from-lead/:leadId", can("clients:write", "leads:write"), v(S.convertLeadSchema), clients.convertLead);
clientsRouter.get("/:id", can("clients:read"), clients.detail);
clientsRouter.patch("/:id", can("clients:write"), v(S.clientUpdateSchema), clients.update);
clientsRouter.post("/:id/invite", can("clients:write"), v(S.inviteClientUserSchema), clients.invite);

export const projectsRouter = Router(); validateIds(projectsRouter, "id", "mid");
projectsRouter.use(authenticate);
projectsRouter.get("/", can("projects:read"), pr.list);
projectsRouter.post("/", can("projects:write"), v(S.projectCreateSchema), pr.create);
projectsRouter.get("/:id", can("projects:read"), pr.detail);
projectsRouter.patch("/:id", can("projects:write"), v(S.projectUpdateSchema), pr.update);
projectsRouter.delete("/:id", can("projects:write"), pr.remove);
projectsRouter.post("/:id/milestones", can("projects:write"), v(S.milestoneSchema), pr.addMilestone);
projectsRouter.patch("/:id/milestones/:mid", can("projects:write"), v(S.milestoneUpdateSchema), pr.updateMilestone);
projectsRouter.delete("/:id/milestones/:mid", can("projects:write"), pr.removeMilestone);
projectsRouter.post("/:id/updates", can("projects:write"), v(S.projectUpdatePostSchema), pr.postUpdate);

export const tasksRouter = Router(); validateIds(tasksRouter, "id");
tasksRouter.use(authenticate);
tasksRouter.get("/", can("tasks:read"), pr.listTasks);
tasksRouter.post("/", can("tasks:write"), v(S.taskCreateSchema), pr.createTask);
tasksRouter.patch("/:id", can("tasks:write"), v(S.taskUpdateSchema), pr.updateTask);
tasksRouter.delete("/:id", can("tasks:write"), pr.removeTask);

export const conversationsRouter = Router(); validateIds(conversationsRouter, "id");
conversationsRouter.use(authenticate, can("messages:manage"));
conversationsRouter.get("/", inbox.listConversations);
conversationsRouter.post("/", v(S.staffConversationCreateSchema), inbox.createConversation);
conversationsRouter.get("/:id", inbox.getConversation);
conversationsRouter.post("/:id/messages", v(S.messageSchema), inbox.postMessage);

export const ticketsRouter = Router(); validateIds(ticketsRouter, "id");
ticketsRouter.use(authenticate, can("support:manage"));
ticketsRouter.get("/", inbox.listTickets);
ticketsRouter.get("/:id", inbox.getTicket);
ticketsRouter.patch("/:id", v(S.ticketUpdateSchema), inbox.updateTicket);
ticketsRouter.post("/:id/replies", v(S.ticketReplySchema), inbox.replyTicket);

export const seoRouter = Router(); validateIds(seoRouter, "id", "iid");
seoRouter.use(authenticate);
seoRouter.get("/", can("seo:read"), seo.list);
seoRouter.post("/", can("seo:write"), v(S.auditCreateSchema), seo.create);
seoRouter.get("/:id", can("seo:read"), seo.detail);
seoRouter.get("/:id/report.pdf", can("seo:read"), seo.pdf);
seoRouter.patch("/:id", can("seo:write"), v(S.auditUpdateSchema), seo.update);
seoRouter.delete("/:id", can("seo:write"), seo.remove);
seoRouter.post("/:id/publish", can("seo:write"), seo.publish);
seoRouter.post("/:id/unpublish", can("seo:write"), seo.unpublish);
seoRouter.post("/:id/issues/visibility", can("seo:write"), v(S.visibilitySchema), seo.setVisibility);
seoRouter.post("/:id/issues", can("seo:write"), v(S.issueCreateSchema), seo.addIssue);
seoRouter.patch("/:id/issues/:iid", can("seo:write"), v(S.issueUpdateSchema), seo.updateIssue);
seoRouter.delete("/:id/issues/:iid", can("seo:write"), seo.removeIssue);

export const invoicesRouter = Router(); validateIds(invoicesRouter, "id");
invoicesRouter.use(authenticate);
invoicesRouter.get("/", can("invoices:read"), inv.list);
invoicesRouter.post("/", can("invoices:write"), v(S.invoiceCreateSchema), inv.create);
invoicesRouter.get("/:id", can("invoices:read"), inv.detail);
invoicesRouter.get("/:id/pdf", can("invoices:read"), inv.pdf);
invoicesRouter.patch("/:id", can("invoices:write"), v(S.invoiceUpdateSchema), inv.update);
invoicesRouter.delete("/:id", can("invoices:write"), inv.remove);
invoicesRouter.post("/:id/issue", can("invoices:write"), inv.issue);
invoicesRouter.post("/:id/cancel", can("invoices:write"), inv.cancel);
invoicesRouter.post("/:id/email", can("invoices:write"), v(S.emailInvoiceSchema), inv.email);
invoicesRouter.post("/:id/payments", can("payments:write"), v(S.paymentCreateSchema), inv.addPayment);

export const paymentsRouter = Router(); validateIds(paymentsRouter, "id");
paymentsRouter.use(authenticate);
paymentsRouter.get("/", can("payments:read"), inv.listPayments);
paymentsRouter.patch("/:id", can("payments:write"), v(S.paymentUpdateSchema), inv.updatePayment);
