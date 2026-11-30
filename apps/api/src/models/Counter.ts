import { Schema, model } from "mongoose";
export const Counter = model("Counter", new Schema({ key: { type: String, unique: true, required: true }, seq: { type: Number, default: 0 } }));
