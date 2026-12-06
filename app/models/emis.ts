import { model, models, Schema } from "mongoose";

const EmisSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    loanType: { type: String, required: true, trim: true, maxlength: 80 },
    monthlyAmountPaise: { type: Number, required: true, min: 1 },
    totalLoanAmountPaise: { type: Number, min: 0 },
    dueDay: { type: Number, required: true, min: 1, max: 31 },
    startDate: { type: Date, required: true },
    totalMonths: { type: Number, required: true, min: 1, max: 600 },
    remainingMonths: { type: Number, required: true, min: 0, max: 600 },
    isActive: { type: Boolean, required: true, default: true },
  },
  { timestamps: true },
);

EmisSchema.index({ userId: 1, isActive: 1 });

const Emi = models.Emi || model("Emi", EmisSchema);

export default Emi;
