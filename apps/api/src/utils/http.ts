import type { Request } from "express";
import { z } from "zod";
export const ok = <T,>(data: T, meta?: object) => ({ success: true as const, data, ...(meta ? { meta } : {}) });
const pageQ = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(25) });
export const paging = (req: Request) => pageQ.parse(req.query);
export const meta = (p: { page: number; limit: number }, total: number) => ({ ...p, total, pages: Math.ceil(total / p.limit) });
export const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const toDate = (v: string | null | undefined) => (v ? new Date(v) : undefined);
