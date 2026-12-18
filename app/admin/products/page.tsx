import Link from "next/link";
import { AdminShell, ProductAdminTable } from "../../components/store";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ page?: string; q?: string; saved?: string }> }) {
  const { page, q, saved } = await searchParams;
  return <AdminShell><div className="admin-content"><div className="admin-title"><div><p className="eyebrow">Manage</p><h1>Products</h1></div><Link className="admin-button" href="/admin/products/new">+ Add product</Link></div>{(saved === "updated" || saved === "created") && <p className="form-success" role="status">{saved === "updated" ? "Product changes saved." : "Product created."}</p>}<ProductAdminTable page={Math.max(1, Number(page) || 1)} initialQuery={q ?? ""} /></div></AdminShell>;
}
