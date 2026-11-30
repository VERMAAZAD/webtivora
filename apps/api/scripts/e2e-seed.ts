/* Seeds a throwaway database for the browser (Playwright) tests: an admin, a client company with one user, and one project.
 * SAFETY: refuses to run in production or against any database whose name does not contain "e2e" or "test".
 *   MONGODB_URI=mongodb://localhost:27017/webtivora_e2e JWT_ACCESS_SECRET=... npm run e2e:seed -w @webtivora/api */
import { env } from "../src/config/env";
import { connectDb, disconnectDb } from "../src/config/db";
import { User } from "../src/models/User";
import { Client } from "../src/models/Client";
import { Project } from "../src/models/Project";
import { hashPassword } from "../src/utils/crypto";

const dbName = new URL(env.MONGODB_URI.replace("mongodb+srv://", "mongodb://")).pathname.replace("/", "");
if (env.isProd || !/(e2e|test)/i.test(dbName)) { console.error(`Refusing to seed "${dbName}": the database name must contain "e2e" or "test", and NODE_ENV must not be production.`); process.exit(1); }
const PW = process.env.E2E_PASSWORD ?? "E2e-Password-2026";

async function main() {
  await connectDb(env.MONGODB_URI);
  await Promise.all([User.deleteMany({ email: /@e2e\.test$/ }), Client.deleteMany({ name: "E2E Client Co" })]); // idempotent
  const hash = await hashPassword(PW); const verified = new Date();
  await User.create({ email: "admin@e2e.test", name: "E2E Admin", role: "admin", passwordHash: hash, emailVerifiedAt: verified });
  await User.create({ email: "manager@e2e.test", name: "E2E Manager", role: "manager", passwordHash: hash, emailVerifiedAt: verified });
  const client = await Client.create({ name: "E2E Client Co", country: "Canada" });
  await User.create({ email: "client@e2e.test", name: "E2E Client", role: "client", client: client._id, passwordHash: hash, emailVerifiedAt: verified });
  await Project.create({ client: client._id, name: "E2E Seeded Project", status: "in_progress", description: "Created by the e2e seed script." });
  console.log(`Seeded ${dbName}. Logins: admin@e2e.test, manager@e2e.test, client@e2e.test (password from E2E_PASSWORD)`);
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => disconnectDb());
