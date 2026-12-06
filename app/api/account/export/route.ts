import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import { getCurrentUser } from "@/app/lib/current-user";
import User from "@/app/models/users";
import Transaction from "@/app/models/transactions";
import Category from "@/app/models/categories";
import Budget from "@/app/models/budgets";
import Emi from "@/app/models/emis";
import Subscription from "@/app/models/subscriptions";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }
  await connectDB();
  const [profile, transactions, categories, budgets, emis, subscription] = await Promise.all([
    User.findById(user._id).select("-passwordHash").lean(),
    Transaction.find({ userId: user._id }).lean(),
    Category.find({ userId: user._id }).lean(),
    Budget.find({ userId: user._id }).lean(),
    Emi.find({ userId: user._id }).lean(),
    Subscription.findOne({ userId: user._id }).lean(),
  ]);
  return NextResponse.json({
    success: true,
    exportedAt: new Date().toISOString(),
    data: { profile, transactions, categories, budgets, emis, subscription },
  });
}
