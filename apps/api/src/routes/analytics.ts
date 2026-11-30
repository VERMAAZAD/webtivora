import { Router } from "express";
import { authenticate, requirePermission } from "../middleware/auth";
import * as c from "../controllers/analytics.controller";
import { business } from "../controllers/business-analytics.controller";

export const analyticsRouter = Router();
analyticsRouter.use(authenticate, requirePermission("analytics:read"));
analyticsRouter.get("/dashboard", c.get);
analyticsRouter.get("/export.csv", c.exportCsv);
analyticsRouter.get("/business", business);
