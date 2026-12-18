import { ProductDetail } from "../../components/store";
import { findStoreProduct } from "../../../server/repositories/product.repository";

export const dynamic = "force-dynamic";

export default async function ProductPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{color?: string; size?: string}> }) {
  const [{ slug }, { color, size }] = await Promise.all([params, searchParams]);
  const product = await findStoreProduct(slug);
  return product ? <ProductDetail key={[product.id,color,size].join("/")} product={product} initialColor={color} initialSize={size} /> : <p className="empty-state">Product not found.</p>;
}
