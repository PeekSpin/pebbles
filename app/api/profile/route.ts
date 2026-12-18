import { NextResponse } from "next/server";

import { logUnauthenticatedClerkRequest } from "../../../server/auth/diagnostics";
import { ensureUserProfile } from "../../../server/services/user.service";

export async function GET(request: Request) {
  try {
    const profile = await ensureUserProfile();
    return NextResponse.json({
      id: profile.id,
      name: profile.name,
      email: profile.email,
      role: profile.role
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Authentication required") {
      const requestId = logUnauthenticatedClerkRequest("/api/profile", request.headers);
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401, headers: { "x-request-id": requestId } },
      );
    }

    throw error;
  }
}
