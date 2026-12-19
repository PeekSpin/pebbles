import { asc, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";

import { getDb } from "../../../../../server/db";
import { productImages } from "../../../../../server/db/schema";
import { requireVendor } from "../../../../../server/services/vendor.service";
import { readProductImage } from "../../../../../server/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireVendor();
  } catch (error) {
    if (error instanceof Error && error.message === "Authentication required") {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "Vendor access required") {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }
    throw error;
  }

  let image: { id: string; key: string } | undefined;
  try {
    [image] = await getDb()
      .select({ id: productImages.id, key: productImages.imageUrl })
      .from(productImages)
      .where(isNull(productImages.deletedAt))
      .orderBy(asc(productImages.sortOrder), asc(productImages.id))
      .limit(1);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to query product images";
    console.error("[storage] Image health check could not find a database image", { error: message });
    return NextResponse.json(
      { ok: false, step: "database_lookup", error: message },
      { status: 500 },
    );
  }

  if (!image) {
    return NextResponse.json(
      { ok: false, step: "database_lookup", error: "No active product image was found" },
      { status: 404 },
    );
  }

  try {
    const result = await readProductImage(image.key);
    return NextResponse.json({
      ok: true,
      imageId: image.id,
      contentType: result.contentType,
      bytesRead: result.bytesRead,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Neon Object Storage request failed";
    console.error("[storage] Image health check failed", { imageId: image.id, error: message });
    return NextResponse.json(
      { ok: false, step: "object_read", imageId: image.id, error: message },
      { status: 502 },
    );
  }
}
