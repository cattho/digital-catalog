import { ShoppingBag } from "lucide-react";
import { getStoreInitials } from "~/lib/store-theme";

export function BrandHeader({
  storeName,
  productCount,
  onOpenCart,
  cartCount,
}: {
  storeName: string;
  productCount: number;
  onOpenCart: () => void;
  cartCount: number;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--store-line)] bg-[var(--store-bg)]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--store-ink)] text-[11px] font-black tracking-[0.08em] text-[var(--store-bg)] ring-1 ring-[var(--store-ink)] ring-offset-2 ring-offset-[var(--store-bg)]">
            {getStoreInitials(storeName)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-[var(--store-ink)]">
              {storeName}
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--store-muted)]">
              {productCount > 0
                ? `${productCount} ${productCount === 1 ? "pieza" : "piezas"}`
                : "Colección"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenCart}
          aria-label={`Abrir carrito${cartCount > 0 ? `, ${cartCount} artículos` : ""}`}
          className="relative grid h-11 w-11 place-items-center rounded-full border border-[var(--store-line)] bg-[var(--store-surface)] text-[var(--store-ink)] transition hover:border-[var(--store-ink)] hover:bg-[var(--store-lime)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--store-ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--store-bg)]"
        >
          <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.8} />
          {cartCount > 0 ? (
            <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--store-ink)] px-1 text-[10px] font-bold text-[var(--store-lime)]">
              {cartCount > 99 ? "99+" : cartCount}
            </span>
          ) : null}
        </button>
      </div>
    </header>
  );
}
