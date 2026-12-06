import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/app/lib/mongodb";
import { getCurrentUser } from "@/app/lib/current-user";
import Budget from "@/app/models/budgets";
import { budgetPatchSchema } from "@/app/lib/validation";
import Category from "@/app/models/categories";
import { getOrCreateSubscription, isFreePlan } from "@/app/lib/plan";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }
  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ success: false, error: "Budget not found" }, { status: 404 });
  }
  const result = budgetPatchSchema.safeParse(await request.json());
  if (!result.success) {
    return NextResponse.json(
      { success: false, error: "Invalid budget data", details: result.error.flatten().fieldErrors },
      { status: 400 },
    );
  }
  await connectDB();
  const existing = await Budget.findOne({ _id: id, userId: user._id });
  if (!existing) {
    return NextResponse.json({ success: false, error: "Budget not found" }, { status: 404 });
  }
  if (result.data.categoryId) {
    const category = await Category.findOne({
      _id: result.data.categoryId,
      userId: user._id,
      type: "expense",
    });
    if (!category) {
      return NextResponse.json({ success: false, error: "Expense category not found" }, { status: 400 });
    }
  }
  const month = result.data.month ?? existing.month;
  const year = result.data.year ?? existing.year;
  const subscription = await getOrCreateSubscription(user._id);
  if (isFreePlan(subscription) && (result.data.month !== undefined || result.data.year !== undefined)) {
    const activeBudgetCount = await Budget.countDocuments({ userId: user._id, month, year });
    if (activeBudgetCount >= 5) {
      return NextResponse.json(
        { success: false, error: "Free plan allows up to 5 budgets per month" },
        { status: 403 },
      );
    }
  }
  try {
    const budget = await Budget.findOneAndUpdate(
      { _id: id, userId: user._id },
      { $set: result.data },
      { new: true, runValidators: true },
    ).lean();
    if (!budget) {
      return NextResponse.json({ success: false, error: "Budget not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: { ...budget, id: String(budget._id), _id: undefined } });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === 11000) {
      return NextResponse.json({ success: false, error: "Duplicate budget" }, { status: 409 });
    }
    throw error;
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }
  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ success: false, error: "Budget not found" }, { status: 404 });
  }
  await connectDB();
  const budget = await Budget.findOneAndDelete({ _id: id, userId: user._id });
  if (!budget) {
    return NextResponse.json({ success: false, error: "Budget not found" }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
