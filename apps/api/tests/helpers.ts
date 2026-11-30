import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { createApp } from "../src/app";
import { User } from "../src/models/User";
import { hashPassword } from "../src/utils/crypto";
import type { Role } from "@webtivora/shared";

let mongod: MongoMemoryServer;
export const app = createApp({ corsOrigins: ["http://localhost:3000"] });
export const ORIGIN = "http://localhost:3000";
export const PASSWORD = "CorrectHorse42";

export async function startDb() { mongod = await MongoMemoryServer.create(); await mongoose.connect(mongod.getUri()); await User.init(); }
export async function stopDb() { await mongoose.disconnect(); await mongod.stop(); }
export const clearDb = async () => { for (const c of Object.values(mongoose.connection.collections)) await c.deleteMany({}); };

export async function makeUser(email: string, role: Role = "client", extra: Record<string, unknown> = {}) {
  return User.create({ email, name: email.split("@")[0], role, passwordHash: await hashPassword(PASSWORD), emailVerifiedAt: new Date(), ...extra });
}
export const cookiesOf = (res: request.Response) => (res.headers["set-cookie"] as unknown as string[] | undefined ?? []).map((c) => c.split(";")[0]);
export const cookieHeader = (cs: string[]) => cs.join("; ");

// A logged-in agent: carries cookies and the CSRF token like the browser client does.
export async function loginAs(email: string, password = PASSWORD) {
  const res = await request(app).post("/api/v1/auth/login").set("Origin", ORIGIN).send({ email, password });
  const cookies = cookiesOf(res);
  const csrf = res.body?.data?.csrfToken as string;
  const call = (method: "get" | "post" | "patch" | "put" | "delete", url: string, body?: object, opts: { csrf?: boolean } = {}) => {
    let r = request(app)[method](`/api/v1${url}`).set("Origin", ORIGIN).set("Cookie", cookieHeader(cookies));
    if (opts.csrf !== false && method !== "get") r = r.set("x-csrf-token", csrf);
    return body ? r.send(body) : r;
  };
  return { res, cookies, csrf, call };
}
