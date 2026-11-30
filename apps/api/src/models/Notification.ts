import { Schema, model, Types } from "mongoose";
const schema = new Schema({
  user: { type: Types.ObjectId, ref: "User", required: true }, type: { type: String, required: true }, title: { type: String, required: true, maxlength: 200 },
  body: { type: String, maxlength: 500 }, link: { type: String, maxlength: 300 }, readAt: Date,
}, { timestamps: { createdAt: true, updatedAt: false } });
schema.index({ user: 1, createdAt: -1 });
schema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 180 }); // keep 6 months
export const Notification = model("Notification", schema);
