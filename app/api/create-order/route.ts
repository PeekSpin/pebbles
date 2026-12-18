import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { ensureUserProfile } from "../../../server/services/user.service";
import {
  checkoutLines,
  checkoutAddress,
} from "../../../server/validators/checkout";
import { optionalId } from "../../../server/validators/catalog";
import { startCheckout } from "../../../server/repositories/checkout";
import { logUnauthenticatedClerkRequest } from "../../../server/auth/diagnostics";
import {
  paymentError,
  paymentSession,
} from "../../../server/services/razorpay";

export async function POST(request: Request) {
  let step = "load checkout customer";
  try {
    const user = await ensureUserProfile();
    step = "validate checkout request";
    const body = await request.json();
    const checkoutKey = optionalId(body.checkoutKey) ?? randomUUID();
    const items = checkoutLines(body.items ?? [body]);
    const address = checkoutAddress(body.address);
    step = "reserve inventory and create order";
    const order = await startCheckout(
      user.id,
      checkoutKey,
      items,
      address,
    );
    step = "start Razorpay payment session";
    return NextResponse.json(await paymentSession(order));
  } catch (error) {
    const response = paymentError(error, step, 500);
    if (error instanceof Error && error.message === "Authentication required") {
      response.headers.set(
        "x-request-id",
        logUnauthenticatedClerkRequest("/api/create-order", request.headers),
      );
    }
    return response;
  }
}
