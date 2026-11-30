import { Schema, model, Types } from "mongoose";
export const ACTIVITY_TYPES = ["created", "converted", "resubmitted", "status_change", "assignment", "follow_up", "field_update", "note", "email"] as const;
const schema = new Schema({
  lead: { type: Types.ObjectId, ref: "Lead", required: true, index: true },
  type: { type: String, enum: ACTIVITY_TYPES, required: true },
  actor: { type: Types.ObjectId, ref: "User" }, // absent for system / visitor events
  body: { type: String, maxlength: 5000 },
  meta: Schema.Types.Mixed,
}, { timestamps: { createdAt: true, updatedAt: false } });
schema.index({ lead: 1, createdAt: -1 });
export const LeadActivity = model("LeadActivity", schema);
