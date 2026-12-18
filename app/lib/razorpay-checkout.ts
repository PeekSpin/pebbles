export const razorpayCheckoutScript = "https://checkout.razorpay.com/v1/checkout.js";

type RazorpayPayment = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

type RazorpaySession = {
  order_id: string;
  local_order_id: string;
  key_id: string;
  amount: number;
  currency: string;
};

declare global {
  interface Window {
    Razorpay?: new (options: {
      key: string;
      amount: number;
      currency: string;
      name: string;
      description: string;
      order_id: string;
      handler: (payment: RazorpayPayment) => void;
      modal: { ondismiss: () => void };
    }) => {
      open: () => void;
      on: (event: "payment.failed", handler: (response: {
        error?: { description?: string };
      }) => void) => void;
    };
  }
}

export async function readRazorpaySession(response: Response): Promise<RazorpaySession> {
  const order = await response.json().catch(() => null) as (Partial<RazorpaySession> & { error?: string }) | null;
  const key = order?.key_id || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  if (!response.ok || !order?.order_id || !order.local_order_id || !order.amount || !order.currency || !key) {
    throw new Error(order?.error ?? "Unable to start payment. Please try again.");
  }
  return {
    order_id: order.order_id,
    local_order_id: order.local_order_id,
    key_id: key,
    amount: order.amount,
    currency: order.currency,
  };
}

export function openRazorpayCheckout(
  order: RazorpaySession,
  description: string,
  onSuccess: (payment: RazorpayPayment) => void,
  onDismiss: () => void,
  onFailure: (message: string) => void,
) {
  if (!window.Razorpay) throw new Error("Payment checkout could not load. Please try again.");
  const checkout = new window.Razorpay({
    key: order.key_id,
    amount: order.amount,
    currency: order.currency,
    name: "Pebbles",
    description,
    order_id: order.order_id,
    handler: onSuccess,
    modal: { ondismiss: onDismiss },
  });
  checkout.on("payment.failed", ({ error }) => {
    onFailure(error?.description || "Payment failed. You can retry in the Razorpay window.");
  });
  checkout.open();
}

export async function verifyRazorpayPayment(payment: RazorpayPayment, orderId: string): Promise<string> {
  const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = payment;
  const response = await fetch("/api/verify-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ razorpay_payment_id, razorpay_order_id, razorpay_signature, local_order_id: orderId }),
  });
  const result = await response.json().catch(() => null) as { success?: boolean; order_id?: string; error?: string } | null;
  if (!response.ok || !result?.success || !result.order_id) {
    throw new Error(result?.error ?? "Payment status could not be confirmed. Check your orders before paying again.");
  }
  return result.order_id;
}
