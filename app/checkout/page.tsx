"use client";

import Script from "next/script";
import { useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";

import { StoreShell, useRequireAuth } from "../components/store";
import { useQuotedCart } from "../lib/use-cart";
import { clearDirectCheckoutItem, subtractPurchased, updateCart } from "../lib/cart";
import { money } from "../lib/format";
import {
  openRazorpayCheckout,
  razorpayCheckoutScript,
  readRazorpaySession,
  verifyRazorpayPayment,
} from "../lib/razorpay-checkout";

function CheckoutForm() {
  const searchParams = useSearchParams();
  const directCheckout = searchParams.get("buyNow") === "1";
  const { lines, ready, error: quoteError, directCheckoutLoaded } = useQuotedCart(directCheckout);
  const subtotal = lines.reduce((total, item) => total + item.price * item.quantity, 0);
  const availabilityHref = directCheckout && lines[0] ? `/products/${lines[0].productId}` : "/cart";
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [razorpayReady, setRazorpayReady] = useState(false);
  const requireAuth = useRequireAuth();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!(await requireAuth())) return;
    if (!ready) {
      setError("Review current stock in your cart before paying.");
      return;
    }
    if (!razorpayReady || !window.Razorpay) {
      setError("Payment checkout is still loading. Please try again.");
      return;
    }

    setProcessing(true);
    setError("");
    try {
      const address = {
        recipientName: [form.get("firstName"), form.get("lastName")].join(" ").trim(),
        phone: String(form.get("phone")).trim(),
        addressLine1: String(form.get("address")).trim(),
        city: String(form.get("city")).trim(),
        pincode: String(form.get("pincode")).trim(),
      };
      const items = lines.map(item => ({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
        unitPaise: Math.round(item.price * 100),
      }));
      const fingerprint = JSON.stringify({ items, address });
      const digest = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(fingerprint))),
        value => value.toString(16).padStart(2, "0"),
      ).join("");
      const sessionKey = `pebbles-checkout-${digest}`;
      const checkoutKey = sessionStorage.getItem(sessionKey) || crypto.randomUUID();
      sessionStorage.setItem(sessionKey, checkoutKey);

      const response = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checkoutKey, items, address }),
      });
      const order = await readRazorpaySession(response);
      openRazorpayCheckout(
        order,
        lines.map(item => `${item.name} ×${item.quantity}`).join(", "),
        async payment => {
          setError("");
          try {
            const orderId = await verifyRazorpayPayment(payment, order.local_order_id);
            if (directCheckout) clearDirectCheckoutItem(window.sessionStorage);
            else updateCart(current => subtractPurchased(current, lines));
            sessionStorage.removeItem(sessionKey);
            window.location.href = `/orders/${orderId}`;
          } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Payment status could not be loaded. Check your orders before paying again.");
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

  return (
    <>
      <Script
        src={razorpayCheckoutScript}
        strategy="afterInteractive"
        onReady={() => setRazorpayReady(Boolean(window.Razorpay))}
        onError={() => setError("Payment checkout could not load. Reload the page and try again.")}
      />
      <StoreShell>
        <div className="checkout-page">
          <div>
            <p className="eyebrow">Almost yours</p>
            <h1>Complete your <em>order.</em></h1>
            {error && <p className="form-error" role="alert">{error}</p>}
            {quoteError && <p role="alert">{quoteError}</p>}
            {directCheckout && !directCheckoutLoaded ? (
              <p role="status">Loading your selected product…</p>
            ) : !lines.length ? (
              <p className="empty-state">
                {directCheckout
                  ? "The selected product is no longer available for checkout. Return to the product page and try again."
                  : "Your cart is empty. Add a product before checking out."}
              </p>
            ) : (
              <form onSubmit={submit}>
                <h2>Delivery details</h2>
                <div className="field-row">
                  <label className="field">
                    <span>First name</span>
                    <input name="firstName" required />
                  </label>
                  <label className="field">
                    <span>Last name</span>
                    <input name="lastName" required />
                  </label>
                </div>
                <label className="field">
                  <span>Phone</span>
                  <input name="phone" type="tel" required />
                </label>
                <label className="field">
                  <span>Address</span>
                  <input name="address" required />
                </label>
                <div className="field-row">
                  <label className="field">
                    <span>City</span>
                    <input name="city" required />
                  </label>
                  <label className="field">
                    <span>Pincode</span>
                    <input name="pincode" inputMode="numeric" required />
                  </label>
                </div>
                <h2>Payment method</h2>
                <label className="payment-option">
                  <input type="radio" defaultChecked name="payment" />
                  Razorpay secure checkout
                  <span>Cards, UPI &amp; net banking</span>
                </label>
                <button
                  className="button dark-button"
                  type="submit"
                  disabled={processing || !ready || !razorpayReady}
                >
                  {processing ? "Opening payment..." : razorpayReady ? "Pay securely" : "Loading secure checkout..."}
                  <span>↗</span>
                </button>
              </form>
            )}
          </div>
          {lines.length > 0 && (
            <aside className="checkout-aside">
              <p className="eyebrow">Order summary</p>
              {lines.map(item => (
                <section key={item.variantId}>
                  <h3>{item.name}</h3>
                  <p>{item.colorName} · {item.size} · {item.quantity} × {money(item.price)}</p>
                </section>
              ))}
              {!ready && (
                <a href={availabilityHref}>
                  {directCheckout ? "Review product availability" : "Review availability in your cart"}
                </a>
              )}
              <div><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
              <div><span>Shipping</span><strong>Free</strong></div>
              <hr />
              <div><span>Total</span><strong>{money(subtotal)}</strong></div>
            </aside>
          )}
        </div>
      </StoreShell>
    </>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<main className="checkout-page" role="status">Loading checkout…</main>}>
      <CheckoutForm />
    </Suspense>
  );
}
