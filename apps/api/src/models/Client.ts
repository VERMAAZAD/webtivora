import { Schema, model, Types } from "mongoose";
import { CLIENT_STATUSES, COUNTRIES } from "@webtivora/shared";
const schema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 150, index: true },
  website: { type: String, trim: true, maxlength: 300 }, country: { type: String, enum: COUNTRIES }, industry: { type: String, maxlength: 100 },
  status: { type: String, enum: CLIENT_STATUSES, default: "active", index: true },
  notes: { type: String, maxlength: 3000 }, // internal, never returned by portal endpoints
  sourceLead: { type: Types.ObjectId, ref: "Lead" }, createdBy: { type: Types.ObjectId, ref: "User" }, deletedAt: Date,
}, { timestamps: true });
export const Client = model("Client", schema);
