import Link from "next/link";
import { AuthBoundary } from "@/components/auth-boundary";
export const metadata = { robots: { index: false, follow: false } };
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <Link href="/" className="mb-8 text-2xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>Webtivora</Link>
      <AuthBoundary>{children}</AuthBoundary>
    </main>
  );
}
