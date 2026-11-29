import assert from "node:assert/strict";
import { test } from "node:test";

import { editorColor, editorErrors, productRequest, sizeRows, type BaseFields } from "../app/lib/product-editor";
import { parseBase, parseVariants, validateColors } from "../server/validators/catalog";

function baseForm(isPreorder?: string) {
  const form = new FormData();
  form.set("sku", "PB-TEST-1");
  form.set("name", "Test saree");
  form.set("description", "Handwoven test saree");
  form.set("category", "Sarees");
  form.set("price", "4890");
  if (isPreorder !== undefined) form.set("isPreorder", isPreorder);
  return form;
}

test("product form persists the preorder option in its request", () => {
  assert.equal(productRequest(
    { sku: "PB-TEST-1", name: "Test saree", description: "Handwoven test saree", category: "Sarees", price: "4890" },
    [],
    undefined,
    true,
  ).get("isPreorder"), "true");
});

test("catalog parsing defaults omitted preorder flags to false", () => {
  assert.equal(parseBase(baseForm()).isPreorder, false);
  assert.equal(parseBase(baseForm("true")).isPreorder, true);
  assert.equal(parseBase(baseForm("false")).isPreorder, false);
});

test("catalog parsing rejects malformed preorder flags", () => {
  assert.throws(() => parseBase(baseForm("yes")), /Invalid preorder option/);
});

test("preorder Kurtis retain normal size inventory when created and edited", () => {
  const fields: BaseFields = {
    sku: "PB-KUR-1", name: "Test kurti", description: "Cotton kurti", category: "Kurtis", price: "1200",
  };
  const color = {
    ...editorColor("green"),
    name: "Green",
    variants: [
      { size: "M", sku: "", stockQuantity: 5 },
      { size: "XL", sku: "CUSTOM-XL", stockQuantity: 2, priceOverride: "1300" },
    ],
  };
  assert.deepEqual(sizeRows(color, false).map(row => row.size), ["M", "L", "XL", "XXL", "3XL"]);
  const created = productRequest(fields, [color], undefined, true);
  const normal = productRequest(fields, [color], undefined, false);
  assert.equal(created.get("colors"), normal.get("colors"));
  const [submitted] = JSON.parse(String(created.get("colors")));
  assert.deepEqual(submitted.variants, [
    { size: "M", sku: "PB-KUR-1-Green-M", stockQuantity: 5 },
    { size: "XL", sku: "CUSTOM-XL", stockQuantity: 2, priceOverride: "1300" },
  ]);
  const parsed = { ...submitted, variants: parseVariants(submitted.variants) };
  assert.doesNotThrow(() => validateColors([parsed], parseBase(created).category));
  assert.deepEqual(editorErrors(fields, [color]), {});

  const saved = editorColor("green", {
    ...submitted,
    id: "11111111-1111-4111-8111-111111111111",
    images: [],
    variants: [
      { ...submitted.variants[0], id: "22222222-2222-4222-8222-222222222222" },
      { ...submitted.variants[1], id: "33333333-3333-4333-8333-333333333333" },
    ],
  });
  const edited = { ...saved, variants: saved.variants.map(v => ({ ...v, stockQuantity: v.stockQuantity + 1 })) };
  const preorder = productRequest(fields, [edited], 3, true);
  assert.equal(preorder.get("colors"), productRequest(fields, [edited], 3, false).get("colors"));
  assert.equal(preorder.get("revision"), "3");
  const [changes] = JSON.parse(String(preorder.get("colors")));
  assert.deepEqual(changes.variants.map((v: { id: string; size: string; stockQuantity: number; originalStock: number }) => ({
    id: v.id, size: v.size, stockQuantity: v.stockQuantity, originalStock: v.originalStock,
  })), [
    { id: "22222222-2222-4222-8222-222222222222", size: "M", stockQuantity: 6, originalStock: 5 },
    { id: "33333333-3333-4333-8333-333333333333", size: "XL", stockQuantity: 3, originalStock: 2 },
  ]);
});

test("existing One Size preorder inventory remains editable alongside clothing sizes", () => {
  const color = { ...editorColor("green"), variants: [{ size: "One Size", sku: "LEGACY-ONE", stockQuantity: 7 }] };
  const rows = sizeRows(color, false);
  assert.deepEqual(rows.map(row => row.size), ["M", "L", "XL", "XXL", "3XL", "One Size"]);
  assert.deepEqual(rows.at(-1), color.variants[0]);
});

test("preorder sarees retain the normal single stock row and validation", () => {
  const fields: BaseFields = {
    sku: "PB-SAR-1", name: "Test saree", description: "Cotton saree", category: "Sarees", price: "2000",
  };
  const color = { ...editorColor("blue"), name: "Blue", variants: [{ size: "One Size", sku: "", stockQuantity: 6 }] };
  const preorder = productRequest(fields, [color], undefined, true);
  assert.equal(preorder.get("colors"), productRequest(fields, [color], undefined, false).get("colors"));
  const [submitted] = JSON.parse(String(preorder.get("colors")));
  assert.equal(submitted.variants[0].size, "One Size");
  assert.equal(submitted.variants[0].stockQuantity, 6);
  const parsed = { ...submitted, variants: parseVariants(submitted.variants) };
  assert.doesNotThrow(() => validateColors([parsed], "Sarees"));
  assert.throws(() => validateColors([{ ...parsed, variants: [{ ...parsed.variants[0], size: "M" }] }], "Sarees"), /One Size/);
});
