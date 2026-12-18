import { createHmac, timingSafeEqual } from "node:crypto";
import Razorpay from "razorpay";
import { NextResponse } from "next/server";
import { bindProviderOrder, recordCapture } from "../repositories/checkout";
import { Conflict } from "../repositories/inventory";
import { InputError, uuidPattern } from "../validators/catalog";
import { paise } from "../validators/checkout";

class PaymentConfigurationError extends Error {}

export function gateway() {
  const key_id = process.env.RAZORPAY_KEY_ID,
    key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id) throw new PaymentConfigurationError("RAZORPAY_KEY_ID is missing");
  if (!key_secret) throw new PaymentConfigurationError("RAZORPAY_KEY_SECRET is missing");
  const mode = process.env.RAZORPAY_MODE ?? (process.env.NODE_ENV === "production" ? "live" : "test");
  if (mode !== "test" && mode !== "live")
    throw new PaymentConfigurationError("RAZORPAY_MODE must be test or live");
  const prefix = `rzp_${mode}_`;
  if (!key_id.startsWith(prefix) || key_id.length === prefix.length)
    throw new PaymentConfigurationError(`RAZORPAY_KEY_ID must be a ${mode} mode key`);
  return new Razorpay({ key_id, key_secret });
}
export function validSignature(
  body: string,
  signature: string,
  secret: string,
) {
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
  return timingSafeEqual(
    createHmac("sha256", secret).update(body).digest(),
    Buffer.from(signature, "hex"),
  );
}
export async function paymentSession(
  order: { id: string; totalAmount: string; providerOrderId: string | null },
  api = gateway().orders,
) {
  const amount = paise(order.totalAmount);
  if (!Number.isSafeInteger(amount) || amount < 100) throw new Conflict("Minimum order amount is ₹1");
  let providerId = order.providerOrderId;
  if (!providerId) {
    // Receipt lookup recovers a provider order created before a process crash.
    const find = async () =>
      (await api.all({ receipt: order.id })).items.find(
        (o) =>
          o.receipt === order.id &&
          Number(o.amount) === amount &&
          o.currency === "INR",
      );
    let remote = await find();
    if (!remote) {
      try {
        remote = await api.create({
          amount,
          currency: "INR",
          receipt: order.id,
        });
      } catch (error) {
        remote = await find();
        if (!remote) throw error;
      }
    }
    providerId = await bindProviderOrder(order.id, remote.id);
  }
  return {
    order_id: providerId,
    key_id: process.env.RAZORPAY_KEY_ID,
    amount,
    currency: "INR",
    local_order_id: order.id,
  };
}
export async function processCapture(
  providerId: string,
  paymentId: string,
  expectedId?: string,
  client = gateway(),
) {
  const [remote, payment] = await Promise.all([
    client.orders.fetch(providerId),
    client.payments.fetch(paymentId),
  ]);
  if (
    !remote.receipt ||
    !uuidPattern.test(remote.receipt) ||
    (expectedId && remote.receipt !== expectedId) ||
    payment.order_id !== providerId ||
    payment.id !== paymentId ||
    remote.id !== providerId ||
    remote.currency !== "INR" ||
    payment.currency !== "INR" ||
    Number(payment.amount) !== Number(remote.amount)
  )
    throw new InputError("Payment details do not match the order");
  if (payment.status !== "captured")
    throw new Conflict(
      "Payment is awaiting capture. Check your orders before paying again.",
    );
  return recordCapture(
    remote.receipt,
    providerId,
    paymentId,
    Number(payment.amount),
  );
}
type PaymentFailure = {
  code?: unknown;
  cause?: PaymentFailure;
  sourceError?: PaymentFailure;
  error?: { code?: unknown };
  status?: unknown;
  statusCode?: unknown;
};

function paymentFailureCode(failure: PaymentFailure | null | undefined) {
  // Drizzle, Neon and the Razorpay SDK can wrap the original failure.
  for (let depth = 0; failure && depth < 4; depth++) {
    const code = failure.code ?? failure.error?.code;
    if (typeof code === "string" && /^[A-Z0-9_]{1,64}$/.test(code)) return code;
    failure = failure.cause ?? failure.sourceError;
  }
}

export function paymentError(error: unknown, step?: string, failureStatus = 502) {
  if (error instanceof InputError || error instanceof SyntaxError)
    return NextResponse.json({ error: error.message }, { status: 400 });
  if (error instanceof Conflict)
    return NextResponse.json({ error: error.message }, { status: 409 });
  if (error instanceof Error && error.message === "Authentication required")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const failure = error as PaymentFailure | null | undefined;
  const status = failure?.statusCode ?? failure?.status;
  console.error("Payment operation failed", {
    step,
    code: paymentFailureCode(failure),
    upstreamStatus: typeof status === "number" ? status : undefined,
    configuration: error instanceof PaymentConfigurationError ? error.message : undefined,
  });
  return NextResponse.json(
    {
      error: "Unable to process payment. Check your order before trying again.",
    },
    { status: failureStatus },
  );
}
