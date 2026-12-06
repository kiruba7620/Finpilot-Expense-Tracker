import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import { getCurrentUser } from "@/app/lib/current-user";
import User from "@/app/models/users";
import { settingsSchema } from "@/app/lib/validation";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }
  return NextResponse.json({
    success: true,
    data: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      currency: user.currency,
      monthlySalaryPaise: user.monthlySalaryPaise || 0,
      salaryCreditDay: user.salaryCreditDay || null,
    },
  });
}

export async function PATCH(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }

  const result = settingsSchema.safeParse(await request.json());
  if (!result.success) {
    return NextResponse.json(
      { success: false, error: "Invalid settings", details: result.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  await connectDB();
  const updated = await User.findByIdAndUpdate(
    user._id,
    { $set: result.data },
    { new: true, runValidators: true },
  ).select("-passwordHash").lean();

  return NextResponse.json({
    success: true,
    data: {
      id: String(updated?._id),
      name: updated?.name,
      email: updated?.email,
      currency: updated?.currency,
      monthlySalaryPaise: updated?.monthlySalaryPaise || 0,
      salaryCreditDay: updated?.salaryCreditDay || null,
    },
  });
}
