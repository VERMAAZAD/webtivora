"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loginSchema, type LoginInput } from "@webtivora/shared";
import { AuthForm } from "@/features/auth-form";
import { homeFor, useAuth } from "@/lib/auth";

export default function Login() {
  const { login } = useAuth(); const router = useRouter();
  return (
    <>
      <h1 className="mb-6 text-3xl font-semibold">Sign in</h1>
      <AuthForm<LoginInput> schema={loginSchema} submitLabel="Sign in"
        fields={[{ name: "email", label: "Email", type: "email", autoComplete: "email" }, { name: "password", label: "Password", type: "password", autoComplete: "current-password" }]}
        onSubmit={async (v) => { const u = await login(v); router.replace(homeFor(u)); }} />
      <p className="mt-6 text-sm text-muted-foreground"><Link href="/forgot-password" className="text-accent underline">Forgot password?</Link> · <Link href="/register" className="text-accent underline">Create an account</Link></p>
    </>
  );
}
