import { Schema, model, Types } from "mongoose";
import { PRIORITIES, TASK_STATUSES } from "@webtivora/shared";
export const Task = model("Task", new Schema({
  project: { type: Types.ObjectId, ref: "Project", required: true, index: true },
  title: { type: String, required: true, maxlength: 200 }, description: { type: String, maxlength: 3000 },
  assignee: { type: Types.ObjectId, ref: "User", index: true }, priority: { type: String, enum: PRIORITIES, default: "medium" },
  status: { type: String, enum: TASK_STATUSES, default: "todo" }, dueDate: Date,
  clientVisible: { type: Boolean, default: false }, // tasks are hidden from clients unless staff opt in
  completedAt: Date, createdBy: { type: Types.ObjectId, ref: "User" },
}, { timestamps: true }));
