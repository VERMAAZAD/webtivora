import { Schema, model, Types } from "mongoose";
import { ISSUE_STATUSES, PRIORITIES, SEO_CATEGORIES, SEVERITIES } from "@webtivora/shared";
export const SEOIssue = model("SEOIssue", new Schema({
  audit: { type: Types.ObjectId, ref: "SEOAudit", required: true, index: true },
  title: { type: String, required: true, maxlength: 200 }, description: { type: String, maxlength: 5000 },
  category: { type: String, enum: SEO_CATEGORIES, required: true }, severity: { type: String, enum: SEVERITIES, required: true },
  affectedUrl: { type: String, maxlength: 500 }, evidence: { type: String, maxlength: 5000 }, recommendation: { type: String, maxlength: 5000 },
  status: { type: String, enum: ISSUE_STATUSES, default: "open" }, priority: { type: String, enum: PRIORITIES, default: "medium" },
  assignedTo: { type: Types.ObjectId, ref: "User" },
  clientVisible: { type: Boolean, default: false }, // deliberate opt-in: nothing reaches a client by accident
  resolvedAt: Date,
}, { timestamps: true }));
