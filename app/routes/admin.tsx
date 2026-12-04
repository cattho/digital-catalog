import { useEffect, useState } from "react";
import { data, redirect, useNavigate } from "react-router";
import { supabase } from "~/lib/supabase";
import { createSupabaseServerClient } from "~/lib/supabase.server";
import type { Product } from "~/types/catalog";
import type { Route } from "./+types/admin";
import LoadingSpinner from "~/components/LoadingSpinner";
import { formatMoney } from "~/lib/money";
import {
  DEFAULT_CURRENCY,
  SUPPORTED_CURRENCIES,
  normalizeCurrency,
} from "~/lib/currencies";

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = createSupabaseServerClient(request);
  const { data: authData, error } = await supabase.auth.getUser();

  headers.set("Cache-Control", "private, no-store");

  if (error || !authData.user) {
    throw redirect("/login", { headers });
  }

  return data({}, { headers });
}

// Helper to map
const mapProduct = (row: any): Product => ({
  id: row.id,
  name: row.name,
  price: Number(row.price),
  description: row.description || "",
  imageUrl: row.images?.[0] || row.image_url || "", // Fallback logic
  images: row.images || (row.image_url ? [row.image_url] : []),
});

function emptyProduct(): Product {
  return {
    id: "", // Will be set by DB
    name: "",
    price: 0,
    description: "",
    imageUrl: "",
    images: [],
  };
}

const MAX_PRODUCTS = 15;
const MAX_IMAGES = 5;
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

type ImageItem = {
  id: string;
  type: "existing" | "new";
  url: string;
  file?: File;
};

