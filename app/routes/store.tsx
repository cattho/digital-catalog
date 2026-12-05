import type { Route } from "./+types/store";
import { CatalogPage } from "~/components/CatalogPage";
import { getProductsByUserId, getStoreBySlug } from "~/lib/products.server";
import { redirect } from "react-router";

export function meta({ data }: Route.MetaArgs) {
  const storeName = data?.store?.storeName;

  return [
    { title: storeName ? `${storeName} · Catálogo` : "Tienda no encontrada" },
    {
      name: "description",
      content: storeName
        ? `Explora la colección de ${storeName} y coordina tu pedido por WhatsApp.`
        : "Catálogo digital",
    },
    { name: "theme-color", content: "#f6f2eb" },
  ];
}

export async function loader({ params }: Route.LoaderArgs) {
  const { slug } = params;
  if (!slug) throw redirect("/"); // Should be caught by route config, but safety check

  const store = await getStoreBySlug(slug);

  if (!store) {
    throw new Response("Tienda no encontrada", { status: 404 });
  }

  const products = await getProductsByUserId(store.id);
  const featuredIndex =
    products.length > 0 ? Math.floor(Math.random() * products.length) : 0;

  return { store, products, featuredIndex };
}

export default function StoreRoute({ loaderData }: Route.ComponentProps) {
  const { store, products, featuredIndex } = loaderData;
  return (
    <CatalogPage
      key={store.id}
      storeId={store.id}
      storeName={store.storeName}
      whatsappPhone={store.whatsapp || ""} // Value from DB
      currency={store.currency || "COP"}
      initialProducts={products}
      initialFeaturedIndex={featuredIndex}
    />
  );
}
