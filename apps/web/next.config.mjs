import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));

// Content-Security-Policy: only directives that can be enforced WITHOUT breaking Next.js inline scripts. A strict script-src
// (nonce-based) needs browser verification, so it is documented as a follow-up in docs/security.md rather than shipped blind.
const csp = ["frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "object-src 'none'"].join("; ");
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }, // ignored by browsers over plain HTTP
  { key: "Content-Security-Policy", value: csp },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@webtivora/shared"],
  // NEXT_OUTPUT=standalone is used by the Docker image (a self-contained server). Vercel does not need it.
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone", outputFileTracingRoot: path.join(here, "../../") } : {}),
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Password-reset and verification links carry a secret in the URL: never leak it through the Referer header.
      { source: "/(reset-password|verify-email)", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
    ];
  },
};
export default nextConfig;
