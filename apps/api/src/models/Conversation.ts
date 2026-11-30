import { Schema, model, Types } from "mongoose";
const schema = new Schema({
  client: { type: Types.ObjectId, ref: "Client", required: true, index: true }, project: { type: Types.ObjectId, ref: "Project" },
  subject: { type: String, required: true, maxlength: 150 }, createdBy: { type: Types.ObjectId, ref: "User" }, lastMessageAt: { type: Date, default: Date.now },
}, { timestamps: true });
schema.index({ lastMessageAt: -1 }); // staff inbox: newest activity first
schema.index({ client: 1, lastMessageAt: -1 });
export const Conversation = model("Conversation", schema);
