import { useEffect, useMemo, useState } from "react";
import { PackageOpen } from "lucide-react";
import type { CartItem, Product } from "~/types/catalog";
import { ProductCard } from "~/components/ProductCard";
import { ProductModal } from "~/components/ProductModal";
import { BrandHeader } from "~/components/BrandHeader";
import { CartDrawer } from "~/components/CartDrawer";
import { Toast } from "~/components/Toast";
import {
  addToCart,
  readCart,
  removeFromCart,
  writeCart,
} from "~/lib/cart.client";
import { buildWhatsAppUrl, generateWhatsAppMessage } from "~/lib/whatsapp";

export function CatalogPage({
  storeId,
  storeName,
  whatsappPhone,
  currency,
  initialProducts = [],
}: {
  storeId: string;
  storeName: string;
  whatsappPhone: string;
  currency: string;
  initialProducts?: Product[];
}) {
  const products = initialProducts;
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [toastMessage, setToastMessage] = useState("");
  const [isCartsLoaded, setIsCartsLoaded] = useState(false);

  const handleAddToCart = (product: Product) => {
    setCartItems((prev) => addToCart(prev, product.id));
    setToastMessage(`¡${product.name} agregado al carrito!`);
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

  return (
    <div className="min-h-screen bg-[var(--color-surface)]">
      <BrandHeader
        storeName={storeName}
        onOpenCart={() => setCartOpen(true)}
        cartCount={cartCount}
      />

      <main className="container mx-auto px-4 py-6">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-gray-900">Productos</h1>
            <p className="text-sm text-gray-600">
              Agrega productos al carrito y finaliza por WhatsApp.
            </p>
          </div>
        </div>

        {products.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-gray-200 bg-white px-6 py-16 text-center">
            <PackageOpen className="mx-auto h-10 w-10 text-gray-300" />
            <h2 className="mt-4 text-lg font-semibold text-gray-900">
              Esta tienda aún no tiene productos
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Vuelve pronto o contáctanos por WhatsApp para más información.
            </p>
          </div>
        ) : (
          <section className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                currency={currency}
                onAdd={(e) => {
                  e.stopPropagation();
                  handleAddToCart(product);
                }}
                onClickProduct={() => setSelectedProduct(product)}
              />
            ))}
          </section>
        )}

        <footer className="mt-12 py-6 text-center border-t border-gray-100">
          <p className="text-xs text-gray-500">
            © {new Date().getFullYear()} {storeName}
          </p>
          <a
            href="/"
            className="inline-block mt-2 text-[10px] bg-gray-100 text-gray-500 px-3 py-1 rounded-full hover:bg-gray-200 transition"
          >
            ¿Quieres tener tu propia tienda? 🚀
          </a>
        </footer>
      </main>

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
