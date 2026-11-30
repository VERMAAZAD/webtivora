import { Notification } from "../models/Notification";
import { User } from "../models/User";

type Id = unknown; // Mongoose's inferred ObjectId types are awkward; ids are always stringified here
export async function notify(userIds: Id[], n: { type: string; title: string; body?: string; link?: string }, exclude?: Id) {
  const ids = [...new Set(userIds.map(String))].filter((id) => id !== String(exclude ?? ""));
  if (!ids.length) return;
  try { await Notification.insertMany(ids.map((user) => ({ user, ...n }))); } catch (e) { console.error("notify failed", e); } // never break the request
}
export const clientUserIds = async (client: Id) => (await User.find({ client: client as never, role: "client", status: "active" }).select("_id")).map((u) => u._id);
// Staff who triage client activity.
export const staffRecipients = async () => (await User.find({ role: { $in: ["super_admin", "admin", "manager"] }, status: "active" }).select("_id")).map((u) => u._id);
