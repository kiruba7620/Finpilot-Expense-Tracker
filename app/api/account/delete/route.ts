import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import { getCurrentUser } from "@/app/lib/current-user";
import User from "@/app/models/users";
import Transaction from "@/app/models/transactions";
import Category from "@/app/models/categories";
import Budget from "@/app/models/budgets";
import Emi from "@/app/models/emis";
import Subscription from "@/app/models/subscriptions";
import { COOKIE_NAME } from "@/app/lib/session";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }
  await connectDB();
  await Promise.all([
    Transaction.deleteMany({ userId: user._id }),
    Category.deleteMany({ userId: user._id }),
    Budget.deleteMany({ userId: user._id }),
    Emi.deleteMany({ userId: user._id }),
    Subscription.deleteMany({ userId: user._id }),
    User.deleteOne({ _id: user._id }),
  ]);
  const response = NextResponse.json({ success: true });
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
