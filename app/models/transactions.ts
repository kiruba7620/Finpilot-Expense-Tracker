import { model, models, Schema } from "mongoose";

const TransactionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: ["income", "expense"], required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    amountPaise: { type: Number, required: true, min: 1 },
    categoryId: { type: Schema.Types.ObjectId, ref: "Category", required: true, index: true },
    date: { type: Date, required: true, index: true },
    notes: { type: String, trim: true, maxlength: 1000, default: "" },
  },
  { timestamps: true },
);

TransactionSchema.index({ userId: 1, date: -1 });
TransactionSchema.index({ userId: 1, type: 1, date: -1 });

const Transaction = models.Transaction || model("Transaction", TransactionSchema);

export default Transaction;
