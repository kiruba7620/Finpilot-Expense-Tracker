import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import { getCurrentUser } from "@/app/lib/current-user";
import Budget from "@/app/models/budgets";
import Category from "@/app/models/categories";
import Transaction from "@/app/models/transactions";
import { budgetSchema } from "@/app/lib/validation";
import { getOrCreateSubscription, getFreeHistoryStart, isFreePlan } from "@/app/lib/plan";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }
  const now = new Date();
  const monthParam = request.nextUrl.searchParams.get("month");
  const yearParam = request.nextUrl.searchParams.get("year");
  const month = monthParam ? Number(monthParam) : now.getUTCMonth() + 1;
  const year = yearParam ? Number(yearParam) : now.getUTCFullYear();
  const subscription = await getOrCreateSubscription(user._id);
  if (isFreePlan(subscription) && new Date(Date.UTC(year, month - 1, 1)) < getFreeHistoryStart(now)) {
    return NextResponse.json(
      { success: false, error: "Free plan includes 3 months of history" },
      { status: 403 },
    );
  }

  await connectDB();
  const budgets = await Budget.find({ userId: user._id, month, year })
    .populate("categoryId", "name type")
    .sort({ createdAt: 1 })
    .lean();
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));

  const data = [];
  for (const budget of budgets) {
    const spentRows = await Transaction.aggregate([
      {
        $match: {
          userId: user._id,
          type: "expense",
          categoryId: budget.categoryId._id,
          date: { $gte: start, $lt: end },
        },
      },
      { $group: { _id: null, amountPaise: { $sum: "$amountPaise" } } },
    ]);
    const spentPaise = spentRows[0]?.amountPaise || 0;
    data.push({
      ...budget,
      id: String(budget._id),
      _id: undefined,
      categoryId: String(budget.categoryId._id),
      categoryName: budget.categoryId.name,
      spentPaise,
      remainingPaise: budget.monthlyLimitPaise - spentPaise,
      percentageUsed: Math.round((spentPaise / budget.monthlyLimitPaise) * 10000) / 100,
      exceeded: spentPaise > budget.monthlyLimitPaise,
    });
  }

  return NextResponse.json({ success: true, data });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }
  const result = budgetSchema.safeParse(await request.json());
  if (!result.success) {
    return NextResponse.json(
      { success: false, error: "Invalid budget data", details: result.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  await connectDB();
  const category = await Category.findOne({
    _id: result.data.categoryId,
    userId: user._id,
    type: "expense",
  });
  if (!category) {
    return NextResponse.json({ success: false, error: "Expense category not found" }, { status: 400 });
  }

  const subscription = await getOrCreateSubscription(user._id);
  if (isFreePlan(subscription)) {
    const activeBudgetCount = await Budget.countDocuments({
      userId: user._id,
      month: result.data.month,
      year: result.data.year,
    });
    if (activeBudgetCount >= 5) {
      return NextResponse.json(
        { success: false, error: "Free plan allows up to 5 budgets per month" },
        { status: 403 },
      );
    }
  }

  try {
    const budget = await Budget.create({ userId: user._id, ...result.data });
    return NextResponse.json(
      { success: true, data: { ...budget.toObject(), id: String(budget._id), _id: undefined } },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === 11000) {
      return NextResponse.json(
        { success: false, error: "A budget already exists for this category and month" },
        { status: 409 },
      );
    }
    throw error;
  }
}
