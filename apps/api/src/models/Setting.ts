import { Schema, model, Types } from "mongoose";
export const Setting = model("Setting", new Schema({
  key: { type: String, required: true, unique: true }, value: Schema.Types.Mixed, updatedBy: { type: Types.ObjectId, ref: "User" },
}, { timestamps: true }));
