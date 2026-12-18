import { AdminShell } from "../../../../components/store";
import { ProductForm } from "../../../../components/ProductForm";
import { findProduct } from "../../../../../server/repositories/product.repository";
import { getProductImageUrl } from "../../../../../server/storage";

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await findProduct(id);
  if (!product) return <AdminShell><div className="admin-content"><h1>Product not found</h1></div></AdminShell>;
  const productForEdit = {
    ...product,
    colors: await Promise.all(product.colors.map(async color => ({
      ...color, images: await Promise.all(color.images.map(async image => ({
        ...image, imageUrl: await getProductImageUrl(image.imageUrl)
      })))
    })))
  };
  return <AdminShell><ProductForm title="Edit product" button="Save changes" product={productForEdit} /></AdminShell>;
}
