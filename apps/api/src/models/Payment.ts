import { Schema, model, Types } from "mongoose";
import { CURRENCIES, PAYMENT_METHODS, PAYMENT_STATUSES } from "@webtivora/shared";
const schema = new Schema({
  reference: { type: String, unique: true }, // PAY-YYYY-XXXXXX
  client: { type: Types.ObjectId, ref: "Client", required: true, index: true }, invoice: { type: Types.ObjectId, ref: "Invoice", required: true, index: true },
  amountMinor: { type: Number, required: true, min: 1 }, currency: { type: String, enum: CURRENCIES, required: true },
  method: { type: String, enum: PAYMENT_METHODS, required: true }, transactionReference: { type: String, maxlength: 120 },
  status: { type: String, enum: PAYMENT_STATUSES, default: "completed", index: true }, paymentDate: { type: Date, default: Date.now }, notes: { type: String, maxlength: 1000 },
  recordedBy: { type: Types.ObjectId, ref: "User" },
}, { timestamps: true });
schema.index({ paymentDate: -1 });
schema.index({ status: 1, paymentDate: -1 }); // collected-revenue analytics
schema.index({ invoice: 1, paymentDate: -1 });
export const Payment = model("Payment", schema);
