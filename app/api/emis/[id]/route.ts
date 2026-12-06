import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/app/lib/mongodb";
import { getCurrentUser } from "@/app/lib/current-user";
import Emi from "@/app/models/emis";
import { emiPatchSchema } from "@/app/lib/validation";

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
    return NextResponse.json({ success: false, error: "EMI not found" }, { status: 404 });
  }
  const result = emiPatchSchema.safeParse(await request.json());
  if (!result.success) {
    return NextResponse.json(
      { success: false, error: "Invalid EMI data", details: result.error.flatten().fieldErrors },
      { status: 400 },
    );
  }
  await connectDB();
  const updates: Record<string, unknown> = { ...result.data };
  if (result.data.startDate) updates.startDate = new Date(result.data.startDate);
  const emi = await Emi.findOneAndUpdate(
    { _id: id, userId: user._id },
    { $set: updates },
    { new: true, runValidators: true },
  ).lean();
  if (!emi) {
    return NextResponse.json({ success: false, error: "EMI not found" }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: { ...emi, id: String(emi._id), _id: undefined } });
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
    return NextResponse.json({ success: false, error: "EMI not found" }, { status: 404 });
  }
  await connectDB();
  const emi = await Emi.findOneAndDelete({ _id: id, userId: user._id });
  if (!emi) {
    return NextResponse.json({ success: false, error: "EMI not found" }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
