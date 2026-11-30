import { Schema, model, Types } from "mongoose";

const schema = new Schema({
  actor: { type: Types.ObjectId, ref: "User", index: true },
  action: { type: String, required: true, index: true },
  target: { type: Types.ObjectId },
  targetType: String,
  meta: Schema.Types.Mixed,
  ip: String,
}, { timestamps: { createdAt: true, updatedAt: false } });

schema.index({ createdAt: -1 }); // audit log viewer: newest first
schema.index({ action: 1, createdAt: -1 });
schema.index({ actor: 1, createdAt: -1 });
export const ActivityLog = model("ActivityLog", schema);
