import { Schema, model, Types } from "mongoose";
// readAt = when the OTHER side first opened the thread after this was sent (client-sent: read by staff; staff-sent: read by the client).
export const Message = model("Message", new Schema({
  conversation: { type: Types.ObjectId, ref: "Conversation", required: true, index: true }, sender: { type: Types.ObjectId, ref: "User", required: true },
  senderRole: { type: String, enum: ["client", "staff"], required: true }, body: { type: String, required: true, maxlength: 5000 }, readAt: Date,
}, { timestamps: { createdAt: true, updatedAt: false } }));
