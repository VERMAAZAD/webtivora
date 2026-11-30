import { Router } from "express";
import rateLimit from "express-rate-limit";
import { leadSubmissionSchema, leadCreateSchema, leadUpdateSchema, noteSchema, bulkStatusSchema, scoringRulesSchema, objectIdSchema } from "@webtivora/shared";
import { authenticate, requirePermission } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { ApiError } from "../utils/ApiError";
import * as c from "../controllers/leads.controller";

const publicLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: process.env.NODE_ENV === "test" ? 1000 : 10, standardHeaders: true, legacyHeaders: false, message: { success: false, error: { code: "RATE_LIMITED", message: "Too many submissions. Please try again later." } } });
export const leadsRouter = Router();

// Public: no auth. Protected by validation, honeypot, duplicate merge, rate limit and the Origin check.
leadsRouter.post("/public", publicLimiter, validate(leadSubmissionSchema), c.submitPublic);

leadsRouter.use(authenticate);
leadsRouter.param("id", (_req, _res, next, id) => (objectIdSchema.safeParse(id).success ? next() : next(ApiError.notFound("Lead not found"))));
leadsRouter.get("/", requirePermission("leads:read"), c.list);
leadsRouter.get("/board", requirePermission("leads:read"), c.board);
leadsRouter.get("/export.csv", requirePermission("leads:read"), c.exportCsv);
leadsRouter.get("/assignees", requirePermission("leads:read"), c.assignees);
leadsRouter.get("/scoring-rules", requirePermission("leads:read"), c.getScoringRules);
leadsRouter.put("/scoring-rules", requirePermission("settings:manage"), validate(scoringRulesSchema), c.putScoringRules);
leadsRouter.post("/bulk-status", requirePermission("leads:write"), validate(bulkStatusSchema), c.bulkStatus);
leadsRouter.post("/", requirePermission("leads:write"), validate(leadCreateSchema), c.create);
leadsRouter.get("/:id", requirePermission("leads:read"), c.detail);
leadsRouter.patch("/:id", requirePermission("leads:write"), validate(leadUpdateSchema), c.update);
leadsRouter.post("/:id/notes", requirePermission("leads:write"), validate(noteSchema), c.addNote);
leadsRouter.delete("/:id", requirePermission("leads:write"), c.remove);
