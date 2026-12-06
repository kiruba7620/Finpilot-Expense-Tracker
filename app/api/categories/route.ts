import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/app/lib/mongodb";
import { getCurrentUser } from "@/app/lib/current-user";
import Category from "@/app/models/categories";

const defaultCategories = {
  income: ["Salary", "Freelance", "Business", "Other income"],
  expense: ["Food", "Rent", "Transport", "Shopping", "Utilities", "Healthcare", "Entertainment", "EMI", "Education", "Other"],
};

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }

  await connectDB();
  const userId = String(user._id);

  for (const [type, names] of Object.entries(defaultCategories) as Array<[ "income" | "expense", string[] ]>) {
    await Category.bulkWrite(
      names.map((name) => ({
        updateOne: {
          filter: { userId, name, type },
          update: { $setOnInsert: { userId, name, type, isDefault: true } },
          upsert: true,
        },
      })),
    );
  }

  const categories = await Category.find({ userId }).sort({ type: 1, name: 1 }).lean();
  return NextResponse.json({
    success: true,
    data: categories.map((category) => ({ ...category, id: String(category._id), _id: undefined })),
  });
}

const categorySchema = z.object({
  name: z.string().trim().min(1).max(80),
  type: z.enum(["income", "expense"]),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }

  const result = categorySchema.safeParse(await request.json());
  if (!result.success) {
    return NextResponse.json(
      { success: false, error: "Invalid category data", details: result.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  await connectDB();
  try {
    const category = await Category.create({
      userId: user._id,
      name: result.data.name,
      type: result.data.type,
      isDefault: false,
    });
    return NextResponse.json(
      { success: true, data: { ...category.toObject(), id: String(category._id), _id: undefined } },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === 11000) {
      return NextResponse.json({ success: false, error: "This category already exists" }, { status: 409 });
    }
    throw error;
  }
}
