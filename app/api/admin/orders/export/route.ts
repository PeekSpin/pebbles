import { NextResponse } from "next/server";

import { listOrderExportData } from "../../../../../server/repositories/order-export";
import { createOrderWorkbook } from "../../../../../server/services/order-workbook";
import { requireVendor } from "../../../../../server/services/vendor.service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    await requireVendor();
    const workbook = await createOrderWorkbook(await listOrderExportData());
    const date = new Date().toISOString().slice(0, 10);
    return new Response(new Uint8Array(workbook), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="pebbles-orders-${date}.xlsx"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Authentication required") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "Vendor access required") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("Unable to export admin orders.");
    return NextResponse.json({ error: "Unable to export orders" }, { status: 500 });
  }
}
