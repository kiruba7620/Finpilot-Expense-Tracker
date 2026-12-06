import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import { getCurrentUser } from "@/app/lib/current-user";
import { getOrCreateSubscription } from "@/app/lib/plan";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }
  await connectDB();
  const subscription = await getOrCreateSubscription(user._id);
  return NextResponse.json({
    success: true,
    data: {
      plan: subscription.plan,
      status: subscription.status,
      limits: subscription.plan === "pro"
        ? { transactionsPerMonth: null, activeBudgets: null, historyMonths: null }
        : { transactionsPerMonth: 100, activeBudgets: 5, historyMonths: 3 },
    },
  });
}
