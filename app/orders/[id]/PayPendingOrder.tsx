"use client";

import Script from "next/script";
import { useState } from "react";

import { money } from "../../lib/format";
import { openRazorpayCheckout, razorpayCheckoutScript, readRazorpaySession, verifyRazorpayPayment } from "../../lib/razorpay-checkout";

export default function PayPendingOrder({ orderId, amount, description }: { orderId: string; amount: number; description: string }) {
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const pay = async () => {
    if (!window.Razorpay) {
      setError("Payment checkout is still loading. Please try again.");
      return;
    }
    setProcessing(true);
    setError("");
    try {
      const response = await fetch(`/api/orders/${orderId}/payment`, { method: "POST" });
      const paymentOrder = await readRazorpaySession(response);
      openRazorpayCheckout(
        paymentOrder,
        description,
        async (payment) => {
          setError("");
          try {
            await verifyRazorpayPayment(payment, orderId);
            window.location.reload();
          } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Payment verification failed. Please contact support.");
            setProcessing(false);
          }
        },
        () => setProcessing(false),
        setError,
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to start payment");
      setProcessing(false);
    }
  };

  return <><Script src={razorpayCheckoutScript} strategy="afterInteractive" onError={() => setError("Payment checkout could not load. Reload the page and try again.")} /><button className="button dark-button" type="button" onClick={pay} disabled={processing}>{processing ? "Opening payment..." : `Pay ${money(amount)}`} <span>↗</span></button>{error && <p className="form-error" role="alert">{error}</p>}</>;
}
