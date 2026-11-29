import { NextResponse } from "next/server";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { getDb } from "../../../../server/db";
import {
  products,
  productColors,
  productVariants as v,
  productImages,
} from "../../../../server/db/schema";
import { getProductImageUrl } from "../../../../server/storage";
import { availableStock } from "../../../../server/repositories/inventory";
import { checkoutLines } from "../../../../server/validators/checkout";
import { InputError } from "../../../../server/validators/catalog";
export async function POST(request: Request) {
  try {
    const lines = checkoutLines((await request.json()).items);
    const rows = await getDb()
      .select({
        variantId: v.id,
        productId: products.id,
        name: products.name,
        colorName: productColors.name,
        size: v.size,
        sku: v.sku,
        price: sql<string>`coalesce(${v.priceOverride},${products.price})`,
        available: availableStock,
        imageKey: sql<string | null>`(
          select ${productImages.imageUrl} from ${productImages}
          where ${productImages.productColorId} = ${productColors.id}
            and ${productImages.deletedAt} is null
          order by ${productImages.sortOrder} asc, ${productImages.id} asc
          limit 1
        )`,
      })
      .from(v)
      .innerJoin(products, eq(v.productId, products.id))
      .innerJoin(productColors, eq(v.productColorId, productColors.id))
      .where(
        and(
          inArray(
            v.id,
            lines.map((l) => l.variantId),
          ),
          isNull(v.deletedAt),
          isNull(products.deletedAt),
          isNull(productColors.deletedAt),
        ),
      );
    return NextResponse.json(
      await Promise.all(rows
        .filter((r) =>
          lines.some(
            (l) => l.productId === r.productId && l.variantId === r.variantId,
          ),
        )
        .map(async ({ imageKey, ...row }) => {
          let imageUrl: string | null = null;
          if (imageKey) {
            try {
              imageUrl = await getProductImageUrl(imageKey);
            } catch {
              console.error("[cart] Unable to sign product image");
            }
          }
          return { ...row, price: Number(row.price), imageUrl };
        })),
    );
  } catch (e) {
    if (e instanceof InputError || e instanceof SyntaxError)
      return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
