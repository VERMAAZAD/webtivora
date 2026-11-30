import { Schema, model, type InferSchemaType, type HydratedDocument } from "mongoose";
import { ROLES } from "@webtivora/shared";

const tokenBox = { tokenHash: String, expiresAt: Date };
const userSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 200 },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ROLES, default: "client", index: true },
  status: { type: String, enum: ["active", "deactivated"], default: "active", index: true },
  emailVerifiedAt: Date,
  emailVerification: { type: tokenBox, select: false },
  passwordReset: { type: tokenBox, select: false },
  failedLoginCount: { type: Number, default: 0 },
  lockedUntil: Date,
  lastLoginAt: Date,
  client: { type: Schema.Types.ObjectId, ref: "Client", index: true }, // set only for role=client; the ONLY link between a user and client data
  emailNotifications: { type: Boolean, default: true },
}, { timestamps: true });

export type UserDoc = HydratedDocument<InferSchemaType<typeof userSchema>>;
export const User = model("User", userSchema);
