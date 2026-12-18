import { ProductListing } from "../components/store";
import { listProductColors, listStoreProducts } from "../../server/repositories/product.repository";

export const dynamic = "force-dynamic";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ category?: string; color?: string; size?: string; query?: string; page?: string; preorder?: string }> }) {
  const { category, color, size, query, page: requestedPage, preorder: requestedPreorder } = await searchParams;
  const page = Number(requestedPage) || 1;
  const preorder = requestedPreorder === "true";
  const [result, colors] = await Promise.all([
    listStoreProducts({ category, color, size, query, preorder, page }),
    listProductColors()
  ]);
  return <ProductListing products={result.products} category={category} color={color} size={size} preorder={preorder} colors={colors} query={query} page={result.page} totalPages={result.totalPages} />;
}
