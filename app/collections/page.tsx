import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { listProductCategories } from "../../server/repositories/product.repository";
import { StoreShell } from "../components/store";
import { collectionTitleFont } from "../lib/collection-title-font";
import styles from "./collections.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Collections | Pebbles Boutique",
  description: "Browse Pebbles Boutique by category, from sarees and kurtis to tops and kurti sets.",
};

type CategoryTile = { src: string; position?: string; title?: string };

// The numbered collection photos are from Pexels.
const categoryTiles = new Map<string, CategoryTile>([
  ["Tops", { src: "/images/category-tops-floral.jpg", position: "33% center" }],
  ["Sarees", { src: "/images/category-sarees.jpg" }],
  ["Kurtis", { src: "/images/collections/kurtis-35521738.jpg" }],
  ["2 Pcs Kurti Set", { src: "/images/category-co-ord-set.jpg", position: "center 20%", title: "2-Piece Kurti Sets" }],
  ["3 Pcs Kurti Set", { src: "/images/collections/three-piece-kurti-20792010.jpg", title: "3-Piece Kurti Sets" }],
  ["Mul Chanderi", { src: "/images/collections/mul-chanderi-19556879.jpg" }],
  ["Mul cotton", { src: "/images/collections/mul-cotton-28213774.jpg", title: "Mul Cotton" }],
  ["Short Kurti", { src: "/images/collections/short-kurti-31879663.jpg", title: "Short Kurtis" }],
  ["Chikankari kurtis", { src: "/images/collections/chikankari-kurti-28512776.jpg", title: "Chikankari Kurtis" }],
]);

const fallbackTile: CategoryTile = { src: "/images/category-red-kurti.png", position: "center" };

const categoryDisplayOrder = new Map([
  ["2 Pcs Kurti Set", 0],
  ["Chikankari kurtis", 1],
  ["Tops", 3],
]);

export default async function CollectionsPage() {
  const categories = await listProductCategories();
  categories.sort(
    (first, second) => (categoryDisplayOrder.get(first.name) ?? 2) - (categoryDisplayOrder.get(second.name) ?? 2)
  );

  return (
    <StoreShell>
      <main>
        <header className={styles.intro}>
          <Image
            className={styles.introImage}
            src="/images/collections/collections-banner.webp"
            alt=""
            fill
            priority
            sizes="(min-width: 1672px) 1600px, 96vw"
          />
          <div className={styles.introCopy}>
            <h1>Explore Our Collections</h1>
            <p>Discover styles curated for every occasion.</p>
          </div>
        </header>
        <ul className={styles.grid + " " + collectionTitleFont.variable} aria-label="Product categories" role="list">
          {categories.map(({ name }) => {
            const { src, position, title = name } = categoryTiles.get(name) ?? fallbackTile;

            return (
              <li key={name}>
                <Link className={styles.tile} href={{ pathname: "/products", query: { category: name } }}>
                  <Image
                    className={styles.photo}
                    src={src}
                    alt=""
                    fill
                    sizes="(max-width: 1023px) 46vw, (max-width: 1280px) 30vw, 365px"
                    style={position ? { objectPosition: position } : undefined}
                  />
                  <span className={styles.caption}>
                    <span className="collection-tile-title">{title}</span>
                    <span className={styles.arrow} aria-hidden="true">→</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </main>
    </StoreShell>
  );
}
