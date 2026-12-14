import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Images,
  MessageCircle,
  PackageOpen,
  Shuffle,
} from "lucide-react";
import type { CartItem, Product } from "~/types/catalog";
import { ProductCard } from "~/components/ProductCard";
import { ProductModal } from "~/components/ProductModal";
import { BrandHeader } from "~/components/BrandHeader";
import { CartDrawer } from "~/components/CartDrawer";
import { Toast } from "~/components/Toast";
import { ProductImage } from "~/components/ProductImage";
import {
  addToCart,
  readCart,
  removeFromCart,
  writeCart,
} from "~/lib/cart.client";
import { buildWhatsAppUrl, generateWhatsAppMessage } from "~/lib/whatsapp";
import { formatMoney } from "~/lib/money";
import { getProductImages } from "~/lib/product-images";
import {
  DEFAULT_STORE_THEME,
  getStoreTitleTypography,
  type StoreTheme,
} from "~/lib/store-theme";

export function CatalogPage({
  storeId,
  storeName,
  whatsappPhone,
  currency,
  initialProducts = [],
  initialFeaturedIndex = 0,
  theme: themeOverride,
}: {
  storeId: string;
  storeName: string;
  whatsappPhone: string;
  currency: string;
  initialProducts?: Product[];
  initialFeaturedIndex?: number;
  theme?: Partial<StoreTheme>;
}) {
  const products = initialProducts;
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [toastMessage, setToastMessage] = useState("");
  const [isCartsLoaded, setIsCartsLoaded] = useState(false);
  const [featuredIndex, setFeaturedIndex] = useState(() =>
    products.length > 0
      ? Math.min(Math.max(initialFeaturedIndex, 0), products.length - 1)
      : 0,
  );

  const theme = { ...DEFAULT_STORE_THEME, ...themeOverride };
  const themeStyle = {
    "--store-bg": theme.background,
    "--store-surface": theme.surface,
    "--store-ink": theme.ink,
    "--store-muted": theme.muted,
    "--store-accent": theme.accent,
    "--store-lime": theme.lime,
    "--store-line": theme.line,
    "--store-placeholder": theme.placeholder,
  } as CSSProperties;

  const safeFeaturedIndex =
    products.length > 0 ? featuredIndex % products.length : 0;
  const featuredProduct = products[safeFeaturedIndex];
  const featuredImages = featuredProduct
    ? getProductImages(featuredProduct)
    : [];
  const titleStyle = getStoreTitleTypography(storeName);

  const rotateFeatured = () => {
    if (products.length <= 1) return;

    setFeaturedIndex((current) => {
      let next = current;
      while (next === current) {
        next = Math.floor(Math.random() * products.length);
      }
      return next;
    });
  };

  const handleAddToCart = (product: Product) => {
    setCartItems((prev) => addToCart(prev, product.id));
    setToastMessage(`¡${product.name} agregado al pedido!`);
  };

  useEffect(() => {
    setCartItems(readCart(storeId));
    setIsCartsLoaded(true);
  }, [storeId]);

  useEffect(() => {
    if (isCartsLoaded) {
      writeCart(storeId, cartItems);
    }
  }, [cartItems, isCartsLoaded, storeId]);

  const productsById = useMemo(() => {
    return Object.fromEntries(products.map((p) => [p.id, p])) as Record<
      string,
      Product
    >;
  }, [products]);

  // Filtrar los items del carrito para asegurarnos de contar y mostrar
  // SÓLO los productos que realmente existen actualmente en la base de datos (por si alguno fue eliminado en el admin).
  const validCartItems = useMemo(() => {
    return cartItems.filter((item) => productsById[item.productId] !== undefined);
  }, [cartItems, productsById]);

  // Si detectamos items inválidos cargados desde localStorage, los limpiamos del estado y de localStorage.
  useEffect(() => {
    if (isCartsLoaded && cartItems.length !== validCartItems.length) {
      setCartItems(validCartItems);
      writeCart(storeId, validCartItems);
    }
  }, [isCartsLoaded, cartItems, validCartItems, storeId]);

  const cartCount = validCartItems.reduce((acc, i) => acc + i.quantity, 0);

  const cartTotal = useMemo(() => {
    return validCartItems.reduce((acc, item) => {
      const product = productsById[item.productId];
      if (!product) return acc;
      return acc + product.price * item.quantity;
    }, 0);
  }, [validCartItems, productsById]);

  const onCheckout = () => {
    if (!whatsappPhone) {
      alert(
        "Esta tienda aún no tiene configurado un número para recibir pedidos.",
      );
      return;
    }

    const encoded = generateWhatsAppMessage({
      storeName,
      currency,
      items: validCartItems,
      productsById,
    });

    const url = buildWhatsAppUrl(whatsappPhone, encoded);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const contactUrl = whatsappPhone
    ? buildWhatsAppUrl(
        whatsappPhone,
        encodeURIComponent(
          `Hola, vi la colección de ${storeName} y quiero más información.`,
        ),
      )
    : null;

  return (
    <div
      style={themeStyle}
      className="min-h-screen bg-[var(--store-bg)] font-sans text-[var(--store-ink)] antialiased selection:bg-[var(--store-lime)] selection:text-[var(--store-ink)]"
    >
      <BrandHeader
        storeName={storeName}
        productCount={products.length}
        onOpenCart={() => setCartOpen(true)}
        cartCount={cartCount}
      />

      <main
        className={`mx-auto max-w-6xl px-4 sm:px-6 ${
          cartCount > 0 ? "pb-28 sm:pb-24" : "pb-4"
        }`}
      >
        {!featuredProduct ? (
          <section className="flex min-h-[72vh] flex-col items-center justify-center py-16 text-center">
            <div className="grid h-20 w-20 place-items-center rounded-full bg-[var(--store-surface)] ring-1 ring-[var(--store-line)]">
              <PackageOpen
                className="h-8 w-8 text-[var(--store-muted)]"
                strokeWidth={1.5}
              />
            </div>
            <p className="mt-8 text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--store-muted)]">
              Colección en preparación
            </p>
            <h1 className="mt-4 max-w-xl text-3xl font-black tracking-tight text-[var(--store-ink)] sm:text-5xl">
              Esta tienda aún está tomando forma.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--store-muted)] sm:text-base">
              Muy pronto encontrarás aquí una selección de productos. Mientras
              tanto, puedes escribirnos por WhatsApp.
            </p>
            {contactUrl ? (
              <a
                href={contactUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-7 inline-flex items-center gap-2 rounded-full bg-[var(--store-ink)] px-5 py-3 text-sm font-semibold text-[var(--store-bg)] transition hover:bg-[var(--store-accent)]"
              >
                <MessageCircle className="h-4 w-4" />
                Hablar por WhatsApp
              </a>
            ) : null}
          </section>
        ) : (
          <>
            <section className="pt-10 sm:pt-16 lg:pt-20">
              <div className="grid gap-10 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:items-center lg:gap-14">
                <div
                  className="min-w-0"
                  style={{ containerType: "inline-size" }}
                >
                  <div className="inline-flex items-center gap-2 rounded-full border border-[var(--store-line)] bg-[var(--store-surface)] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--store-muted)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--store-accent)]" />
                    Colección · {products.length}{" "}
                    {products.length === 1 ? "pieza" : "piezas"}
                  </div>

                  <h1
                    style={titleStyle}
                    className="mt-5 text-5xl font-black leading-[0.88] tracking-[-0.06em] text-[var(--store-ink)]"
                  >
                    {storeName}
                  </h1>

                  <p className="mt-6 max-w-md text-sm leading-relaxed text-[var(--store-muted)] sm:text-base">
                    Una selección de productos elegidos para durar. Explora la
                    colección, elige lo que necesitas y coordinamos tu pedido
                    por WhatsApp.
                  </p>

                  <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
                    <a
                      href="#coleccion"
                      className="group inline-flex items-center gap-2 rounded-full bg-[var(--store-ink)] px-5 py-3 text-sm font-semibold text-[var(--store-bg)] transition hover:bg-[var(--store-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--store-ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--store-bg)]"
                    >
                      Ver la colección
                      <ArrowDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
                    </a>

                    {contactUrl ? (
                      <a
                        href={contactUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--store-muted)] transition hover:text-[var(--store-ink)]"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Pedidos por WhatsApp
                      </a>
                    ) : null}
                  </div>
                </div>

                <div className="relative">
                  <div
                    aria-hidden="true"
                    className="absolute -right-4 top-12 h-36 w-36 rounded-full bg-[var(--store-lime)]/60 blur-3xl sm:-right-6 sm:h-52 sm:w-52"
                  />
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(featuredProduct)}
                    aria-label={`Ver ${featuredProduct.name}${
                      featuredImages.length > 1
                        ? ` (${featuredImages.length} fotos)`
                        : ""
                    }`}
                    className="group relative block w-full overflow-hidden rounded-[2rem] bg-[var(--store-placeholder)] text-left shadow-[0_28px_80px_-36px_rgba(16,35,27,0.45)] ring-1 ring-[var(--store-line)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--store-ink)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--store-bg)]"
                  >
                    <div
                      key={featuredProduct.id}
                      className="store-product-enter relative aspect-square sm:aspect-[4/3]"
                    >
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-8 bottom-8 top-8 rounded-full bg-[var(--store-surface)]/60 blur-2xl"
                      />
                      <ProductImage
                        src={featuredImages[0]}
                        name={featuredProduct.name}
                        className="absolute inset-0 h-full w-full object-contain p-6 transition-transform duration-700 ease-out group-hover:scale-[1.03] sm:p-10"
                        loading="eager"
                        fetchPriority="high"
                      />

                      {featuredImages.length > 1 ? (
                        <span
                          aria-hidden="true"
                          className="absolute left-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-[var(--store-bg)]/90 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--store-ink)] shadow-sm backdrop-blur sm:left-5 sm:top-5"
                        >
                          <Images className="h-3.5 w-3.5" />
                          {featuredImages.length} fotos
                        </span>
                      ) : null}

                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#10231b]/95 via-[#10231b]/55 to-transparent p-5 pt-20 sm:p-7">
                        <div className="flex items-end justify-between gap-4">
                          <div className="min-w-0">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/75">
                              Pieza destacada
                            </p>
                            <h2 className="mt-1 line-clamp-3 text-lg font-semibold leading-tight text-white sm:line-clamp-2 sm:text-2xl">
                              {featuredProduct.name}
                            </h2>
                            <p className="mt-1 text-sm font-bold text-[var(--store-lime)]">
                              {formatMoney(featuredProduct.price, currency)}
                            </p>
                          </div>
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--store-lime)] text-[var(--store-ink)] transition-transform duration-300 group-hover:rotate-45 sm:h-11 sm:w-11">
                            <ArrowUpRight className="h-5 w-5" />
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>

                  {products.length > 1 ? (
                    <button
                      type="button"
                      onClick={rotateFeatured}
                      aria-label="Mostrar otra pieza destacada"
                      title="Mostrar otra pieza destacada"
                      className="absolute right-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-[var(--store-bg)]/90 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--store-ink)] shadow-sm backdrop-blur transition hover:bg-[var(--store-lime)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--store-ink)] sm:right-5 sm:top-5"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                      Otra pieza
                    </button>
                  ) : null}
                </div>
              </div>
            </section>

            <section
              id="coleccion"
              className="mt-16 scroll-mt-24 sm:mt-24"
            >
              <div className="flex items-end justify-between gap-4 border-b border-[var(--store-line)] pb-5">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--store-muted)]">
                    Selección
                  </p>
                  <h2 className="mt-2 text-2xl font-black tracking-tight text-[var(--store-ink)] sm:text-3xl">
                    La colección
                  </h2>
                </div>
                <p className="hidden text-xs font-medium text-[var(--store-muted)] sm:block">
                  {products.length}{" "}
                  {products.length === 1 ? "pieza disponible" : "piezas disponibles"}
                </p>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-3">
                {products.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    currency={currency}
                    index={index + 1}
                    onAdd={(event) => {
                      event.stopPropagation();
                      handleAddToCart(product);
                    }}
                    onClickProduct={() => setSelectedProduct(product)}
                  />
                ))}
              </div>
            </section>
          </>
        )}

        <footer className="mt-20 border-t border-[var(--store-line)] py-10 sm:mt-28">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--store-muted)]">
                {storeName}
              </p>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--store-muted)]">
                Pedidos y atención directa por WhatsApp.
              </p>
              {contactUrl ? (
                <a
                  href={contactUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--store-accent)] transition hover:text-[var(--store-ink)]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Escríbenos
                </a>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-xs font-semibold">
              <span className="text-[var(--store-muted)]">
                © {new Date().getFullYear()} {storeName}
              </span>
              <a
                href="/"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--store-line)] bg-[var(--store-surface)] px-3.5 py-2 text-[var(--store-ink)] transition hover:border-[var(--store-ink)] hover:bg-[var(--store-lime)]"
              >
                Crea tu catálogo
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </footer>
      </main>

      {cartCount > 0 && !cartOpen ? (
        <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 sm:bottom-6 sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Ver pedido: ${cartCount} artículos, total ${formatMoney(cartTotal, currency)}`}
            className="group flex w-full max-w-sm items-center justify-between gap-4 rounded-full bg-[var(--store-ink)] py-3 pl-5 pr-3 text-[var(--store-bg)] shadow-2xl shadow-[#10231b]/25 ring-1 ring-white/10 transition hover:bg-[var(--store-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--store-ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--store-bg)] sm:w-auto sm:min-w-[320px]"
          >
            <span className="flex items-center gap-2.5 text-sm font-semibold">
              <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[var(--store-lime)] px-1.5 text-[11px] font-black text-[var(--store-ink)]">
                {cartCount}
              </span>
              Ver pedido
            </span>
            <span className="flex items-center gap-2">
              <span className="text-sm font-bold text-[var(--store-lime)]">
                {formatMoney(cartTotal, currency)}
              </span>
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10 transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" />
              </span>
            </span>
          </button>
        </div>
      ) : null}

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={validCartItems}
        productsById={productsById}
        currency={currency}
        onAdd={(productId) =>
          setCartItems((prev) => addToCart(prev, productId))
        }
        onRemove={(productId) =>
          setCartItems((prev) => removeFromCart(prev, productId))
        }
        onClear={() => setCartItems([])}
        onCheckout={onCheckout}
      />

      <ProductModal
        product={selectedProduct}
        currency={currency}
        isOpen={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAdd={handleAddToCart}
      />

      <Toast
        message={toastMessage}
        isVisible={!!toastMessage}
        onClose={() => setToastMessage("")}
      />
    </div>
  );
}
