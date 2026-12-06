import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import { getCurrentUser } from "@/app/lib/current-user";
import Category from "@/app/models/categories";
import Transaction from "@/app/models/transactions";
import Emi from "@/app/models/emis";
import Budget from "@/app/models/budgets";
import { getFreeHistoryStart, getOrCreateSubscription, isFreePlan } from "@/app/lib/plan";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }

  await connectDB();
  const monthParam = request.nextUrl.searchParams.get("month");
  const now = new Date();
  const [year, monthNumber] = /^\d{4}-\d{2}$/.test(monthParam || "")
    ? monthParam!.split("-").map(Number)
    : [now.getUTCFullYear(), now.getUTCMonth() + 1];

  const monthStart = new Date(Date.UTC(year, monthNumber - 1, 1));
  const monthEnd = new Date(Date.UTC(year, monthNumber, 1));
  const subscription = await getOrCreateSubscription(user._id);
  if (isFreePlan(subscription) && monthStart < getFreeHistoryStart(now)) {
    return NextResponse.json(
      { success: false, error: "Free plan includes 3 months of history" },
      { status: 403 },
    );
  }

  const monthTransactions = await Transaction.find({
    userId: user._id,
    date: { $gte: monthStart, $lt: monthEnd },
  }).lean();

  let monthlyIncomePaise = 0;
  let monthlyExpensesPaise = 0;
  for (const transaction of monthTransactions) {
    if (transaction.type === "income") monthlyIncomePaise += transaction.amountPaise;
    if (transaction.type === "expense") monthlyExpensesPaise += transaction.amountPaise;
  }

  const remainingPaise = monthlyIncomePaise - monthlyExpensesPaise;
  const savingsPaise = remainingPaise > 0 ? remainingPaise : 0;
  const savingsPercentage = monthlyIncomePaise > 0
    ? Math.round((savingsPaise / monthlyIncomePaise) * 10000) / 100
    : 0;

  const expenseByCategory = await Transaction.aggregate([
    {
      $match: {
        userId: user._id,
        type: "expense",
        date: { $gte: monthStart, $lt: monthEnd },
      },
    },
    { $group: { _id: "$categoryId", amountPaise: { $sum: "$amountPaise" } } },
    { $sort: { amountPaise: -1 } },
  ]);

  const categoryIds = expenseByCategory.map((entry) => entry._id);
  const categories = await Category.find({ _id: { $in: categoryIds } }).lean();
  const categoryNames = new Map(categories.map((category) => [String(category._id), category.name]));
  const categorySpending = expenseByCategory.map((entry) => ({
    categoryId: String(entry._id),
    name: categoryNames.get(String(entry._id)) || "Other",
    amountPaise: entry.amountPaise,
  }));

  const trend = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const start = new Date(Date.UTC(year, monthNumber - 1 - offset, 1));
    const end = new Date(Date.UTC(year, monthNumber - offset, 1));
    const total = await Transaction.aggregate([
      {
        $match: {
          userId: user._id,
          type: "expense",
          date: { $gte: start, $lt: end },
        },
      },
      { $group: { _id: null, amountPaise: { $sum: "$amountPaise" } } },
    ]);
    trend.push({
      month: start.toISOString().slice(0, 7),
      label: start.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" }),
      amountPaise: total[0]?.amountPaise || 0,
    });
  }

  const recent = await Transaction.find({
    userId: user._id,
  })
    .populate("categoryId", "name")
    .sort({ date: -1, createdAt: -1 })
    .limit(8)
    .lean();

  const [activeEmis, budgets] = await Promise.all([
    Emi.find({ userId: user._id, isActive: true, remainingMonths: { $gt: 0 } }).lean(),
    Budget.find({ userId: user._id, month: monthNumber, year }).populate("categoryId", "name").lean(),
  ]);

  const emiCommitmentsPaise = activeEmis.reduce(
    (total, emi) => total + emi.monthlyAmountPaise,
    0,
  );

  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const upcomingEmis = activeEmis
    .map((emi) => ({
      id: String(emi._id),
      title: emi.title,
      amountPaise: emi.monthlyAmountPaise,
      dueDate: new Date(Date.UTC(year, monthNumber - 1, Math.min(emi.dueDay, daysInMonth))).toISOString(),
    }))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const budgetUsage = [];
  for (const budget of budgets) {
    const spentRows = await Transaction.aggregate([
      {
        $match: {
          userId: user._id,
          type: "expense",
          categoryId: budget.categoryId._id,
          date: { $gte: monthStart, $lt: monthEnd },
        },
      },
      { $group: { _id: null, amountPaise: { $sum: "$amountPaise" } } },
    ]);
    const spentPaise = spentRows[0]?.amountPaise || 0;
    budgetUsage.push({
      id: String(budget._id),
      categoryName:
        typeof budget.categoryId === "object"
          ? (budget.categoryId as { name?: string }).name || "Other"
          : "Other",
      limitPaise: budget.monthlyLimitPaise,
      spentPaise,
      remainingPaise: budget.monthlyLimitPaise - spentPaise,
      percentageUsed: Math.round((spentPaise / budget.monthlyLimitPaise) * 10000) / 100,
      exceeded: spentPaise > budget.monthlyLimitPaise,
    });
  }

  return NextResponse.json({
    success: true,
    data: {
      month: `${year}-${String(monthNumber).padStart(2, "0")}`,
      incomePaise: monthlyIncomePaise,
      expensesPaise: monthlyExpensesPaise,
      remainingPaise,
      savingsPaise,
      savingsPercentage,
      trend,
      categorySpending,
      recentTransactions: recent.map((transaction) => ({
        id: String(transaction._id),
        title: transaction.title,
        type: transaction.type,
        amountPaise: transaction.amountPaise,
        date: transaction.date,
        categoryName: typeof transaction.categoryId === "object"
          ? (transaction.categoryId as { name?: string }).name || "Other"
          : "Other",
      })),
      emiCommitmentsPaise,
      upcomingEmis,
      budgetUsage,
    },
  });
}
