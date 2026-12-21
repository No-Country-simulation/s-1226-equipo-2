import { NextResponse } from "next/server";
import { getApiBaseUrl, getApiMode } from "@/lib/api/config";

export async function GET() {
  const mode = getApiMode();
  const baseUrlConfigured = getApiBaseUrl() !== null;

  return NextResponse.json(
    {
      status: "ok",
      mode,
      remote_configured: mode === "remote" ? baseUrlConfigured : null,
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}