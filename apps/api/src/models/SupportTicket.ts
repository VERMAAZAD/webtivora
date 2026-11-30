import { Schema, model, Types } from "mongoose";
import { PRIORITIES, TICKET_CATEGORIES, TICKET_STATUSES } from "@webtivora/shared";
const reply = new Schema({ author: { type: Types.ObjectId, ref: "User" }, authorRole: { type: String, enum: ["client", "staff"] }, body: { type: String, maxlength: 5000 }, internal: { type: Boolean, default: false } }, { timestamps: { createdAt: true, updatedAt: false } });
const schema = new Schema({
  reference: { type: String, unique: true }, client: { type: Types.ObjectId, ref: "Client", required: true, index: true }, createdBy: { type: Types.ObjectId, ref: "User" },
  subject: { type: String, required: true, maxlength: 150 }, category: { type: String, enum: TICKET_CATEGORIES }, priority: { type: String, enum: PRIORITIES, default: "medium" },
  status: { type: String, enum: TICKET_STATUSES, default: "open", index: true }, assignedTo: { type: Types.ObjectId, ref: "User" }, replies: [reply],
}, { timestamps: true });
schema.index({ updatedAt: -1 });
schema.index({ status: 1, updatedAt: -1 });
schema.index({ client: 1, updatedAt: -1 });
export const SupportTicket = model("SupportTicket", schema);
