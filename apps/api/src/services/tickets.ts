import { randomBytes } from "node:crypto";
import { SupportTicket } from "../models/SupportTicket";
const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export async function newTicketReference() {
  for (let i = 0; i < 5; i++) { const r = `TK-${new Date().getFullYear()}-${Array.from(randomBytes(5), (b) => A[b % A.length]).join("")}`; if (!(await SupportTicket.exists({ reference: r }))) return r; }
  throw new Error("Could not generate ticket reference");
}
