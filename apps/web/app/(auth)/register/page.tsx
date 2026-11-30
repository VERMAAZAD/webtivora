"use client";
import Link from "next/link";
import { registerSchema, type RegisterInput } from "@webtivora/shared";
import { AuthForm } from "@/features/auth-form";
import { api } from "@/lib/api";

export default function Register() {
  return (
    <>
      <h1 className="mb-6 text-3xl font-semibold">Create your account</h1>
      <AuthForm<RegisterInput> schema={registerSchema} submitLabel="Create account"
        fields={[{ name: "name", label: "Full name", autoComplete: "name" }, { name: "email", label: "Email", type: "email", autoComplete: "email" }, { name: "password", label: "Password (10+ characters, letter and number)", type: "password", autoComplete: "new-password" }]}
        onSubmit={async (v) => (await api<{ data: { message: string } }>("/auth/register", { method: "POST", body: JSON.stringify(v) })).data.message} />
      <p className="mt-6 text-sm text-muted-foreground">Already registered? <Link href="/login" className="text-accent underline">Sign in</Link></p>
    </>
  );
}
