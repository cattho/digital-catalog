import { useEffect, useMemo } from "react";
import type { CartItem, Product } from "~/types/catalog";
import { formatMoney } from "~/lib/money";
import { getProductImages } from "~/lib/product-images";
import { ProductImage } from "~/components/ProductImage";
import {
  ArrowUpRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";

export function CartDrawer({
  open,
  onClose,
  items,
  productsById,
  currency,
  onAdd,
  onRemove,
  onClear,
  onCheckout,
}: {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  productsById: Record<string, Product>;
  currency: string;
  onAdd: (productId: string) => void;
  onRemove: (productId: string) => void;
  onClear: () => void;
  onCheckout: () => void;
}) {
  const total = useMemo(() => {
    return items.reduce((acc, item) => {
      const p = productsById[item.productId];
      if (!p) return acc;
      return acc + p.price * item.quantity;
    }, 0);
  }, [items, productsById]);

  const count = items.reduce((acc, item) => acc + item.quantity, 0);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        className="store-fade-enter absolute inset-0 bg-[#07120e]/50 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Cerrar carrito"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        className="store-drawer-enter absolute inset-x-0 bottom-0 flex max-h-[90dvh] flex-col overflow-hidden rounded-t-[2rem] bg-[var(--store-surface)] shadow-2xl shadow-[#07120e]/35 sm:inset-y-0 sm:left-auto sm:right-0 sm:h-full sm:max-h-none sm:w-full sm:max-w-md sm:rounded-none sm:rounded-l-[2rem]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--store-line)] px-5 py-5 sm:px-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--store-muted)]">
              Tu selección
            </p>
            <h2
              id="cart-title"
              className="mt-1 text-xl font-black tracking-tight text-[var(--store-ink)]"
            >
              Tu pedido{" "}
              <span className="font-semibold text-[var(--store-muted)]">
                ({count})
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-1">
            {items.length > 0 ? (
              <button
                type="button"
                onClick={onClear}
                aria-label="Vaciar carrito"
                className="grid h-9 w-9 place-items-center rounded-full text-[var(--store-muted)] transition hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar carrito"
              autoFocus
              className="grid h-9 w-9 place-items-center rounded-full bg-[var(--store-bg)] text-[var(--store-ink)] transition hover:bg-[var(--store-lime)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--store-ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <div className="grid h-16 w-16 place-items-center rounded-full bg-[var(--store-bg)] text-[var(--store-muted)]">
                <ShoppingBag className="h-7 w-7" strokeWidth={1.5} />
              </div>
              <p className="mt-5 text-base font-bold text-[var(--store-ink)]">
                Tu pedido está vacío
              </p>
              <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-[var(--store-muted)]">
                Explora la colección y agrega las piezas que te gusten.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 rounded-full bg-[var(--store-ink)] px-5 py-2.5 text-xs font-semibold text-[var(--store-bg)] transition hover:bg-[var(--store-accent)]"
              >
                Explorar la colección
              </button>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => {
                const product = productsById[item.productId];
                if (!product) return null;

                return (
                  <li
                    key={item.productId}
                    className="flex gap-3 rounded-2xl border border-[var(--store-line)] bg-[var(--store-bg)]/50 p-3"
                  >
                    <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-[var(--store-placeholder)]">
                      <ProductImage
                        src={getProductImages(product)[0]}
                        name={product.name}
                        className="h-full w-full object-contain p-1.5"
                        fallbackTextClassName="text-xs"
                      />
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                      <div>
                        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--store-ink)]">
                          {product.name}
                        </h3>
                        <p className="mt-0.5 text-xs font-bold text-[var(--store-accent)]">
                          {formatMoney(product.price, currency)}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-full border border-[var(--store-line)] bg-[var(--store-surface)] p-0.5">
                          <button
                            type="button"
                            onClick={() => onRemove(product.id)}
                            aria-label={`Quitar una unidad de ${product.name}`}
                            className="grid h-7 w-7 place-items-center rounded-full text-[var(--store-ink)] transition hover:bg-[var(--store-bg)]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-bold tabular-nums text-[var(--store-ink)]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onAdd(product.id)}
                            aria-label={`Agregar una unidad de ${product.name}`}
                            className="grid h-7 w-7 place-items-center rounded-full text-[var(--store-ink)] transition hover:bg-[var(--store-bg)]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <span className="text-xs font-bold text-[var(--store-ink)]">
                          {formatMoney(product.price * item.quantity, currency)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {items.length > 0 ? (
          <div className="border-t border-[var(--store-line)] bg-[var(--store-surface)] px-5 py-5 sm:px-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--store-muted)]">
                  Total
                </p>
                <p className="mt-1 text-2xl font-black tracking-tight text-[var(--store-ink)]">
                  {formatMoney(total, currency)}
                </p>
              </div>
              <p className="text-right text-[10px] leading-relaxed text-[var(--store-muted)]">
                Pedido sin pago
                <br />
                en línea
              </p>
            </div>

            <button
              type="button"
              disabled={items.length === 0}
              onClick={onCheckout}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--store-ink)] px-5 py-3.5 text-sm font-semibold text-[var(--store-bg)] transition hover:bg-[var(--store-accent)] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--store-ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--store-surface)]"
            >
              Finalizar por WhatsApp
              <ArrowUpRight className="h-4 w-4" />
            </button>
            <p className="mt-2.5 text-center text-[10px] font-medium text-[var(--store-muted)]">
              Te contactaremos para confirmar disponibilidad y entrega.
            </p>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
