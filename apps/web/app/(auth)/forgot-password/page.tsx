"use client";
import Link from "next/link";
import { forgotPasswordSchema } from "@webtivora/shared";
import { z } from "zod";
import { AuthForm } from "@/features/auth-form";
import { api } from "@/lib/api";

type In = z.infer<typeof forgotPasswordSchema>;
export default function Forgot() {
  return (
    <>
      <h1 className="mb-2 text-3xl font-semibold">Reset your password</h1>
      <p className="mb-6 text-muted-foreground">Enter your email and we will send a reset link if an account exists.</p>
      <AuthForm<In> schema={forgotPasswordSchema} submitLabel="Send reset link" fields={[{ name: "email", label: "Email", type: "email", autoComplete: "email" }]}
        onSubmit={async (v) => (await api<{ data: { message: string } }>("/auth/forgot-password", { method: "POST", body: JSON.stringify(v) })).data.message} />
      <p className="mt-6 text-sm"><Link href="/login" className="text-accent underline">Back to sign in</Link></p>
    </>
  );
}
