"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { fmtDateTime } from "@/lib/leads";

type N = { _id: string; title: string; body?: string; link?: string; readAt?: string; createdAt: string };
export function NotificationBell() {
  const [open, setOpen] = useState(false); const router = useRouter(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["notifications"], queryFn: () => api<{ data: N[]; meta: { unreadCount: number } }>("/notifications?limit=10"), refetchInterval: 30_000 });
  const done = () => qc.invalidateQueries({ queryKey: ["notifications"] });
  const read = useMutation({ mutationFn: (id: string) => api(`/notifications/${id}/read`, { method: "POST" }), onSuccess: done });
  const all = useMutation({ mutationFn: () => api("/notifications/read-all", { method: "POST" }), onSuccess: done });
  const unread = q.data?.meta.unreadCount ?? 0;
  return (
    <div className="relative">
      <button aria-label={`Notifications, ${unread} unread`} aria-expanded={open} onClick={() => setOpen(!open)} className="relative rounded p-2 hover:bg-muted">
        <Bell size={18} />{unread > 0 && <span className="absolute right-0 top-0 min-w-4 rounded-full bg-destructive px-1 text-center text-[10px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div role="dialog" aria-label="Notifications" className="absolute right-0 z-50 mt-2 w-80 rounded-lg border border-border bg-background p-2 shadow-xl">
          <div className="flex items-center justify-between px-2 py-1 text-sm"><span className="font-semibold">Notifications</span>{unread > 0 && <button className="text-accent underline" onClick={() => all.mutate()}>Mark all read</button>}</div>
          <ul className="max-h-80 overflow-y-auto">
            {q.data?.data.length === 0 && <li className="p-4 text-center text-sm text-muted-foreground">You are all caught up.</li>}
            {q.data?.data.map((n) => (
              <li key={n._id}><button className={`w-full rounded p-2 text-left text-sm hover:bg-muted ${n.readAt ? "text-muted-foreground" : ""}`} onClick={() => { if (!n.readAt) read.mutate(n._id); setOpen(false); if (n.link) router.push(n.link); }}>
                <p className={n.readAt ? "" : "font-medium"}>{n.title}</p>{n.body && <p className="truncate text-xs">{n.body}</p>}<p className="text-xs">{fmtDateTime(n.createdAt)}</p></button></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
