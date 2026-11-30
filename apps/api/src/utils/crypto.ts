import crypto from "node:crypto";
import bcrypt from "bcryptjs";

export const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString("base64url");
export const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const ROUNDS = process.env.NODE_ENV === "test" ? 4 : 12;
export const hashPassword = (p: string) => bcrypt.hash(p, ROUNDS);
export const verifyPassword = (p: string, hash: string) => bcrypt.compare(p, hash);
// Compared against when the account does not exist, so response time doesn't reveal valid emails.
export const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", ROUNDS);
