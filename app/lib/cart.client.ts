import { readJsonFromStorage, writeJsonToStorage } from "~/lib/storage.client";
import type { CartItem } from "~/types/catalog";

const CART_KEY_PREFIX = "catalog_cart_v2";

type CartPayload = {
  items: CartItem[];
};

export function getCartKey(storeId: string) {
  return `${CART_KEY_PREFIX}:${storeId}`;
}

export function readCart(storeId: string): CartItem[] {
  const payload = readJsonFromStorage<CartPayload>(getCartKey(storeId), {
    items: [],
  });
  return Array.isArray(payload.items) ? payload.items : [];
}

export function writeCart(storeId: string, items: CartItem[]) {
  writeJsonToStorage<CartPayload>(getCartKey(storeId), { items });
}

export function addToCart(items: CartItem[], productId: string): CartItem[] {
  const existing = items.find((i) => i.productId === productId);
  if (!existing) return [...items, { productId, quantity: 1 }];
  return items.map((i) =>
    i.productId === productId ? { ...i, quantity: i.quantity + 1 } : i,
  );
}

export function removeFromCart(items: CartItem[], productId: string): CartItem[] {
  const existing = items.find((i) => i.productId === productId);
  if (!existing) return items;
  if (existing.quantity <= 1) return items.filter((i) => i.productId !== productId);
  return items.map((i) =>
    i.productId === productId ? { ...i, quantity: Math.max(1, i.quantity - 1) } : i,
  );
}

export function clearCart(): CartItem[] {
  return [];
}
