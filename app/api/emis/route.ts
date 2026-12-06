import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import { getCurrentUser } from "@/app/lib/current-user";
import Emi from "@/app/models/emis";
import { emiSchema } from "@/app/lib/validation";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }
  await connectDB();
  const emis = await Emi.find({ userId: user._id }).sort({ isActive: -1, dueDay: 1 }).lean();
  return NextResponse.json({
    success: true,
    data: emis.map((emi) => ({ ...emi, id: String(emi._id), _id: undefined })),
  });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }
  const result = emiSchema.safeParse(await request.json());
  if (!result.success) {
    return NextResponse.json(
      { success: false, error: "Invalid EMI data", details: result.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  await connectDB();
  const emi = await Emi.create({
    userId: user._id,
    ...result.data,
    startDate: new Date(result.data.startDate),
  });
  return NextResponse.json(
    { success: true, data: { ...emi.toObject(), id: String(emi._id), _id: undefined } },
    { status: 201 },
  );
}
