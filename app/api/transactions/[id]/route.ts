import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/app/lib/mongodb";
import { getCurrentUser } from "@/app/lib/current-user";
import Category from "@/app/models/categories";
import Transaction from "@/app/models/transactions";
import { transactionSchema } from "@/app/lib/validation";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }
  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ success: false, error: "Transaction not found" }, { status: 404 });
  }

  await connectDB();
  const transaction = await Transaction.findOne({ _id: id, userId: user._id })
    .populate("categoryId", "name type")
    .lean();
  if (!transaction) {
    return NextResponse.json({ success: false, error: "Transaction not found" }, { status: 404 });
  }

  return NextResponse.json({
    success: true,
    data: {
      ...transaction,
      id: String(transaction._id),
      _id: undefined,
      category: transaction.categoryId,
      categoryId: String((transaction.categoryId as { _id: unknown })._id),
    },
  });
}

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
    return NextResponse.json({ success: false, error: "Transaction not found" }, { status: 404 });
  }

  const result = transactionSchema.partial().safeParse(await request.json());
  if (!result.success) {
    return NextResponse.json(
      { success: false, error: "Invalid transaction data", details: result.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  await connectDB();
  const existing = await Transaction.findOne({ _id: id, userId: user._id });
  if (!existing) {
    return NextResponse.json({ success: false, error: "Transaction not found" }, { status: 404 });
  }

  const type = result.data.type ?? existing.type;
  if (result.data.type && result.data.type !== existing.type && !result.data.categoryId) {
    return NextResponse.json(
      { success: false, error: "Select a category that matches the new transaction type" },
      { status: 400 },
    );
  }
  if (result.data.categoryId) {
    const category = await Category.findOne({
      _id: result.data.categoryId,
      userId: user._id,
      type,
    });
    if (!category) {
      return NextResponse.json({ success: false, error: "Category not found" }, { status: 400 });
    }
  }

  const updates: Record<string, unknown> = { ...result.data };
  if (result.data.date) updates.date = new Date(result.data.date);

  const transaction = await Transaction.findOneAndUpdate(
    { _id: id, userId: user._id },
    { $set: updates },
    { new: true, runValidators: true },
  ).lean();

  return NextResponse.json({
    success: true,
    data: { ...transaction, id: String(transaction?._id), _id: undefined },
  });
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
    return NextResponse.json({ success: false, error: "Transaction not found" }, { status: 404 });
  }

  await connectDB();
  const transaction = await Transaction.findOneAndDelete({ _id: id, userId: user._id });
  if (!transaction) {
    return NextResponse.json({ success: false, error: "Transaction not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
