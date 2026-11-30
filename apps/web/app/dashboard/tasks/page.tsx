"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { TASK_STATUSES } from "@webtivora/shared";
import { api } from "@/lib/api";
import { badgeClass, fmtDate, pretty } from "@/lib/leads";
import { Empty, Skeleton, inputCls } from "@/lib/ui";

type T = { _id: string; title: string; status: string; dueDate?: string; project?: { name: string } };
export default function Tasks() {
  const [status, setStatus] = useState(""); const q = useQuery({ queryKey: ["portal-tasks", status], queryFn: () => api<{ data: T[] }>(`/portal/tasks${status ? `?status=${status}` : ""}`) });
  return (
    <div className="space-y-6"><h1 className="text-3xl font-semibold">My tasks</h1>
      <select aria-label="Filter by status" className={`${inputCls} max-w-xs`} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{TASK_STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select>
      {q.isLoading ? <Skeleton /> : q.isError ? <p role="alert" className="text-destructive">Could not load tasks.</p> : q.data!.data.length === 0 ? <Empty>No tasks to show.</Empty> : (
        <div className="overflow-x-auto rounded-lg border border-border"><table className="w-full text-left text-sm"><thead className="bg-muted/50 text-muted-foreground"><tr><th className="p-3">Task</th><th className="p-3">Project</th><th className="p-3">Status</th><th className="p-3">Due</th></tr></thead><tbody>{q.data!.data.map((t) => <tr key={t._id} className="border-t border-border"><td className="p-3">{t.title}</td><td className="p-3">{t.project?.name}</td><td className="p-3"><span className={badgeClass(t.status === "done" ? "won" : t.status === "in_progress" ? "contacted" : "new")}>{pretty(t.status)}</span></td><td className="p-3">{fmtDate(t.dueDate)}</td></tr>)}</tbody></table></div>
      )}
    </div>
  );
}
