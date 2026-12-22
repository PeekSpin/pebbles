import writeExcelFile, { type Row } from "write-excel-file/node";

import type { listOrderExportData } from "../repositories/order-export";

function createSheet(sheet: string, headers: string[], rows: Array<Array<string | number | Date | null>>) {
  const data: Row[] = [
    headers.map((value) => ({ value, fontWeight: "bold" })),
    ...rows.map((row) => row.map((value, index) => {
      if (typeof value === "string") return { value, type: String };
      if (typeof value === "number" && headers[index].endsWith("(INR)")) {
        return { value, type: Number, format: "#,##0.00" };
      }
      return value;
    })),
  ];
  return {
    sheet,
    data,
    stickyRowsCount: 1,
    autoFilter: { from: { row: 1, column: 1 }, to: { row: data.length, column: headers.length } },
    dateFormat: "yyyy-mm-dd hh:mm:ss",
    columns: headers.map((header) => ({ width: header.endsWith("ID") ? 40 : Math.max(header.length + 4, 23) })),
  };
}

export async function createOrderWorkbook(data: Awaited<ReturnType<typeof listOrderExportData>>) {
  const orders = createSheet("Orders", [
    "Order ID", "Order reference", "Status", "Placed (UTC)", "Updated (UTC)",
    "Customer name", "Customer email", "Recipient name", "Phone",
    "Address line 1", "Address line 2", "City", "Pincode",
    "Subtotal (INR)", "Shipping (INR)", "Total (INR)", "Provider order ID",
    "Carrier", "Tracking number", "Tracking URL",
  ], data.orders.map((order) => [
      order.id, "#" + order.id.slice(0, 8).toUpperCase(), order.status, order.createdAt, order.updatedAt,
      order.customerName, order.customerEmail, order.recipientName, order.phone,
      order.addressLine1, order.addressLine2, order.city, order.pincode,
      Number(order.subtotal), Number(order.shippingAmount), Number(order.totalAmount), order.providerOrderId,
      order.shippingCarrier, order.trackingNumber, order.trackingUrl,
  ]));

  const items = createSheet("Order items", [
    "Order ID", "Order item ID", "Product ID", "Variant ID", "Product", "SKU", "Color", "Color hex",
    "Size", "Quantity", "Unit price (INR)",
  ], data.items.map((item) => [
      item.orderId, item.id, item.productId, item.variantId, item.productName, item.sku, item.colorName, item.colorHex,
      item.size, item.quantity, Number(item.unitPrice),
  ]));

  const payments = createSheet("Payments", [
    "Order ID", "Payment ID", "Provider", "Provider payment ID", "Status", "Amount (INR)", "Created (UTC)", "Updated (UTC)",
  ], data.payments.map((payment) => [
      payment.orderId, payment.id, payment.provider, payment.providerPaymentId, payment.status,
      Number(payment.amount), payment.createdAt, payment.updatedAt,
  ]));

  const reviews = createSheet("Payment reviews", [
    "Order ID", "Provider payment ID", "Provider order ID", "Amount (INR)", "Reason", "Created (UTC)", "Updated (UTC)",
  ], data.reviews.map((review) => [
      review.orderId, review.paymentId, review.providerOrderId, Number(review.amount), review.reason,
      review.createdAt, review.updatedAt,
  ]));

  return writeExcelFile([orders, items, payments, reviews]).toBuffer();
}
