import Link from "next/link";

import { StoreShell } from "../../components/store";
import { money } from "../../lib/format";
import PayPendingOrder from "./PayPendingOrder";
import { findUserOrder } from "../../../server/repositories/product.repository";
import { ensureUserProfile } from "../../../server/services/user.service";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

const statusLabels: Record<string, string> = {
  pending_payment: "Payment pending",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled"
};

const statusSteps = ["confirmed", "shipped", "delivered"];

export default async function OrderDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let profile;
  try {
    profile = await ensureUserProfile();
  } catch (error) {
    if (error instanceof Error && error.message === "Authentication required") {
      redirect(`/login?redirect_url=${encodeURIComponent(`/orders/${id}`)}`);
    }
    throw error;
  }
  const order = await findUserOrder(id, profile.id);
  if (!order) return <StoreShell><div className="account-page"><p className="empty-state">Order not found.</p></div></StoreShell>;
  const activeStep = statusSteps.indexOf(order.status);
  const statusMessage = order.reviews.length ? "Payment received. The shop is reviewing this order." : order.status === "pending_payment" ? "Complete payment to confirm this order." : order.status === "confirmed" ? "Your payment was confirmed and your order is being prepared." : order.status === "shipped" ? "Your order is on its way." : order.status === "delivered" ? "Your order has been delivered." : "This order has been cancelled.";
  return <StoreShell><main className="account-page order-detail-page"><Link href="/orders" className="back-link"><span aria-hidden="true">←</span> All orders</Link><header className="order-detail-heading"><div><p className="eyebrow">Order details</p><h1>Order <em>#{order.id.slice(0, 8).toUpperCase()}</em></h1><p className="order-detail-date">Placed {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month:"long", year:"numeric" })}</p></div><span className={`status ${order.status}`}>{statusLabels[order.status] ?? order.status}</span></header><section className="order-status" aria-labelledby="order-status-heading"><div className="order-status-copy"><p className="eyebrow">Latest update</p><h2 id="order-status-heading">{statusMessage}</h2></div>{order.status === "pending_payment" && !order.reviews.length && <PayPendingOrder orderId={order.id} amount={Number(order.totalAmount)} description={order.items.map(i=>i.productName+" ×"+i.quantity).join(", ")} />}{order.status !== "cancelled" && <ol className="timeline" aria-label="Order progress">{statusSteps.map((step, index) => <li className={index < activeStep ? "complete" : index === activeStep ? "current" : ""} key={step} aria-current={index === activeStep ? "step" : undefined}><span className="timeline-dot" aria-hidden="true">{index < activeStep ? "✓" : ""}</span><span>{statusLabels[step]}</span></li>)}</ol>}</section>{order.status === "shipped" || order.status === "delivered" ? <section className="shipment-card" aria-labelledby="shipment-heading"><div className="shipment-heading"><p className="eyebrow">Delivery tracking</p><h2 id="shipment-heading">{order.status === "delivered" ? "Delivered" : "On the way"}</h2></div><dl><div><dt>Carrier</dt><dd>{order.shippingCarrier ?? "Shipping carrier"}</dd></div><div><dt>Tracking number</dt><dd>{order.trackingNumber ?? "Details arriving soon"}</dd></div></dl>{order.trackingUrl && <a className="shipment-track-link" href={order.trackingUrl} target="_blank" rel="noreferrer">Track shipment <span aria-hidden="true">↗</span></a>}</section> : null}<div className="order-detail-grid"><section className="order-items-section"><h2>Items</h2>{order.items.map((item) => <article className="order-item" key={item.id}><div><h3>{item.productName}</h3><p>{item.colorName && item.colorName+" · "}{item.size ? `Size ${item.size}` : "One size"} · Qty {item.quantity}</p><small>SKU {item.sku}</small></div><strong>{money(Number(item.unitPrice) * item.quantity)}</strong></article>)}</section><section className="order-address-section"><h2>Delivery address</h2><address>{order.address?.recipientName}<br />{order.address?.addressLine1}<br />{order.address?.city}, {order.address?.pincode}<br /><span>Phone: {order.address?.phone}</span></address><div className="order-total"><span>Total</span><strong>{money(Number(order.totalAmount))}</strong></div></section></div></main></StoreShell>;
}
