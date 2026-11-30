import { Schema, model, Types } from "mongoose";
import { CURRENCIES, INVOICE_STATES } from "@webtivora/shared";
const line = new Schema({ description: { type: String, required: true, maxlength: 300 }, quantity: { type: Number, required: true }, unitPriceMinor: { type: Number, required: true }, amountMinor: { type: Number, required: true } }, { _id: false });
const schema = new Schema({
  number: { type: String, unique: true, sparse: true }, // assigned when issued (gapless per year); drafts have none
  client: { type: Types.ObjectId, ref: "Client", required: true, index: true }, project: { type: Types.ObjectId, ref: "Project" },
  currency: { type: String, enum: CURRENCIES, required: true }, issueDate: Date, dueDate: { type: Date, required: true },
  lineItems: { type: [line], default: [] },
  discount: { type: { type: String, enum: ["percent", "fixed"] }, value: Number, valueMinor: Number, _id: false },
  taxRatePercent: { type: Number, default: 0 },
  subtotalMinor: { type: Number, default: 0 }, discountMinor: { type: Number, default: 0 }, taxMinor: { type: Number, default: 0 }, totalMinor: { type: Number, default: 0 },
  paidMinor: { type: Number, default: 0 }, // always recomputed from completed payments, never edited directly
  state: { type: String, enum: INVOICE_STATES, default: "draft", index: true },
  notes: { type: String, maxlength: 2000 }, issuedAt: Date, overdueNotifiedAt: Date, createdBy: { type: Types.ObjectId, ref: "User" }, deletedAt: Date,
}, { timestamps: true });
schema.index({ state: 1, dueDate: 1 });
schema.index({ deletedAt: 1, createdAt: -1 }); // invoice list
schema.index({ state: 1, issueDate: 1 }); // revenue analytics by period
schema.index({ client: 1, issueDate: -1 }); // client portal
export const Invoice = model("Invoice", schema);
