import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/app/lib/mongodb";
import { getCurrentUser } from "@/app/lib/current-user";
import Category from "@/app/models/categories";
import Transaction from "@/app/models/transactions";
import { transactionSchema } from "@/app/lib/validation";
import { getFreeHistoryStart, getOrCreateSubscription, isFreePlan } from "@/app/lib/plan";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }

  await connectDB();
  const { searchParams } = request.nextUrl;
  const type = searchParams.get("type");
  const month = searchParams.get("month");
  const categoryId = searchParams.get("categoryId");
  const search = searchParams.get("search");
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 25)));

  const filter: Record<string, unknown> = { userId: user._id };
  if (type === "income" || type === "expense") filter.type = type;
  if (categoryId && isValidObjectId(categoryId)) filter.categoryId = categoryId;
  if (search) filter.title = { $regex: search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const [year, monthNumber] = month.split("-").map(Number);
    const subscription = await getOrCreateSubscription(user._id);
    if (isFreePlan(subscription) && new Date(Date.UTC(year, monthNumber - 1, 1)) < getFreeHistoryStart()) {
      return NextResponse.json(
        { success: false, error: "Free plan includes 3 months of history" },
        { status: 403 },
      );
    }
    filter.date = {
      $gte: new Date(Date.UTC(year, monthNumber - 1, 1)),
      $lt: new Date(Date.UTC(year, monthNumber, 1)),
    };
  }

  const [transactions, total] = await Promise.all([
    Transaction.find(filter)
      .populate("categoryId", "name type")
      .sort({ date: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Transaction.countDocuments(filter),
  ]);

  return NextResponse.json({
    success: true,
    data: transactions.map((transaction) => ({
      ...transaction,
      id: String(transaction._id),
      _id: undefined,
      category: transaction.categoryId,
      categoryId: String((transaction.categoryId as { _id: unknown })._id),
    })),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const result = transactionSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { success: false, error: "Invalid transaction data", details: result.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  await connectDB();
  const category = await Category.findOne({
    _id: result.data.categoryId,
    userId: user._id,
    type: result.data.type,
  });
  if (!category) {
    return NextResponse.json({ success: false, error: "Category not found" }, { status: 400 });
  }

  const transactionDate = new Date(result.data.date);
  const subscription = await getOrCreateSubscription(user._id);
  if (isFreePlan(subscription) && transactionDate < getFreeHistoryStart()) {
    return NextResponse.json(
      { success: false, error: "Free plan includes 3 months of history" },
      { status: 403 },
    );
  }
  const monthStart = new Date(Date.UTC(transactionDate.getUTCFullYear(), transactionDate.getUTCMonth(), 1));
  const nextMonth = new Date(Date.UTC(transactionDate.getUTCFullYear(), transactionDate.getUTCMonth() + 1, 1));
  const monthlyCount = await Transaction.countDocuments({
    userId: user._id,
    date: { $gte: monthStart, $lt: nextMonth },
  });
  if (isFreePlan(subscription) && monthlyCount >= 100) {
    return NextResponse.json(
      { success: false, error: "Free plan limit reached: 100 transactions per month" },
      { status: 403 },
    );
  }

  const transaction = await Transaction.create({
    userId: user._id,
    title: result.data.title,
    type: result.data.type,
    amountPaise: result.data.amountPaise,
    categoryId: category._id,
    date: transactionDate,
    notes: result.data.notes,
  });

  return NextResponse.json(
    { success: true, data: { ...transaction.toObject(), id: String(transaction._id), _id: undefined } },
    { status: 201 },
  );
}
