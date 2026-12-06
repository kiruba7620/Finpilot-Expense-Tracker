import { model, models, Schema } from "mongoose";

const CategorySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    type: { type: String, enum: ["income", "expense"], required: true },
    isDefault: { type: Boolean, required: true, default: false },
  },
  { timestamps: true },
);

CategorySchema.index({ userId: 1, type: 1, name: 1 }, { unique: true });

const Category = models.Category || model("Category", CategorySchema);

export default Category;
