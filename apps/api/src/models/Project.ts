import { Schema, model, Types } from "mongoose";
import { PROJECT_STATUSES, SERVICE_SLUGS } from "@webtivora/shared";
const schema = new Schema({
  client: { type: Types.ObjectId, ref: "Client", required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 150 }, description: { type: String, maxlength: 3000 }, scope: { type: String, maxlength: 5000 },
  services: [{ type: String, enum: SERVICE_SLUGS }], status: { type: String, enum: PROJECT_STATUSES, default: "pending", index: true },
  startDate: Date, dueDate: Date, team: [{ type: Types.ObjectId, ref: "User" }], createdBy: { type: Types.ObjectId, ref: "User" }, deletedAt: Date,
}, { timestamps: true });
schema.index({ deletedAt: 1, createdAt: -1 }); // project list, newest first
schema.index({ deletedAt: 1, status: 1, createdAt: -1 });
export const Project = model("Project", schema);
