import { useEffect, useState } from "react";
import type { Product } from "~/types/catalog";
import { formatMoney } from "~/lib/money";
import { ProductImage } from "~/components/ProductImage";
import {
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  X,
} from "lucide-react";

export function ProductModal({
  product,
  currency,
  isOpen,
  onClose,
  onAdd,
}: {
  product: Product | null;
  currency: string;
  isOpen: boolean;
  onClose: () => void;
  onAdd: (product: Product) => void;
}) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Resetear el índice cuando cambia el producto
  useEffect(() => {
    setCurrentImageIndex(0);
  }, [product]);

  // Manejar el cierre con la tecla Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Bloquear el scroll del body cuando el modal está abierto
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen || !product) return null;

  const images =
    product.images && product.images.length > 0
      ? product.images
      : product.imageUrl
        ? [product.imageUrl]
        : [];
  const safeImageIndex = Math.min(
    currentImageIndex,
    Math.max(images.length - 1, 0),
  );
  const currentImage = images[safeImageIndex];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <button
        type="button"
        className="store-fade-enter absolute inset-0 bg-[#07120e]/55 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Cerrar detalle del producto"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        className="store-sheet-enter relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[2rem] bg-[var(--store-surface)] shadow-2xl shadow-[#07120e]/40 sm:max-h-[88vh] sm:max-w-4xl sm:flex-row sm:rounded-[2rem]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          autoFocus
          className="absolute right-4 top-4 z-30 grid h-10 w-10 place-items-center rounded-full bg-[var(--store-bg)]/90 text-[var(--store-ink)] shadow-sm backdrop-blur transition hover:bg-[var(--store-lime)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--store-ink)]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="relative aspect-[4/3] max-h-[42dvh] w-full shrink-0 overflow-hidden bg-[var(--store-placeholder)] sm:aspect-auto sm:max-h-none sm:min-h-[480px] sm:w-[52%]">
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 h-2/3 w-2/3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--store-surface)]/60 blur-2xl"
          />
          <ProductImage
            src={currentImage}
            name={product.name}
            className="absolute inset-0 h-full w-full object-contain p-6 sm:p-10"
            loading="eager"
          />

          {images.length > 1 ? (
            <>
              <button
                type="button"
                onClick={() =>
                  setCurrentImageIndex((prev) =>
                    prev === 0 ? images.length - 1 : prev - 1,
                  )
                }
                className="absolute left-3 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[var(--store-surface)]/90 text-[var(--store-ink)] shadow-sm backdrop-blur transition hover:bg-[var(--store-lime)] sm:left-4"
                aria-label="Imagen anterior"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setCurrentImageIndex((prev) =>
                    prev === images.length - 1 ? 0 : prev + 1,
                  )
                }
                className="absolute right-3 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[var(--store-surface)]/90 text-[var(--store-ink)] shadow-sm backdrop-blur transition hover:bg-[var(--store-lime)] sm:right-4"
                aria-label="Siguiente imagen"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-1.5 rounded-full bg-[var(--store-ink)]/20 px-3 py-1.5 backdrop-blur-md">
                {images.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setCurrentImageIndex(index)}
                    className={`h-2 w-2 rounded-full transition-all ${
                      index === safeImageIndex
                        ? "scale-125 bg-[var(--store-ink)]"
                        : "bg-[var(--store-ink)]/35 hover:bg-[var(--store-ink)]/60"
                    }`}
                    aria-label={`Ir a la imagen ${index + 1}`}
                  />
                ))}
              </div>
            </>
          ) : null}
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          <div className="overflow-y-auto px-6 pb-6 pt-7 sm:px-9 sm:pb-8 sm:pt-10">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--store-muted)]">
              Detalle de la pieza
            </p>
            <h2
              id="product-modal-title"
              className="mt-3 text-2xl font-black leading-tight tracking-tight text-[var(--store-ink)] sm:text-3xl"
            >
              {product.name}
            </h2>
            <p className="mt-3 text-xl font-bold text-[var(--store-accent)] sm:text-2xl">
              {formatMoney(product.price, currency)}
            </p>

            {product.description ? (
              <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-[var(--store-muted)]">
                {product.description}
              </p>
            ) : null}
          </div>

          <div className="border-t border-[var(--store-line)] p-4 sm:p-6">
            <button
              type="button"
              onClick={() => {
                onAdd(product);
                onClose();
              }}
              className="flex w-full items-center justify-between gap-3 rounded-full bg-[var(--store-ink)] px-5 py-3.5 text-sm font-semibold text-[var(--store-bg)] transition hover:bg-[var(--store-accent)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--store-ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--store-surface)]"
            >
              <span className="inline-flex items-center gap-2">
                <ShoppingBag className="h-4 w-4" />
                Agregar al carrito
              </span>
              <span className="text-[var(--store-lime)]">
                {formatMoney(product.price, currency)}
              </span>
            </button>
            <p className="mt-2 text-center text-[10px] font-medium text-[var(--store-muted)]">
              El pedido se coordina por WhatsApp.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
