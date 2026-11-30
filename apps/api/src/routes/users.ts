import { Router } from "express";
import { inviteUserSchema, updateUserSchema } from "@webtivora/shared";
import { authenticate, requirePermission } from "../middleware/auth";
import { validate } from "../middleware/validate";
import * as c from "../controllers/users.controller";

export const usersRouter = Router();
usersRouter.use(authenticate);
usersRouter.get("/", requirePermission("users:read"), c.list);
usersRouter.post("/invite", requirePermission("users:manage"), validate(inviteUserSchema), c.invite);
usersRouter.patch("/:id", requirePermission("users:manage"), validate(updateUserSchema), c.update);
