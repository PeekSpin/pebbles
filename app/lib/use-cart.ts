"use client";
import { useState, useEffect } from "react";
import { CartItem, readCart, readDirectCheckoutItem } from "./cart";
export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  useEffect(() => {
    const sync = () => setItems(readCart(window.localStorage));
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("pebbles-cart-updated", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pebbles-cart-updated", sync);
    };
  }, []);
  return items;
}
type Quote = CartItem & { available: number; imageUrl?: string | null };
export function useQuotedCart(directCheckout = false) {
  const items = useCart();
  const [directItem, setDirectItem] = useState<CartItem[] | null>(null);
  useEffect(() => {
    setDirectItem(
      directCheckout
        ? (() => {
            const item = readDirectCheckoutItem(window.sessionStorage);
            return item ? [item] : [];
          })()
        : null,
    );
  }, [directCheckout]);
  const quoteItems = directCheckout ? directItem ?? [] : items;
  const [state, setState] = useState<{
    source: CartItem[];
    lines: Quote[];
    error: string;
  } | null>(null);
  useEffect(() => {
    if (!quoteItems.length) return;
    const abort = new AbortController();
    fetch("/api/cart/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: quoteItems }),
      signal: abort.signal,
    })
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const quotes: Quote[] = await r.json();
        if (!abort.signal.aborted)
          setState({
            source: quoteItems,
            error: "",
            lines: quoteItems.map((i) => ({
              ...i,
              ...quotes.find((q) => q.variantId === i.variantId),
              quantity: i.quantity,
              available:
                quotes.find((q) => q.variantId === i.variantId)?.available ?? 0,
            })),
          });
      })
      .catch(() => {
        if (!abort.signal.aborted)
          setState({
            source: quoteItems,
            lines: [],
            error:
              "Could not refresh prices and availability. Reload to try again.",
          });
      });
    return () => abort.abort();
  }, [quoteItems]);
  useEffect(() => {
    if (!quoteItems.length) setState(null);
  }, [quoteItems]);
  const fresh = state?.source === quoteItems && !state.error;
  const lines = fresh
    ? state.lines
    : quoteItems.map((i) => ({
        ...i,
        available: 0,
        imageUrl: state?.lines.find(line => line.variantId === i.variantId)?.imageUrl,
      }));
  return {
    lines,
    ready:
      !!fresh &&
      lines.length > 0 &&
      lines.every((i) => i.available >= i.quantity),
    error: state?.source === quoteItems ? state.error : "",
    fresh,
    directCheckoutLoaded: !directCheckout || directItem !== null,
  };
}
