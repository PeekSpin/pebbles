import "server-only";

import { asc, desc, eq, sql } from "drizzle-orm";
import { getDb } from "../db";
import { orderAddresses, orderItems, orders, paymentReviews, payments, users } from "../db/schema";

export async function listOrderExportData() {
  const db = getDb();
  const [, orderRows, itemRows, paymentRows, reviewRows] = await db.batch([
    db.execute(sql`set transaction isolation level repeatable read, read only`),
    db.select({
      id: orders.id,
      status: orders.status,
      createdAt: orders.createdAt,
      updatedAt: orders.updatedAt,
      customerName: users.name,
      customerEmail: users.email,
      recipientName: orderAddresses.recipientName,
      phone: orderAddresses.phone,
      addressLine1: orderAddresses.addressLine1,
      addressLine2: orderAddresses.addressLine2,
      city: orderAddresses.city,
      pincode: orderAddresses.pincode,
      subtotal: orders.subtotal,
      shippingAmount: orders.shippingAmount,
      totalAmount: orders.totalAmount,
      providerOrderId: orders.providerOrderId,
      shippingCarrier: orders.shippingCarrier,
      trackingNumber: orders.trackingNumber,
      trackingUrl: orders.trackingUrl,
    }).from(orders)
      .leftJoin(users, eq(orders.userId, users.id))
      .leftJoin(orderAddresses, eq(orders.id, orderAddresses.orderId))
      .orderBy(desc(orders.createdAt), desc(orders.id)),
    db.select().from(orderItems).orderBy(asc(orderItems.orderId), asc(orderItems.id)),
    db.select().from(payments).orderBy(asc(payments.orderId), asc(payments.createdAt), asc(payments.id)),
    db.select().from(paymentReviews).orderBy(asc(paymentReviews.orderId), asc(paymentReviews.createdAt), asc(paymentReviews.paymentId)),
  ]);

  return { orders: orderRows, items: itemRows, payments: paymentRows, reviews: reviewRows };
}
