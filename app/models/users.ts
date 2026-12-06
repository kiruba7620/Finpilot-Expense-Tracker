import { model, models, Schema } from "mongoose";

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, unique: true },
    passwordHash: { type: String, required: true, select: false },
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization" },
    currency: { type: String, required: true, default: "INR" },
    monthlySalaryPaise: { type: Number, required: true, default: 0, min: 0 },
    salaryCreditDay: { type: Number, min: 1, max: 31 },
    lastSeenAt: { type: Date },
  },
  { timestamps: true },
);

UserSchema.index({ organizationId: 1 });

const User = models.User || model("User", UserSchema);

export default User;