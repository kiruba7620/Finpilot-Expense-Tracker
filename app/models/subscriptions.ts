import { model, models, Schema } from "mongoose";

const SubscriptionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
    plan: { type: String, enum: ["free", "pro"], required: true, default: "free" },
    status: { type: String, enum: ["active", "cancelled", "expired"], required: true, default: "active" },
    providerSubscriptionId: { type: String, trim: true },
    currentPeriodStart: { type: Date },
    currentPeriodEnd: { type: Date },
  },
  { timestamps: true },
);

const Subscription = models.Subscription || model("Subscription", SubscriptionSchema);

export default Subscription;
