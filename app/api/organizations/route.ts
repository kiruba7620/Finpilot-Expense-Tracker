import { connectDB } from "@/app/lib/mongodb";
import Organization from "@/app/models/organizations";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/app/lib/current-user";


export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }

  await connectDB();

  const organizations = user.organizationId
    ? await Organization.find({ _id: user.organizationId })
    : [];

  return NextResponse.json({
    success: true,
    data: organizations,
  });
}
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
  }

  await connectDB();
  const organizationData = await Organization.create(await request.json());

  return NextResponse.json({
    success: true,
    data: organizationData,
  });
}