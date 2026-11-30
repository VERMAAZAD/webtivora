"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";

function Inner() {
  const token = useSearchParams().get("token");
  const [s, setS] = useState<{ ok: boolean; text: string } | null>(null);
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current) return; ran.current = true; // tokens are single-use; don't double-submit under StrictMode
    if (!token) return setS({ ok: false, text: "This link is missing its token." });
    api<{ data: { message: string } }>("/auth/verify-email", { method: "POST", body: JSON.stringify({ token }) })
      .then((r) => setS({ ok: true, text: r.data.message })).catch((e) => setS({ ok: false, text: e.message }));
  }, [token]);
  return <p role="status" className={s ? (s.ok ? "text-success" : "text-destructive") : "text-muted-foreground"}>{s?.text ?? "Verifying…"}</p>;
}
export default function Verify() {
  return (<><h1 className="mb-6 text-3xl font-semibold">Email verification</h1><Suspense><Inner /></Suspense><p className="mt-6 text-sm"><Link href="/login" className="text-accent underline">Go to sign in</Link></p></>);
}
