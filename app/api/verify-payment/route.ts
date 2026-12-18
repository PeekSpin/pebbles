import { NextResponse } from "next/server";
import { ensureUserProfile } from "../../../server/services/user.service";
import { findOrderForUser } from "../../../server/repositories/product.repository";
import {
  paymentError,
  processCapture,
  validSignature,
} from "../../../server/services/razorpay";
import { field, InputError, optionalId } from "../../../server/validators/catalog";

export async function POST(request: Request) {
  try {
    const user = await ensureUserProfile();
    const body = await request.json();
    const id = optionalId(body?.local_order_id);
    if (!id) throw new InputError("Missing order ID");
    const paymentId = field(body.razorpay_payment_id, "Razorpay payment ID", 255);
    const orderId = field(body.razorpay_order_id, "Razorpay order ID", 255);
    const signature = field(body.razorpay_signature, "Razorpay signature", 64);
    const order = await findOrderForUser(id, user.id);
    if (!order)
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    const secret = process.env.RAZORPAY_KEY_SECRET;
    const provider = order.providerOrderId;
    if (
      !secret ||
      !provider ||
      provider !== orderId ||
      !validSignature(`${provider}|${paymentId}`, signature, secret)
    )
      throw new InputError("Invalid payment signature");
    const status = await processCapture(provider, paymentId, id);
    if (status === "review")
      return NextResponse.json(
        {
          error:
            "Payment received and sent for review. Please do not pay again.",
          order_id: id,
        },
        { status: 409 },
      );
    return NextResponse.json({ success: true, order_id: id });
  } catch (error) {
    return paymentError(error);
  }
}
