import { NextResponse } from "next/server";
import { isAdminAuthenticated, isAuthConfigured } from "@/lib/auth";
import { getStorageHealth } from "@/lib/github";

export const dynamic = "force-dynamic";

export async function GET() {
  const authenticated = isAdminAuthenticated();
  return NextResponse.json({
    authenticated,
    authConfigured: isAuthConfigured(),
    storage: authenticated ? getStorageHealth() : undefined,
  });
}
