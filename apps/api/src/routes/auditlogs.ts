import { Router } from "express";
import { authenticate, requirePermission } from "../middleware/auth";
import * as c from "../controllers/auditlogs.controller";
export const auditLogsRouter = Router();
auditLogsRouter.use(authenticate, requirePermission("audit:read")); // super admin and admin only
auditLogsRouter.get("/", c.list);
