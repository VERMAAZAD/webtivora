import { Router } from "express";
import { authenticate } from "../middleware/auth";
import { validateIds } from "../middleware/params";
import * as n from "../controllers/notifications.controller";
export const notificationsRouter = Router(); validateIds(notificationsRouter, "id");
notificationsRouter.use(authenticate);
notificationsRouter.get("/", n.list);
notificationsRouter.post("/read-all", n.markAllRead);
notificationsRouter.post("/:id/read", n.markRead);
