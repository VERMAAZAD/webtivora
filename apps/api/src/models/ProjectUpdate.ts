import { Schema, model, Types } from "mongoose";
// clientVisible=false is an INTERNAL note. Portal queries always filter clientVisible:true.
export const ProjectUpdate = model("ProjectUpdate", new Schema({
  project: { type: Types.ObjectId, ref: "Project", required: true, index: true }, author: { type: Types.ObjectId, ref: "User" },
  body: { type: String, required: true, maxlength: 5000 }, clientVisible: { type: Boolean, default: false },
}, { timestamps: { createdAt: true, updatedAt: false } }));
