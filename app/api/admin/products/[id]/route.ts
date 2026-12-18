import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { findProduct } from "../../../../../server/repositories/product.repository";
import { archiveOrStockOut } from "../../../../../server/repositories/catalog-write";
import { handleProductForm, catalogError } from "../../../../../server/services/catalog-form";
import { requireVendor } from "../../../../../server/services/vendor.service";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireVendor();
  const { id } = await params;
  const product = await findProduct(id);
  return product ? NextResponse.json(product) : NextResponse.json({ error: "Product not found" }, { status: 404 });
}

export async function PATCH(request: Request, {params}: {params: Promise<{id:string}>}) {
  await requireVendor();
  const { id } = await params;
  return handleProductForm(request,id);
}

export async function DELETE(_: Request, {params}: {params: Promise<{id:string}>}) {
  await requireVendor();
  const { id } = await params;
  try {
    const result = await archiveOrStockOut(id,true);
    revalidatePath("/"); revalidatePath("/products"); revalidatePath("/products/"+id);
    return NextResponse.json(result);
  } catch (error) { return catalogError(error); }
}
