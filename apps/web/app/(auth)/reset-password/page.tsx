"use client";
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { passwordSchema } from "@webtivora/shared";
import { z } from "zod";
import { AuthForm } from "@/features/auth-form";
import { api } from "@/lib/api";

const schema = z.object({ password: passwordSchema });
type In = z.infer<typeof schema>;
function Inner() {
  const token = useSearchParams().get("token");
  if (!token) return <p role="alert" className="text-destructive">This link is missing its token. Request a new one from the <Link className="underline" href="/forgot-password">reset page</Link>.</p>;
  return (
    <AuthForm<In> schema={schema} submitLabel="Set new password" fields={[{ name: "password", label: "New password (10+ characters, letter and number)", type: "password", autoComplete: "new-password" }]}
      onSubmit={async (v) => (await api<{ data: { message: string } }>("/auth/reset-password", { method: "POST", body: JSON.stringify({ token, password: v.password }) })).data.message} />
  );
}
export default function Reset() {
  return (<><h1 className="mb-6 text-3xl font-semibold">Choose a new password</h1><Suspense><Inner /></Suspense><p className="mt-6 text-sm"><Link href="/login" className="text-accent underline">Go to sign in</Link></p></>);
}
