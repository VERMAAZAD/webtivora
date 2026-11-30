/* One-time secure Super Admin provisioning. No default accounts exist.
 *   ADMIN_EMAIL=you@example.com ADMIN_NAME="Your Name" npm run admin:create -w @webtivora/api
 * The password is read from ADMIN_PASSWORD or prompted (hidden). It is never printed or stored in plain text. */
import readline from "node:readline";
import { env } from "../src/config/env";
import { connectDb, disconnectDb } from "../src/config/db";
import { User } from "../src/models/User";
import { hashPassword } from "../src/utils/crypto";
import { emailSchema, passwordSchema } from "@webtivora/shared";

function ask(q: string, hidden = false): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  if (hidden) (rl as any)._writeToOutput = (s: string) => { if (s.includes(q)) process.stdout.write(s); };
  return new Promise((res) => rl.question(q, (a) => { rl.close(); if (hidden) process.stdout.write("\n"); res(a); }));
}

async function main() {
  await connectDb(env.MONGODB_URI);
  if (await User.exists({ role: "super_admin" })) {
    console.error("A Super Admin already exists. Refusing to create another. Use the admin dashboard to invite staff.");
    return process.exit(1);
  }
  const email = emailSchema.parse(process.env.ADMIN_EMAIL ?? (await ask("Admin email: ")));
  const name = (process.env.ADMIN_NAME ?? (await ask("Admin name: "))).trim() || "Super Admin";
  const pw = passwordSchema.safeParse(process.env.ADMIN_PASSWORD ?? (await ask("Password (min 10 chars, letter + number): ", true)));
  if (!pw.success) { console.error(pw.error.issues.map((i) => i.message).join("; ")); return process.exit(1); }
  if (await User.exists({ email })) { console.error("That email is already registered."); return process.exit(1); }
  await User.create({ email, name, role: "super_admin", passwordHash: await hashPassword(pw.data), emailVerifiedAt: new Date() });
  console.log(`Super Admin created: ${email}`);
}
main().catch((e) => { console.error("Failed:", e.message); process.exitCode = 1; }).finally(() => disconnectDb());
