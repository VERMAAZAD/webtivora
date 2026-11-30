import { Task } from "../models/Task";
import { Milestone } from "../models/Milestone";

/** Completion %: by tasks if any exist, else by milestones, else 0. A Completed project is 100. */
export async function progressMap(ids: unknown[], opts: { visibleTasksOnly?: boolean; statuses?: Record<string, unknown> } = {}) {
  const tf: Record<string, unknown> = { project: { $in: ids } } as Record<string, unknown>; if (opts.visibleTasksOnly) tf.clientVisible = true;
  const grp = (doneField: string, doneVal: string) => ({ $group: { _id: "$project", total: { $sum: 1 }, done: { $sum: { $cond: [{ $eq: [doneField, doneVal] }, 1, 0] } } } });
  const [t, m] = await Promise.all([Task.aggregate([{ $match: tf }, grp("$status", "done")]), Milestone.aggregate([{ $match: { project: { $in: ids } } }, grp("$status", "completed")])]);
  const out: Record<string, number> = {};
  for (const id of ids) {
    const k = String(id), a = t.find((x) => String(x._id) === k), b = m.find((x) => String(x._id) === k);
    out[k] = opts.statuses?.[k] === "completed" ? 100 : a?.total ? Math.round((a.done / a.total) * 100) : b?.total ? Math.round((b.done / b.total) * 100) : 0;
  }
  return out;
}
