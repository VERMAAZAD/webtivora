import Link from "next/link";
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-3 px-6">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-muted-foreground">The page you requested doesn't exist or has moved.</p>
      <Link href="/" className="text-accent underline">Go to the homepage</Link>
    </main>
  );
}
