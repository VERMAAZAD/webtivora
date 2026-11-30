import { Schema, model, Types } from "mongoose";
import { MILESTONE_STATUSES } from "@webtivora/shared";
export const Milestone = model("Milestone", new Schema({
  project: { type: Types.ObjectId, ref: "Project", required: true, index: true }, title: { type: String, required: true, maxlength: 150 },
  description: { type: String, maxlength: 1000 }, dueDate: Date, status: { type: String, enum: MILESTONE_STATUSES, default: "pending" },
}, { timestamps: true }));
