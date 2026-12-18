import { NextResponse } from "next/server";

import { archiveOrStockOut } from "../../../../../../server/repositories/catalog-write";
import { catalogError } from "../../../../../../server/services/catalog-form";
import { requireVendor } from "../../../../../../server/services/vendor.service";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireVendor();
  const { id } = await params;
  try { return NextResponse.json(await archiveOrStockOut(id,false)); }
  catch(error) { return catalogError(error); }
}
