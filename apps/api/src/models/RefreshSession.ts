import { Schema, model, Types } from "mongoose";

// One document per issued refresh token. Tokens in one login share a `family`; rotation keeps the family.
const schema = new Schema({
  user: { type: Types.ObjectId, ref: "User", required: true, index: true },
  family: { type: String, required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true },
  revokedAt: Date,
  userAgent: { type: String, maxlength: 300 },
  ip: String,
}, { timestamps: true });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 7 }); // purge a week after expiry

export const RefreshSession = model("RefreshSession", schema);
