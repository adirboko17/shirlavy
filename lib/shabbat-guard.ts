import { NextResponse } from "next/server";
import { isShabbatClosed } from "@/lib/shabbat";

/**
 * Server-side Shabbat guard for commerce/lead API routes.
 * Returns a 423 response during Shabbat, or null when the site is open.
 *
 * Test override: SHABBAT_FORCE_CLOSED=1 is honored ONLY outside production
 * deployments (VERCEL_ENV !== "production"), so preview/local runs can verify
 * the closed path. It is inert in production.
 */
export function shabbatForceClosed(): boolean {
  return process.env.VERCEL_ENV !== "production" && process.env.SHABBAT_FORCE_CLOSED === "1";
}

export function shabbatBlock(): NextResponse | null {
  if (!shabbatForceClosed() && !isShabbatClosed()) return null;
  return NextResponse.json(
    { ok: false, reason: "האתר שומר שבת וייפתח שוב בצאת השבת" },
    { status: 423 },
  );
}