function createImageId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function AdminRoute() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [profile, setProfile] = useState<any>(null);

  const [draft, setDraft] = useState<Product>(emptyProduct());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const [imageItems, setImageItems] = useState<ImageItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);

  const clearImages = () => {
    imageItems.forEach((item) => {
      if (item.type === "new") URL.revokeObjectURL(item.url);
    });
    setImageItems([]);
  };

  const removeImage = (id: string) => {
    const item = imageItems.find((image) => image.id === id);
    if (item?.type === "new") URL.revokeObjectURL(item.url);
    setImageItems((prev) => prev.filter((image) => image.id !== id));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";

    if (files.length === 0) return;

    const remaining = MAX_IMAGES - imageItems.length;
    if (remaining <= 0) {
      alert(`Máximo ${MAX_IMAGES} imágenes en total.`);
      return;
    }

    const accepted: ImageItem[] = [];
    const rejected: string[] = [];

    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        rejected.push(`${file.name}: no es una imagen`);
        continue;
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        rejected.push(`${file.name}: supera 5 MB`);
        continue;
      }
      if (accepted.length >= remaining) {
        rejected.push(`${file.name}: límite de ${MAX_IMAGES} imágenes`);
        continue;
      }

      accepted.push({
        id: createImageId(),
        type: "new",
        url: URL.createObjectURL(file),
        file,
      });
    }

    if (accepted.length > 0) {
      setImageItems((prev) => [...prev, ...accepted]);
    }
    if (rejected.length > 0) {
      alert(`No se agregaron:\n${rejected.join("\n")}`);
    }
  };

  const uploadImages = async (userId: string, items: ImageItem[]) => {
    const uploaded = new Map<string, string>();

    for (const item of items) {
      if (item.type !== "new" || !item.file) continue;

      const file = item.file;
      const fileExt =
        file.name
          .split(".")
          .pop()
          ?.toLowerCase()
          .replace(/[^a-z0-9]/g, "") || "jpg";
      const fileName = `${userId}/${Date.now()}-${createImageId()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from("products")
        .upload(fileName, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(
          `No se pudo subir "${file.name}": ${uploadError.message}`,
        );
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("products").getPublicUrl(fileName);
      uploaded.set(item.id, publicUrl);
    }

    return uploaded;
  };

  const addProduct = async () => {
    const name = draft.name.trim();
    const description = (draft.description || "").trim();

    if (!name) {
      alert("El nombre del producto es obligatorio.");
      return;
    }
    if (!Number.isFinite(draft.price) || draft.price <= 0) {
      alert("Ingresa un precio mayor a 0.");
      return;
    }
    if (!editingId && products.length >= MAX_PRODUCTS) {
      alert(
        `Has alcanzado el límite de ${MAX_PRODUCTS} productos. Para más espacio, contáctanos.`,
      );
      return;
    }
    if (imageItems.length > MAX_IMAGES) {
      alert(`Máximo ${MAX_IMAGES} imágenes por producto.`);
      return;
    }

    setIsSubmitting(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        navigate("/login");
        return;
      }

      const newItems = imageItems.filter((item) => item.type === "new");
      let uploaded = new Map<string, string>();

      if (newItems.length > 0) {
        setIsUploading(true);
        uploaded = await uploadImages(user.id, newItems);
      }

      const finalImages = imageItems
        .map((item) =>
          item.type === "existing" ? item.url : uploaded.get(item.id),
        )
        .filter((url): url is string => Boolean(url));

      const payload = {
        name,
        price: draft.price,
        description: description || null,
        user_id: user.id,
        images: finalImages,
        image_url: finalImages[0] ?? null,
      };

      if (editingId) {
        const { error, data } = await supabase
          .from("products")
          .update(payload)
          .eq("id", editingId)
          .select()
          .single();

        if (error) throw error;

        setProducts((prev) =>
          prev.map((p) => (p.id === editingId ? mapProduct(data) : p)),
        );
        setEditingId(null);
      } else {
        const { error, data } = await supabase
          .from("products")
          .insert([payload])
          .select()
          .single();

        if (error) throw error;

        setProducts((prev) => [mapProduct(data), ...prev]);
      }

      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
      setDraft(emptyProduct());
      clearImages();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo guardar el producto.",
      );
    } finally {
      setIsUploading(false);
      setIsSubmitting(false);
    }
  };

  const handleEdit = (product: Product) => {
    setDraft(product);
    setEditingId(product.id);
    clearImages();

    const urls = product.images?.length
      ? product.images
      : product.imageUrl
        ? [product.imageUrl]
        : [];
    setImageItems(
      urls.map((url) => ({
        id: createImageId(),
        type: "existing",
        url,
      })),
    );

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelEdit = () => {
    setDraft(emptyProduct());
    setEditingId(null);
    clearImages();
  };

  useEffect(() => {
    const checkUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        navigate("/login");
        return;
      }

      // Fetch Profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      setProfile(profileData);

      // Filtro explícito por dueño además de RLS (defensa en profundidad).
      const { data: productsData, error } = await supabase
        .from("products")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        alert("No se pudieron cargar tus productos: " + error.message);
      } else if (productsData) {
        setProducts(productsData.map(mapProduct));
      }
      setLoading(false);
    };

    checkUser();

    // Listen for auth changes
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "SIGNED_OUT") navigate("/login");
      },
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [navigate]);

  const deleteProduct = async (id: string) => {
    if (!confirm("¿Eliminar producto?")) return;

    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) {
      alert("No se pudo eliminar el producto: " + error.message);
      return;
    }

    setProducts((prev) => prev.filter((p) => p.id !== id));
    if (editingId === id) handleCancelEdit();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const [isEditingProfile, setIsEditingProfile] = useState(false);

  const validateSlug = (slug: string) => {
    const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

    if (slug.length < 3 || slug.length > 40) {
      alert("La URL debe tener entre 3 y 40 caracteres.");
      return false;
    }
    if (!slugRegex.test(slug)) {
      alert(
        "La URL solo puede tener minúsculas, números y guiones (sin espacios ni guiones al inicio o al final).",
      );
      return false;
    }
    return true;
  };

  const validateAndCleanWhatsapp = (number: string) => {
    // Remove +57, spaces, and non-numeric chars
    let clean = number.replace(/\+57/g, "").replace(/\D/g, "");

    // Check if it looks like a valid local number (e.g. 10 digits for mobile)
    if (clean.length < 10) {
      alert(
        "El número de WhatsApp parece incompleto. Asegúrate de poner los 10 dígitos (ej: 3001234567).",
      );
      return null;
    }
    return clean;
  };

  const handleUpdateProfile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const storeName = (formData.get("storeName") as string).trim();
    const slug = (formData.get("slug") as string).trim().toLowerCase();
    const rawWhatsapp = formData.get("whatsapp") as string;
    const currency = normalizeCurrency(formData.get("currency") as string);

    if (!validateSlug(slug)) return;

    const cleanWhatsapp = validateAndCleanWhatsapp(rawWhatsapp);
    if (!cleanWhatsapp) return;

    const { error } = await supabase
      .from("profiles")
      .update({
        store_name: storeName,
        slug: slug,
        whatsapp: cleanWhatsapp,
        currency,
      })
      .eq("id", profile.id);

    if (error) {
      const message = error.message.includes("duplicate key")
        ? "Esa URL ya está en uso. Elige otra."
        : error.message;
      alert("Error al actualizar: " + message);
    } else {
      alert("¡Tienda actualizada!");
      setProfile({
        ...profile,
        store_name: storeName,
        slug: slug,
        whatsapp: cleanWhatsapp,
        currency,
      });
      setIsEditingProfile(false);
    }
  };

  const handleCreateProfile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const storeName = (formData.get("storeName") as string).trim();
    const slug = (formData.get("slug") as string).trim().toLowerCase();
    const rawWhatsapp = formData.get("whatsapp") as string;
    const currency = normalizeCurrency(formData.get("currency") as string);

    if (!validateSlug(slug)) return;

    const cleanWhatsapp = validateAndCleanWhatsapp(rawWhatsapp);
    if (!cleanWhatsapp) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      navigate("/login");
      return;
    }

    const { error } = await supabase.from("profiles").insert({
      id: user.id,
      store_name: storeName,
      slug: slug,
      whatsapp: cleanWhatsapp,
      currency,
    });

    if (error) {
      const message = error.message.includes("duplicate key")
        ? "Esa URL ya está en uso. Elige otra."
        : error.message;
      alert("Error: " + message);
    } else {
      window.location.reload();
    }
  };

  if (loading)
    return (
      <div className="p-10 text-center text-gray-500">
        Cargando...
        <LoadingSpinner />
      </div>
    );

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-surface)] p-4">
        <div className="bg-white p-8 rounded-2xl shadow-lg max-w-md w-full text-center space-y-6">
          <h2 className="text-2xl font-bold text-gray-900">¡Casi listo!</h2>
          <p className="text-gray-600">
            Parece que tu tienda no se configuró correctamente al registrarte.
            Completa estos datos para terminar.
          </p>

          <form onSubmit={handleCreateProfile} className="space-y-4 text-left">
            <div>
              <label className="text-sm font-medium text-gray-800">
                Nombre de tu Tienda
              </label>
              <input
                name="storeName"
                required
                className="block w-full border rounded-lg p-2 mt-1"
                placeholder="Ej. Moda Express"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-800">
                Número de WhatsApp (solo dígitos locales, sin +57)
              </label>
              <input
                name="whatsapp"
                type="tel"
                className="block w-full border rounded-lg p-2 mt-1"
                placeholder="300 123 4567"
              />
              <p className="text-xs text-gray-500 mt-1">
                Ejemplo: 3001234567. El código de país (+57) se agrega
                automáticamente.
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-800">
                Moneda
              </label>
              <select
                name="currency"
                defaultValue={DEFAULT_CURRENCY}
                className="block w-full border rounded-lg p-2 mt-1 bg-white"
              >
                {SUPPORTED_CURRENCIES.map((currency) => (
                  <option key={currency.code} value={currency.code}>
                    {currency.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-800">
                URL deseada
              </label>
              <div className="flex items-center border rounded-lg bg-gray-50 px-3 mt-1">
                <span className="text-gray-500 text-sm">/</span>
                <input
                  name="slug"
                  required
                  minLength={3}
                  maxLength={40}
                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                  title="Solo minúsculas, números y guiones. No puede iniciar ni terminar con guion."
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  onInput={(e) => {
                    e.currentTarget.value = e.currentTarget.value.toLowerCase();
                  }}
                  className="bg-transparent w-full p-2 outline-none"
                  placeholder="moda-express"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition"
            >
              Guardar y Continuar
            </button>
          </form>
          <button
            onClick={handleLogout}
            className="text-gray-500 text-sm underline"
          >
            Cerrar Sesión
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-surface)]">
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur border-b border-gray-200">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-gray-900">
              Admin: {profile?.store_name || "Mi Tienda"}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setIsEditingProfile(true)}
              className="rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              ⚙️ Configurar
            </button>
            <button
              onClick={handleLogout}
              className="rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      {/* Profile Edit Modal */}
      {isEditingProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-900">Editar Tienda</h3>
              <button
                onClick={() => setIsEditingProfile(false)}
                aria-label="Cerrar"
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase text-gray-500">
                  Nombre
                </label>
                <input
                  name="storeName"
                  defaultValue={profile.store_name}
                  required
                  className="block w-full border rounded-xl p-2.5 mt-1 text-gray-900"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-gray-500">
                  Número de WhatsApp (solo dígitos locales, sin +57)
                </label>
                <input
                  name="whatsapp"
                  type="tel"
                  defaultValue={profile.whatsapp || ""}
                  className="block w-full border rounded-xl p-2.5 mt-1 text-gray-900"
                  placeholder="300 123 4567"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Ejemplo: 3001234567. El código (+57) es automático.
                </p>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-gray-500">
                  Moneda
                </label>
                <select
                  name="currency"
                  defaultValue={normalizeCurrency(profile.currency)}
                  className="block w-full border rounded-xl p-2.5 mt-1 text-gray-900 bg-white"
                >
                  {SUPPORTED_CURRENCIES.map((currency) => (
                    <option key={currency.code} value={currency.code}>
                      {currency.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-gray-500">
                  URL (Slug)
                </label>
                <div className="flex items-center border rounded-xl px-3 mt-1 bg-gray-50">
                  <span className="text-gray-400 text-sm">/</span>
                  <input
                    name="slug"
                    defaultValue={profile.slug}
                    required
                    minLength={3}
                    maxLength={40}
                    pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                    title="Solo minúsculas, números y guiones. No puede iniciar ni terminar con guion."
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    onInput={(e) => {
                      e.currentTarget.value =
                        e.currentTarget.value.toLowerCase();
                    }}
                    className="bg-transparent w-full p-2.5 outline-none text-gray-900"
                  />
                </div>
                <p className="text-xs text-orange-600 mt-1">
                  ⚠️ Cuidado: Si cambias esto, tu link anterior dejará de
                  funcionar.
                </p>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  className="flex-1 bg-gray-100 text-gray-800 font-bold py-2.5 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white font-bold py-2.5 rounded-xl hover:bg-blue-700"
                >
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <main className="container mx-auto px-4 py-6 space-y-8">
        {/* Share Section */}
        {profile?.slug && (
          <div className="rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white shadow-lg">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">¡Tu catálogo está listo!</h2>
                <p className="text-blue-100 text-sm mt-1">
                  Comparte este enlace con tus clientes para recibir pedidos en
                  WhatsApp.
                </p>
              </div>
              <div className="flex items-center gap-2 bg-white/10 rounded-xl p-2 pr-4 backdrop-blur-sm border border-white/20">
                <span className="text-xs font-mono select-all px-2">
                  {typeof window !== "undefined" ? window.location.origin : ""}/
                  {profile.slug}
                </span>
                <a
                  href={`/${profile.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-green-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-green-600 transition shadow-sm"
                >
                  Ver Tienda
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Success Message */}
        {showSuccess && (
          <div className="rounded-xl bg-green-50 border border-green-200 p-4 flex items-center gap-3 text-green-800 animate-in fade-in slide-in-from-top-4">
            <span className="text-xl">✅</span>
            <p className="font-medium text-sm">
              Producto guardado exitosamente
            </p>
          </div>
        )}

        {/* Create Product Form */}
        <section className="rounded-2xl border border-gray-200 bg-white p-6 space-y-6 shadow-sm">
          <div className="border-b border-gray-100 pb-4 flex justify-between items-center">
            <div>
              <h3 className="text-lg font-bold text-gray-900">
                {editingId ? "Editar Producto" : "Nuevo Producto"}
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                {editingId
                  ? "Edita la información y guarda cambios."
                  : "Completa la información para agregar al catálogo."}
              </p>
            </div>
            {editingId && (
              <button
                onClick={handleCancelEdit}
                className="text-sm text-red-500 underline"
              >
                Cancelar Edición
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                Nombre <span className="text-red-500">*</span>
              </label>
              <input
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="Ej. Zapatos Deportivos"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                Precio <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={draft.price || ""}
                onChange={(e) =>
                  setDraft({ ...draft, price: Number(e.target.value) })
                }
                placeholder="0.00"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none transition-all"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                Descripción
              </label>
              <textarea
                value={draft.description || ""}
                onChange={(e) =>
                  setDraft({ ...draft, description: e.target.value })
                }
                placeholder="Detalles, tallas, materiales..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none min-h-24 transition-all"
              />
            </div>

            {/* IMAGE UPLOAD SECTION */}
            <div className="space-y-1.5 sm:col-span-2">
              <div className="flex justify-between items-center">
                <label className="block text-xs font-bold uppercase text-gray-500 mb-2 ml-1">
                  Imágenes{" "}
                  <span className="text-green-600 font-normal normal-case">
                    ({imageItems.length}/{MAX_IMAGES})
                  </span>
                </label>
                {imageItems.length > 0 && (
                  <button
                    type="button"
                    onClick={clearImages}
                    disabled={isSubmitting}
                    className="text-[10px] text-red-500 hover:text-red-700 underline mb-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Limpiar
                  </button>
                )}
              </div>
              <div className="space-y-3">
                <div className="flex flex-wrap gap-3">
                  {imageItems.map((image, idx) => (
                    <div
                      key={image.id}
                      className="w-20 h-20 rounded-xl bg-gray-100 relative overflow-hidden border border-gray-200 shadow-sm group"
                    >
                      <img
                        src={image.url}
                        alt={`Imagen ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      {idx === 0 && (
                        <span className="absolute top-1 left-1 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                          Portada
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => removeImage(image.id)}
                        disabled={isSubmitting}
                        aria-label={`Quitar imagen ${idx + 1}`}
                        className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity flex items-center justify-center text-white font-bold disabled:cursor-not-allowed"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  {imageItems.length < MAX_IMAGES && (
                    <label
                      className={`w-20 h-20 rounded-xl border-2 border-dashed border-gray-300 hover:border-green-500 hover:bg-green-50 flex flex-col items-center justify-center cursor-pointer transition-all group active:scale-95 ${
                        isSubmitting ? "pointer-events-none opacity-50" : ""
                      }`}
                    >
                      <span className="text-xl text-gray-400 group-hover:text-green-500 transition-colors">
                        +
                      </span>
                      <span className="text-[9px] text-gray-400">Agregar</span>
                      <input
                        type="file"
                        className="hidden"
                        multiple
                        accept="image/*"
                        onChange={handleFileChange}
                      />
                    </label>
                  )}
                </div>
                <p className="text-[11px] text-gray-500">
                  La primera imagen será la portada. Máximo {MAX_IMAGES}{" "}
                  imágenes de 5 MB cada una.
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => addProduct()}
              disabled={isSubmitting || isUploading}
              className="rounded-xl px-8 py-3 text-sm font-bold bg-gray-900 text-white hover:bg-gray-800 transition active:scale-95 disabled:opacity-50 shadow-lg shadow-gray-200 flex items-center gap-2"
            >
              {isUploading
                ? "Subiendo fotos..."
                : isSubmitting
                  ? "Guardando..."
                  : editingId
                    ? "Guardar Cambios"
                    : "Guardar Producto"}
            </button>
          </div>
        </section>

        {/* Product List */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-gray-900">
              Mis Productos ({products.length}/{MAX_PRODUCTS})
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {products.map((p) => (
              <div
                key={p.id}
                className="group rounded-2xl border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md transition"
              >
                <div className="flex items-start gap-4">
                  {/* Image Preview */}
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-gray-100 border border-gray-200">
                    {p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-gray-400 text-xs">
                        Sin foto
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-gray-900">{p.name}</h4>
                        <p className="text-sm font-medium text-blue-600">
                          {formatMoney(p.price, profile.currency || DEFAULT_CURRENCY)}
                        </p>
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                          {p.description}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(p)}
                          aria-label={`Editar ${p.name}`}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          title="Editar"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => deleteProduct(p.id)}
                          aria-label={`Eliminar ${p.name}`}
                          className="text-red-500 p-2 hover:bg-red-50 rounded-lg transition"
                          title="Eliminar"
                        >
                          {/* Trash Icon */}
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M3 6h18" />
                            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {products.length === 0 && (
              <div className="space-y-4">
                <p className="text-center text-sm text-gray-500 mb-4">
                  Así se verán tus productos cuando los crees:
                </p>
                <div className="opacity-60 pointer-events-none group rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                  <div className="flex items-start gap-4">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-gray-200 flex items-center justify-center">
                      <span className="text-xs text-gray-500">Foto</span>
                    </div>
                    <div className="flex-1 space-y-3">
                      <div className="flex justify-between items-start">
                        <div className="font-semibold text-gray-900 w-3/4 h-6 bg-gray-100 rounded"></div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <div className="h-3 w-12 bg-gray-100 mb-1 rounded"></div>
                          <div className="h-8 w-full bg-gray-50 rounded border border-transparent"></div>
                        </div>
                        <div>
                          <div className="h-3 w-12 bg-gray-100 mb-1 rounded"></div>
                          <div className="h-8 w-full bg-gray-50 rounded border border-transparent"></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
