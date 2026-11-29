"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { StoreShell } from "../components/store";
import { updateCart } from "../lib/cart";
import { useQuotedCart } from "../lib/use-cart";
import { money } from "../lib/format";
import "./cart.css";

function CartPhoto({ src, name }: { src?: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  return src && !failed ? (
    <img src={src} alt={name} width={110} height={140} onError={() => setFailed(true)} />
  ) : <span className="shopping-cart-image-fallback">Image unavailable</span>;
}

export default function CartPage() {
  const { lines, ready, fresh, error } = useQuotedCart();
  const [loaded, setLoaded] = useState(false);
  useEffect(() => setLoaded(true), []);
  const total = lines.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const itemCount = lines.reduce((sum, item) => sum + item.quantity, 0);
  const quantity = (id: string, count: number) =>
    updateCart(rows => rows.map(item => item.variantId === id ? { ...item, quantity: count } : item));

  return (
    <StoreShell>
      <main className="shopping-cart">
        <header className="shopping-cart-title"><h1>Shopping cart</h1></header>
        <div className="shopping-cart-content">
          {!loaded ? <p className="shopping-cart-empty" role="status">Loading your cart…</p> : lines.length === 0 ? (
            <div className="shopping-cart-empty">
              <h2>Your cart is waiting</h2>
              <p>Find something you love in our collection.</p>
              <Link className="button dark-button" href="/products">Explore the collection <span aria-hidden="true">→</span></Link>
            </div>
          ) : (
            <>
              <div className="shopping-cart-intro">
                <p>{itemCount} {itemCount === 1 ? "item" : "items"} in your cart</p>
                <Link href="/products">Continue shopping <span aria-hidden="true">→</span></Link>
              </div>
              {error && <p className="shopping-cart-alert" role="alert">{error}</p>}
              <table className="shopping-cart-table">
                <caption className="visually-hidden">Products in your shopping cart</caption>
                <thead><tr>
                  <th scope="col">Product</th><th scope="col">Price</th>
                  <th scope="col">Quantity</th><th scope="col">Total</th>
                </tr></thead>
                <tbody>{lines.map(item => (
                  <tr key={item.variantId}>
                    <td className="shopping-cart-product">
                      <div className="shopping-cart-product-content">
                        <Link className="shopping-cart-photo" href={"/products/" + item.productId} aria-label={"View " + item.name}>
                          <CartPhoto key={item.imageUrl ?? item.variantId} src={item.imageUrl} name={item.name} />
                        </Link>
                        <div className="shopping-cart-product-info">
                          <h2><Link href={"/products/" + item.productId}>{item.name}</Link></h2>
                          <p>{[item.colorName, item.size].filter(Boolean).join(" · ")}</p>
                          <p className="shopping-cart-sku">{item.sku}</p>
                          <button className="shopping-cart-remove" type="button" aria-label={"Remove " + item.name + ", " + item.size} onClick={() => quantity(item.variantId, 0)}>Remove</button>
                          {fresh && item.available < item.quantity && (
                            <p className="shopping-cart-stock-warning" role="status">
                              {item.available === 0 ? "This item is currently out of stock." : "Only " + item.available + " available. Reduce the quantity to continue."}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="shopping-cart-unit-price" data-label="Price">{money(item.price)}</td>
                    <td className="shopping-cart-quantity-cell">
                      <div className="shopping-cart-quantity" role="group" aria-label={"Quantity for " + item.name + ", " + item.size}>
                        <button type="button" aria-label={"Decrease quantity for " + item.name + ", " + item.size} disabled={item.quantity <= 1} onClick={() => quantity(item.variantId, item.quantity - 1)}>−</button>
                        <span aria-live="polite" aria-atomic="true">{item.quantity}</span>
                        <button type="button" aria-label={"Increase quantity for " + item.name + ", " + item.size} disabled={!fresh || item.quantity >= item.available} onClick={() => quantity(item.variantId, item.quantity + 1)}>+</button>
                      </div>
                    </td>
                    <td className="shopping-cart-line-total" data-label="Total">{money(item.price * item.quantity)}</td>
                  </tr>
                ))}</tbody>
              </table>
              <div className="shopping-cart-bottom">
                <p className="shopping-cart-refresh" role="status">{!fresh && !error ? "Checking current prices and availability…" : ""}</p>
                <section className="shopping-cart-summary" aria-label="Cart summary">
                  <dl>
                    <div className="shopping-cart-subtotal"><dt>Subtotal</dt><dd>{money(total)}</dd></div>
                    <div className="shopping-cart-shipping"><dt>Shipping</dt><dd>Free</dd></div>
                  </dl>
                  {fresh && !ready && <p className="shopping-cart-checkout-note">Update the unavailable items above to continue to checkout.</p>}
                  {ready ? (
                    <Link className="shopping-cart-checkout" href="/checkout">Proceed to checkout <span aria-hidden="true">→</span></Link>
                  ) : <button type="button" className="shopping-cart-checkout" disabled>Proceed to checkout <span aria-hidden="true">→</span></button>}
                </section>
              </div>
            </>
          )}
        </div>
      </main>
    </StoreShell>
  );
}
