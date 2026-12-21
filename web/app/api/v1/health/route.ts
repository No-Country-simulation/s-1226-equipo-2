import { NextResponse } from "next/server";

export async function GET() {
  const mode = process.env.API_MODE === "remote" ? "remote" : "mock";

  return NextResponse.json(
    {
      status: "ok",
      mode,
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}