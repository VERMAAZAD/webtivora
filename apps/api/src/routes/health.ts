import { Router } from "express";
import mongoose from "mongoose";
import type { HealthResponse } from "@webtivora/shared";

const states: Record<number, HealthResponse["data"]["database"]> = { 0: "disconnected", 1: "connected", 2: "connecting", 3: "disconnecting" };
export const healthRouter = Router();

// /health: overall status including the database (503 when degraded).
healthRouter.get("/", (_req, res) => {
  const database = states[mongoose.connection.readyState] ?? "disconnected";
  const body: HealthResponse = { success: true, data: { status: database === "connected" ? "ok" : "degraded", service: "webtivora-api", version: "0.1.0", database, uptimeSeconds: Math.round(process.uptime()), timestamp: new Date().toISOString() } };
  res.status(database === "connected" ? 200 : 503).json(body);
});
// Liveness: the process is up and the event loop responds. Never touches the database (so a DB blip does not restart the container).
export const liveRouter = Router(); liveRouter.get("/", (_req, res) => res.json({ success: true, data: { status: "live" } }));
// Readiness: can this instance serve traffic? Actively pings MongoDB.
export const readyRouter = Router();
readyRouter.get("/", async (_req, res) => {
  try { await mongoose.connection.db!.admin().ping(); res.json({ success: true, data: { status: "ready" } }); }
  catch { res.status(503).json({ success: false, error: { code: "NOT_READY", message: "Database is not reachable" } }); }
});
