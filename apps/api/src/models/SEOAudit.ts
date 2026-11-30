import { Schema, model, Types } from "mongoose";
import { AUDIT_STATUSES } from "@webtivora/shared";
const schema = new Schema({
  client: { type: Types.ObjectId, ref: "Client", required: true, index: true }, project: { type: Types.ObjectId, ref: "Project" },
  title: { type: String, required: true, trim: true, maxlength: 150 }, summary: { type: String, maxlength: 5000 },
  auditDate: { type: Date, default: Date.now }, status: { type: String, enum: AUDIT_STATUSES, default: "draft", index: true },
  publishedAt: Date, createdBy: { type: Types.ObjectId, ref: "User" }, deletedAt: Date,
}, { timestamps: true });
schema.index({ deletedAt: 1, createdAt: -1 });
schema.index({ client: 1, status: 1, publishedAt: -1 });
export const SEOAudit = model("SEOAudit", schema);
