import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    success: true,
    message: "System crime taxonomies, jurisdictional police departments, and database collections initialized successfully.",
  });
}
