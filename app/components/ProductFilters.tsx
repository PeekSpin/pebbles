"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { normalizeProductCategory, productCategories } from "../lib/product-categories";
import "./product-filters.css";

export type ProductFilterValues = {
  category: string;
  color: string;
  size: string;
  preorder: boolean;
};

export function ProductFilters({ initial, colors, onApply, onClose }: {
  initial: ProductFilterValues;
  colors: Array<{ name: string | null; hex: string | null }>;
  onApply: (values: ProductFilterValues) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(() => ({ ...initial, category: normalizeProductCategory(initial.category) }));
  const colorOptions = colors.filter((option): option is { name: string; hex: string | null } => Boolean(option.name));

  useEffect(() => {
    const modal = dialog.current!;
    const previousOverflow = document.body.style.overflow;
    modal.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      modal.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    onApply(draft);
  }

  return (
    <dialog
      ref={dialog}
      id="product-filters"
      className="filter-drawer"
      aria-labelledby="filter-drawer-title"
      onClose={event => {
        if (!event.currentTarget.open) onClose();
      }}
      onKeyDown={event => {
        if (event.key !== "Tab") return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled])");
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }}
      onClick={event => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
      }}
    >
      <form className="filter-drawer-form" onSubmit={submit}>
        <header className="filter-drawer-header">
          <h2 id="filter-drawer-title">Filters</h2>
          <button type="button" className="filter-drawer-close" aria-label="Close filters" autoFocus onClick={onClose}>×</button>
        </header>
        <div className="filter-drawer-content">
          <fieldset className="filter-section">
            <legend>Category</legend>
            <div className="filter-category-list">
              {["", ...productCategories].map(category => (
                <label key={category} className="filter-radio-row">
                  <input type="radio" name="filter-category" value={category} checked={draft.category === category} onChange={() => setDraft(prev => ({ ...prev, category }))} />
                  <span>{category || "All products"}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="filter-section">
            <legend>Colour</legend>
            <label className="filter-radio-row filter-all-colors">
              <input type="radio" name="filter-color" checked={!draft.color} onChange={() => setDraft(prev => ({ ...prev, color: "" }))} />
              <span>All colours</span>
            </label>
            <div className="filter-color-grid">
              {colorOptions.map(option => (
                <label key={option.name + option.hex} className="filter-color-option" title={option.name}>
                  <input type="radio" name="filter-color" className="filter-choice-input" checked={draft.color.toLowerCase() === option.name.toLowerCase()} onChange={() => setDraft(prev => ({ ...prev, color: option.name }))} />
                  <span className="filter-color-chip" style={{ backgroundColor: option.hex || undefined }} aria-hidden="true">{!option.hex && option.name.slice(0, 1)}</span>
                  <span className="filter-color-name">{option.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="filter-section">
            <legend>Size</legend>
            <div className="filter-size-grid">
              {["", "M", "L", "XL", "XXL", "3XL", "One Size"].map(size => (
                <label key={size} className="filter-size-option">
                  <input type="radio" name="filter-size" className="filter-choice-input" checked={draft.size === size} onChange={() => setDraft(prev => ({ ...prev, size }))} />
                  <span>{size || "All sizes"}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="filter-section">
            <legend>Availability</legend>
            <label className="filter-preorder-option">
              <input type="checkbox" checked={draft.preorder} onChange={event => setDraft(prev => ({ ...prev, preorder: event.target.checked }))} />
              <span>Preorder products only</span>
            </label>
          </fieldset>
        </div>
        <footer className="filter-drawer-footer">
          <button type="button" className="filter-reset" onClick={() => setDraft({ category: "", color: "", size: "", preorder: false })}>Clear all</button>
          <button type="submit" className="filter-apply">Apply filters</button>
        </footer>
      </form>
    </dialog>
  );
}
