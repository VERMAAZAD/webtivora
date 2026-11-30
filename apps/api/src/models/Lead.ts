import { Schema, model, Types } from "mongoose";
import { CHANNELS, COUNTRIES, CURRENCIES, LEAD_SOURCES, LEAD_STATUSES, PRIORITIES, SERVICE_SLUGS } from "@webtivora/shared";

const leadSchema = new Schema({
  reference: { type: String, required: true, unique: true },
  fullName: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, lowercase: true, trim: true, maxlength: 200, index: true },
  website: { type: String, trim: true, maxlength: 300 },
  company: { type: String, trim: true, maxlength: 150 },
  country: { type: String, enum: COUNTRIES },
  industry: { type: String, trim: true, maxlength: 100 },
  service: { type: String, enum: SERVICE_SLUGS, index: true },
  challenge: { type: String, maxlength: 1000 },
  message: { type: String, maxlength: 3000 },
  source: { type: String, enum: LEAD_SOURCES, required: true, index: true },
  channel: { type: String, enum: CHANNELS, default: "direct" },
  tracking: { landingPage: String, referrer: String, utmSource: String, utmMedium: String, utmCampaign: String, submittedAt: Date },
  status: { type: String, enum: LEAD_STATUSES, default: "new" },
  priority: { type: String, enum: PRIORITIES, default: "medium" },
  assignedTo: { type: Types.ObjectId, ref: "User", index: true },
  estimatedValue: { amount: Number, currency: { type: String, enum: CURRENCIES } },
  score: { total: Number, max: Number, breakdown: [{ _id: false, key: String, label: String, points: Number, met: Boolean }] },
  followUpAt: Date,
  firstResponseAt: Date,
  lastActivityAt: Date,
  duplicateOf: { type: Types.ObjectId, ref: "Lead" },
  client: { type: Types.ObjectId, ref: "Client" }, // set when converted
  consentAt: Date,
  deletedAt: { type: Date, index: true },
}, { timestamps: true });
leadSchema.index({ status: 1, createdAt: -1 });
leadSchema.index({ createdAt: -1 });
leadSchema.index({ followUpAt: 1 });

export const Lead = model("Lead", leadSchema);
