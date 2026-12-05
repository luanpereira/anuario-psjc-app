import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/** Block unauthenticated download of migrate-only dump / data assets. */
export function proxy(_request: NextRequest) {
  return new NextResponse(null, { status: 404 });
}

export const config = {
  matcher: ["/data", "/data/:path*"],
};
