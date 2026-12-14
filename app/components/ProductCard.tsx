import { Images, Plus } from "lucide-react";
import type { Product } from "~/types/catalog";
import { formatMoney } from "~/lib/money";
import { getProductImages } from "~/lib/product-images";
import { ProductImage } from "~/components/ProductImage";

export function ProductCard({
  product,
  currency,
  index,
  onAdd,
  onClickProduct,
}: {
  product: Product;
  currency: string;
  index: number;
  onAdd: (event: React.MouseEvent) => void;
  onClickProduct: () => void;
}) {
  const images = getProductImages(product);
  const imageSrc = images[0];
  const imageCount = images.length;

  return (
    <article className="group relative min-w-0">
      <button
        type="button"
        onClick={onClickProduct}
        aria-label={`Ver ${product.name}${
          imageCount > 1 ? ` (${imageCount} fotos)` : ""
        }`}
        className="absolute inset-0 z-0 rounded-[1.5rem] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--store-ink)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--store-bg)]"
      />

      <div className="pointer-events-none relative z-10">
        <div className="relative aspect-square overflow-hidden rounded-[1.35rem] bg-[var(--store-placeholder)] ring-1 ring-[var(--store-line)] sm:rounded-[1.75rem]">
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 h-2/3 w-2/3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--store-surface)]/60 blur-2xl"
          />
          <ProductImage
            src={imageSrc}
            name={product.name}
            className="absolute inset-0 h-full w-full object-contain p-4 transition-transform duration-500 ease-out group-hover:scale-[1.04] sm:p-7"
          />

          <span className="absolute left-3 top-3 rounded-full bg-[var(--store-bg)]/85 px-2 py-1 text-[9px] font-bold tracking-[0.16em] text-[var(--store-muted)] backdrop-blur-sm sm:left-4 sm:top-4">
            {String(index).padStart(2, "0")}
          </span>

          {imageCount > 1 ? (
            <span
              aria-hidden="true"
              className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[var(--store-ink)]/80 px-2 py-1 text-[9px] font-bold tracking-[0.08em] text-[var(--store-bg)] backdrop-blur-sm sm:right-4 sm:top-4"
            >
              <Images className="h-3 w-3" />
              {imageCount}
            </span>
          ) : null}

          <button
            type="button"
            onClick={onAdd}
            aria-label={`Agregar ${product.name} al carrito`}
            className="pointer-events-auto absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-full bg-[var(--store-surface)] text-[var(--store-ink)] shadow-lg shadow-[#10231b]/10 ring-1 ring-[var(--store-line)] transition hover:bg-[var(--store-lime)] hover:ring-[#10231b]/20 active:scale-95 sm:bottom-4 sm:right-4"
          >
            <Plus className="h-[18px] w-[18px]" strokeWidth={2} />
          </button>
        </div>

        <div className="pt-3 sm:pt-4">
          <h3 className="line-clamp-2 min-h-[2.75em] text-[13px] font-semibold leading-snug tracking-tight text-[var(--store-ink)] sm:text-[15px]">
            {product.name}
          </h3>
          <p className="mt-1.5 text-xs font-bold text-[var(--store-accent)] sm:text-sm">
            {formatMoney(product.price, currency)}
          </p>
        </div>
      </div>
    </article>
  );
}
