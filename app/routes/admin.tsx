import { useEffect, useRef, useState } from "react";
import { data, redirect, useNavigate } from "react-router";
import { applyNoStoreHeaders } from "~/lib/cache";
import { supabase } from "~/lib/supabase";
import { createSupabaseServerClient } from "~/lib/supabase.server";
import type { Product } from "~/types/catalog";
import type { Route } from "./+types/admin";
import LoadingSpinner from "~/components/LoadingSpinner";
import { formatMoney } from "~/lib/money";
import {
  buildStateCaption,
  generateStateImage,
  MAX_STATE_IMAGE_PRODUCTS,
  STATE_IMAGE_HEIGHT,
  STATE_IMAGE_WIDTH,
} from "~/lib/state-image";
import {
  DEFAULT_CURRENCY,
  SUPPORTED_CURRENCIES,
  normalizeCurrency,
} from "~/lib/currencies";
import { normalizePhoneForStorage } from "~/lib/phone";
import {
  clearGoogleSignupIntent,
  readGoogleSignupIntent,
  type GoogleSignupIntent,
} from "~/lib/oauth-intent";
import {
  generateQrImage,
  QR_IMAGE_HEIGHT,
  QR_IMAGE_WIDTH,
} from "~/lib/qr-image";
import { LEGAL_VERSION } from "~/lib/site";
import { getStoreSlugError } from "~/lib/store-slug";
import PhoneInput from "~/components/PhoneInput";
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  ImagePlus,
  Images,
  Link2,
  Loader2,
  LogOut,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  QrCode,
  Settings,
  Share2,
  Smartphone,
  Sparkles,
  Store,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = createSupabaseServerClient(request);
  const { data: authData, error } = await supabase.auth.getUser();

  applyNoStoreHeaders(headers);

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
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

type ImageItem = {
  id: string;
  type: "existing" | "new";
  url: string;
  file?: File;
};

type AdminSection = "products" | "share" | "settings";

const NAV_ITEMS = [
  { id: "products", label: "Productos", icon: Package },
  { id: "share", label: "Compartir", icon: Share2 },
  { id: "settings", label: "Configuración", icon: Settings },
] as const;

function createImageId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return Math.random().toString(36).slice(2);
}

export default function AdminRoute() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [needsLegalAcceptance, setNeedsLegalAcceptance] = useState(false);
  const [isAcceptingLegal, setIsAcceptingLegal] = useState(false);
  const [legalAcceptanceError, setLegalAcceptanceError] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [pendingGoogleIntent, setPendingGoogleIntent] =
    useState<GoogleSignupIntent | null>(null);

  const [draft, setDraft] = useState<Product>(emptyProduct());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const [imageItems, setImageItems] = useState<ImageItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);

  const [activeSection, setActiveSection] = useState<AdminSection>("products");
  const [storeOrigin, setStoreOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [slugPreview, setSlugPreview] = useState("");

  const [selectedStateProductIds, setSelectedStateProductIds] = useState<
    string[]
  >([]);
  const [isGeneratingState, setIsGeneratingState] = useState(false);
  const [statePreview, setStatePreview] = useState<{
    url: string;
    blob: Blob;
  } | null>(null);
  const [stateCaption, setStateCaption] = useState("");
  const [stateFeedback, setStateFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [isSharingState, setIsSharingState] = useState(false);
  const [captionCopied, setCaptionCopied] = useState(false);
  const [canShareStateFiles, setCanShareStateFiles] = useState(false);
  const statePreviewUrlRef = useRef<string | null>(null);

  const [qrPreview, setQrPreview] = useState<{
    url: string;
    blob: Blob;
  } | null>(null);
  const [isGeneratingQr, setIsGeneratingQr] = useState(false);
  const [qrError, setQrError] = useState("");
  const [qrFeedback, setQrFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [isSharingQr, setIsSharingQr] = useState(false);
  const [qrRefreshKey, setQrRefreshKey] = useState(0);
  const qrPreviewUrlRef = useRef<string | null>(null);
  const googleIntentHandledRef = useRef(false);

  useEffect(() => {
    setStoreOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (profile?.slug) setSlugPreview(profile.slug);
  }, [profile?.slug]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeSection]);

  useEffect(() => {
    setSelectedStateProductIds((previous) => {
      const next = previous.filter((id) =>
        products.some((product) => product.id === id),
      );
      return next.length === previous.length ? previous : next;
    });
  }, [products]);

  useEffect(() => {
    return () => {
      if (statePreviewUrlRef.current) {
        URL.revokeObjectURL(statePreviewUrlRef.current);
        statePreviewUrlRef.current = null;
      }
      if (qrPreviewUrlRef.current) {
        URL.revokeObjectURL(qrPreviewUrlRef.current);
        qrPreviewUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (activeSection !== "share" || !storeOrigin || !profile?.slug) return;

    let cancelled = false;
    const storeUrl = `${storeOrigin}/${profile.slug}`;

    if (qrPreviewUrlRef.current) {
      URL.revokeObjectURL(qrPreviewUrlRef.current);
      qrPreviewUrlRef.current = null;
    }
    setQrPreview(null);
    setQrError("");
    setQrFeedback(null);
    setIsGeneratingQr(true);

    generateQrImage({
      storeName: profile.store_name || "Mi tienda",
      storeUrl,
    })
      .then((blob) => {
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        qrPreviewUrlRef.current = url;
        setQrPreview({ url, blob });
      })
      .catch((error) => {
        if (cancelled) return;
        setQrError(
          error instanceof Error
            ? error.message
            : "No se pudo generar el código QR.",
        );
      })
      .finally(() => {
        if (!cancelled) setIsGeneratingQr(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeSection,
    storeOrigin,
    profile?.slug,
    profile?.store_name,
    qrRefreshKey,
  ]);

  useEffect(() => {
    if (typeof navigator === "undefined" || typeof File === "undefined") {
      return;
    }

    try {
      const probe = new File([new Blob()], "estado.png", {
        type: "image/png",
      });
      setCanShareStateFiles(
        typeof navigator.share === "function" &&
          typeof navigator.canShare === "function" &&
          navigator.canShare({ files: [probe] }),
      );
    } catch {
      setCanShareStateFiles(false);
    }
  }, []);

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
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        rejected.push(`${file.name}: usa JPG, PNG o WebP`);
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
      const fileName = `${userId}/${createImageId()}.${fileExt}`;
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

      setIsProductModalOpen(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
      setDraft(emptyProduct());
      clearImages();
      window.scrollTo({ top: 0, behavior: "smooth" });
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
  };

  const handleCancelEdit = () => {
    setDraft(emptyProduct());
    setEditingId(null);
    clearImages();
  };

  const openCreateProductModal = () => {
    handleCancelEdit();
    setIsProductModalOpen(true);
  };

  const openEditProductModal = (product: Product) => {
    handleEdit(product);
    setIsProductModalOpen(true);
  };

  const closeProductModal = () => {
    if (isSubmitting) return;
    setIsProductModalOpen(false);
    handleCancelEdit();
  };

  useEffect(() => {
    if (!isProductModalOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeProductModal();
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isProductModalOpen, isSubmitting, imageItems]);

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

      let currentUser = user;
      let legalVersion = currentUser.user_metadata?.legal_acceptance_version as
        | string
        | undefined;

      // Si viene de "Crear tienda" con Google, recupera el slug y la
      // aceptación legal elegidos antes de salir hacia Google.
      const pendingIntent = googleIntentHandledRef.current
        ? null
        : readGoogleSignupIntent();

      if (pendingIntent) {
        googleIntentHandledRef.current = true;

        if (
          legalVersion !== LEGAL_VERSION &&
          pendingIntent.legalVersion === LEGAL_VERSION
        ) {
          const { data: updatedUser, error: legalError } =
            await supabase.auth.updateUser({
              data: {
                ...currentUser.user_metadata,
                legal_acceptance_version: LEGAL_VERSION,
                legal_accepted_at: pendingIntent.acceptedAt,
              },
            });

          if (!legalError && updatedUser.user) {
            currentUser = updatedUser.user;
            legalVersion = LEGAL_VERSION;
          }
        }
      }

      setNeedsLegalAcceptance(legalVersion !== LEGAL_VERSION);

      // Fetch Profile
      let { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", currentUser.id)
        .single();

      if (pendingIntent && profileData) {
        const fallbackSlug = `tienda-${currentUser.id.slice(0, 8)}`;
        const isAutoCreatedProfile =
          profileData.slug === fallbackSlug &&
          (profileData.store_name === "Mi Tienda" || !profileData.store_name);

        if (isAutoCreatedProfile && !getStoreSlugError(pendingIntent.slug)) {
          const { data: updatedProfile, error: updateError } = await supabase
            .from("profiles")
            .update({
              slug: pendingIntent.slug,
              store_name: pendingIntent.storeName,
              currency: normalizeCurrency(pendingIntent.currency),
            })
            .eq("id", currentUser.id)
            .select("*")
            .single();

          if (!updateError && updatedProfile) {
            profileData = updatedProfile;
          }
        }
      }

      if (pendingIntent) {
        if (profileData) {
          clearGoogleSignupIntent();
        } else {
          setPendingGoogleIntent(pendingIntent);
        }
      }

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

  const handleAcceptLegal = async () => {
    setIsAcceptingLegal(true);
    setLegalAcceptanceError("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Tu sesión ya no está disponible. Vuelve a iniciar sesión.");
      }

      const { error } = await supabase.auth.updateUser({
        data: {
          ...user.user_metadata,
          legal_acceptance_version: LEGAL_VERSION,
          legal_accepted_at: new Date().toISOString(),
        },
      });

      if (error) throw error;
      setNeedsLegalAcceptance(false);
    } catch (error) {
      setLegalAcceptanceError(
        error instanceof Error
          ? error.message
          : "No pudimos guardar tu aceptación. Intenta de nuevo.",
      );
    } finally {
      setIsAcceptingLegal(false);
    }
  };

  const validateSlug = (slug: string) => {
    const error = getStoreSlugError(slug);
    if (error) {
      alert(error);
      return false;
    }
    return true;
  };

  const validateAndCleanWhatsapp = (number: string) => {
    const { e164 } = normalizePhoneForStorage(number);

    if (!e164) {
      alert(
        "Ingresa un número de WhatsApp válido. Elige el país y escribe el número local, sin el código de país.",
      );
      return null;
    }

    return e164;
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

    setIsSavingProfile(true);
    setProfileFeedback(null);

    try {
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
        setProfileFeedback({
          type: "error",
          message: "No se pudo guardar: " + message,
        });
      } else {
        setProfile({
          ...profile,
          store_name: storeName,
          slug: slug,
          whatsapp: cleanWhatsapp,
          currency,
        });
        setSlugPreview(slug);
        setProfileFeedback({
          type: "success",
          message: "Cambios guardados correctamente.",
        });
        window.setTimeout(() => setProfileFeedback(null), 4000);
      }
    } finally {
      setIsSavingProfile(false);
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
      clearGoogleSignupIntent();
      window.location.reload();
    }
  };

  const storeUrl = profile?.slug ? `${storeOrigin}/${profile.slug}` : "";

  const copyStoreLink = async () => {
    if (!profile?.slug) return;
    const url = `${window.location.origin}/${profile.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      alert(
        "No se pudo copiar el enlace. Puedes copiarlo manualmente desde el campo.",
      );
    }
  };

  const shareCatalogOnWhatsApp = () => {
    if (!profile?.slug) return;
    const url = `${window.location.origin}/${profile.slug}`;
    const message = `¡Hola! Te comparto el catálogo de ${
      profile.store_name || "mi tienda"
    }: ${url} — Puedes hacer tu pedido directamente por WhatsApp.`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const selectedStateProducts = selectedStateProductIds
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is Product => Boolean(product));

  const resetStatePreview = () => {
    if (statePreviewUrlRef.current) {
      URL.revokeObjectURL(statePreviewUrlRef.current);
      statePreviewUrlRef.current = null;
    }
    setStatePreview(null);
    setStateCaption("");
    setCaptionCopied(false);
  };

  const toggleStateProduct = (productId: string) => {
    setStateFeedback(null);

    if (selectedStateProductIds.includes(productId)) {
      setSelectedStateProductIds((previous) =>
        previous.filter((id) => id !== productId),
      );
      resetStatePreview();
      return;
    }

    if (selectedStateProductIds.length >= MAX_STATE_IMAGE_PRODUCTS) {
      setStateFeedback({
        type: "error",
        message: `Puedes seleccionar hasta ${MAX_STATE_IMAGE_PRODUCTS} productos por imagen.`,
      });
      return;
    }

    setSelectedStateProductIds((previous) => [...previous, productId]);
    resetStatePreview();
  };

  const clearStateSelection = () => {
    setSelectedStateProductIds([]);
    resetStatePreview();
    setStateFeedback(null);
  };

  const handleGenerateStateImage = async () => {
    if (!profile?.slug) return;

    if (selectedStateProducts.length === 0) {
      setStateFeedback({
        type: "error",
        message: "Selecciona al menos un producto para generar la imagen.",
      });
      return;
    }

    setIsGeneratingState(true);
    setStateFeedback(null);
    setCaptionCopied(false);

    try {
      const input = {
        products: selectedStateProducts,
        storeName: profile.store_name || "Mi tienda",
        storeUrl: `${window.location.origin}/${profile.slug}`,
        currency: normalizeCurrency(profile.currency),
      };

      const blob = await generateStateImage(input);

      if (statePreviewUrlRef.current) {
        URL.revokeObjectURL(statePreviewUrlRef.current);
      }

      const previewUrl = URL.createObjectURL(blob);
      statePreviewUrlRef.current = previewUrl;
      setStatePreview({ url: previewUrl, blob });
      setStateCaption(buildStateCaption(input));
    } catch (error) {
      setStateFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "No se pudo generar la imagen. Intenta de nuevo.",
      });
    } finally {
      setIsGeneratingState(false);
    }
  };

  const triggerStateDownload = () => {
    if (!statePreview) return;
    const link = document.createElement("a");
    link.href = statePreview.url;
    link.download = `estado-${profile?.slug || "tienda"}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleDownloadStateImage = () => {
    triggerStateDownload();
    setStateFeedback({
      type: "success",
      message:
        "Imagen descargada. Súbela a WhatsApp → Mi estado y pega el texto cuando publiques.",
    });
  };

  const copyStateCaption = async () => {
    try {
      await navigator.clipboard.writeText(stateCaption);
      setCaptionCopied(true);
      window.setTimeout(() => setCaptionCopied(false), 2500);
      return true;
    } catch {
      return false;
    }
  };

  const handleCopyStateCaption = async () => {
    const copied = await copyStateCaption();

    if (copied) {
      setStateFeedback({
        type: "success",
        message: "Texto copiado. Pégalo al publicar tu Estado.",
      });
    } else {
      setStateFeedback({
        type: "error",
        message: "No se pudo copiar el texto. Puedes seleccionarlo manualmente.",
      });
    }
  };

  const handleShareStateImage = async () => {
    if (!statePreview) return;

    const file = new File(
      [statePreview.blob],
      `estado-${profile?.slug || "tienda"}.png`,
      { type: "image/png" },
    );
    const shareData: ShareData = {
      title: `Estado de ${profile?.store_name || "mi tienda"}`,
      files: [file],
      text: stateCaption,
    };

    let canShareFile = false;
    try {
      canShareFile =
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare(shareData);
    } catch {
      canShareFile = false;
    }

    setIsSharingState(true);
    setStateFeedback(null);

    const textCopied = await copyStateCaption();

    if (!canShareFile) {
      triggerStateDownload();
      setStateFeedback({
        type: "success",
        message: textCopied
          ? "Imagen descargada y texto copiado. Súbela a WhatsApp → Mi estado y pega el texto."
          : "Imagen descargada. Súbela a WhatsApp → Mi estado y copia el texto manualmente.",
      });
      setIsSharingState(false);
      return;
    }

    try {
      await navigator.share(shareData);
      setStateFeedback({
        type: "success",
        message: textCopied
          ? "Imagen enviada al menú de compartir. El texto quedó copiado para pegarlo en tu Estado."
          : "Imagen enviada al menú de compartir. Usa “Copiar texto” si lo necesitas.",
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        if (textCopied) {
          setStateFeedback({
            type: "success",
            message:
              "Texto copiado. Puedes publicar la imagen en tu Estado cuando quieras.",
          });
        }
      } else {
        triggerStateDownload();
        setStateFeedback({
          type: "success",
          message: textCopied
            ? "No se pudo abrir el menú de compartir. Descargamos la imagen y copiamos el texto."
            : "No se pudo abrir el menú de compartir. Descargamos la imagen para que la subas a tu Estado.",
        });
      }
    } finally {
      setIsSharingState(false);
    }
  };

  const triggerQrDownload = () => {
    if (!qrPreview) return;
    const link = document.createElement("a");
    link.href = qrPreview.url;
    link.download = `qr-${profile?.slug || "tienda"}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleDownloadQr = () => {
    if (!qrPreview) return;
    triggerQrDownload();
    setQrFeedback({
      type: "success",
      message: "Código QR descargado en PNG (1080 × 1350 px).",
    });
  };

  const handleShareQr = async () => {
    if (!qrPreview || isSharingQr) return;

    const storeName = profile?.store_name || "mi tienda";
    const storeUrl = `${window.location.origin}/${profile?.slug || ""}`;
    const message = `Escanea el código QR o abre este enlace para ver el catálogo de ${storeName}: ${storeUrl}`;
    const file = new File(
      [qrPreview.blob],
      `qr-${profile?.slug || "tienda"}.png`,
      { type: "image/png" },
    );
    const shareData: ShareData = {
      title: `Catálogo de ${storeName}`,
      text: message,
      files: [file],
    };

    let canShareFile = false;
    try {
      canShareFile =
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare(shareData);
    } catch {
      canShareFile = false;
    }

    setIsSharingQr(true);
    setQrFeedback(null);

    try {
      if (canShareFile) {
        await navigator.share(shareData);
        setQrFeedback({
          type: "success",
          message: "Código QR enviado al menú de compartir.",
        });
        return;
      }

      triggerQrDownload();
      let textCopied = false;
      try {
        await navigator.clipboard.writeText(message);
        textCopied = true;
      } catch {
        textCopied = false;
      }

      setQrFeedback({
        type: "success",
        message: textCopied
          ? "Descargamos el código QR y copiamos el texto con tu enlace para que lo compartas."
          : "Descargamos el código QR. Adjúntalo en WhatsApp o imprímelo para tus clientes.",
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      triggerQrDownload();
      setQrFeedback({
        type: "success",
        message:
          "No se pudo abrir el menú de compartir. Descargamos el código QR para que lo compartas manualmente.",
      });
    } finally {
      setIsSharingQr(false);
    }
  };

  if (loading)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 text-slate-500">
        <LoadingSpinner />
        <p className="-mt-16 text-sm font-medium">Cargando tu tienda...</p>
      </div>
    );

  if (needsLegalAcceptance) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950/40 p-4 sm:p-6">
        <section
          className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-acceptance-title"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600">
            Actualización de CatalogoYa
          </p>
          <h1
            id="legal-acceptance-title"
            className="mt-2 text-2xl font-bold tracking-tight text-slate-900"
          >
            Revisa los documentos del servicio
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Hemos añadido los términos, la política de privacidad y la información
            sobre cookies. Para seguir administrando tu tienda, confirma que los
            has leído y que aceptas el tratamiento de tus datos necesario para
            operarla.
          </p>

          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-emerald-700">
            <a
              className="underline underline-offset-4 hover:text-emerald-800"
              href="/terminos"
              target="_blank"
              rel="noopener noreferrer"
            >
              Términos y condiciones
            </a>
            <a
              className="underline underline-offset-4 hover:text-emerald-800"
              href="/privacidad"
              target="_blank"
              rel="noopener noreferrer"
            >
              Política de privacidad
            </a>
            <a
              className="underline underline-offset-4 hover:text-emerald-800"
              href="/cookies"
              target="_blank"
              rel="noopener noreferrer"
            >
              Cookies
            </a>
          </div>

          <p className="mt-5 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500">
            Versión {LEGAL_VERSION}. Al pulsar “Aceptar y continuar” guardaremos
            esta versión y la fecha de aceptación en tu cuenta de Supabase Auth.
          </p>

          {legalAcceptanceError && (
            <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
              {legalAcceptanceError}
            </p>
          )}

          <button
            type="button"
            onClick={handleAcceptLegal}
            disabled={isAcceptingLegal}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
          >
            {isAcceptingLegal && <Loader2 className="h-4 w-4 animate-spin" />}
            {isAcceptingLegal ? "Guardando aceptación…" : "Aceptar y continuar"}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            disabled={isAcceptingLegal}
            className="mt-3 w-full py-2 text-center text-sm text-slate-500 underline underline-offset-4 hover:text-slate-700 disabled:opacity-50"
          >
            No acepto y quiero cerrar sesión
          </button>
        </section>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Store className="h-6 w-6" />
          </div>
          <h2 className="text-center text-2xl font-bold text-slate-900">
            ¡Casi listo!
          </h2>
          <p className="mt-2 text-center text-sm text-slate-600">
            Parece que tu tienda no se configuró correctamente al registrarte.
            Completa estos datos para terminar.
          </p>

          <form onSubmit={handleCreateProfile} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Nombre de tu Tienda
              </label>
              <input
                name="storeName"
                required
                defaultValue={pendingGoogleIntent?.storeName ?? ""}
                className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm text-slate-900 outline-none transition-all focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                placeholder="Ej. Moda Express"
              />
            </div>
            <div>
              <label
                htmlFor="create-profile-whatsapp"
                className="text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                WhatsApp de contacto
              </label>
              <PhoneInput
                id="create-profile-whatsapp"
                name="whatsapp"
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Moneda
              </label>
              <select
                name="currency"
                defaultValue={
                  pendingGoogleIntent?.currency
                    ? normalizeCurrency(pendingGoogleIntent.currency)
                    : DEFAULT_CURRENCY
                }
                className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm text-slate-900 outline-none transition-all focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              >
                {SUPPORTED_CURRENCIES.map((currency) => (
                  <option key={currency.code} value={currency.code}>
                    {currency.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                URL deseada
              </label>
              <div className="mt-1.5 flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 transition-all focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-100">
                <span className="text-sm text-slate-400">/</span>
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
                  defaultValue={pendingGoogleIntent?.slug ?? ""}
                  className="w-full bg-transparent p-2.5 text-sm text-slate-900 outline-none"
                  placeholder="moda-express"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700 active:scale-[0.99]"
            >
              Guardar y Continuar
            </button>
          </form>
          <button
            onClick={handleLogout}
            className="mt-4 w-full text-center text-sm text-slate-500 underline hover:text-slate-700"
          >
            Cerrar Sesión
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Sidebar (escritorio) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Store className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">
              CatalogoYa
            </p>
            <p className="truncate text-sm font-bold text-slate-900">
              {profile.store_name || "Mi Tienda"}
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Secciones del panel">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${
                    isActive ? "text-emerald-600" : "text-slate-400"
                  }`}
                />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-slate-100 p-3">
          <a
            href={`/${profile.slug}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <ExternalLink className="h-4 w-4 text-slate-400" />
            Ver mi tienda
          </a>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="h-4 w-4" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="lg:pl-64">
        {/* Header con acciones rápidas */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white lg:hidden">
                <Store className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">
                  {profile.store_name || "Mi Tienda"}
                </p>
                <p className="truncate text-xs text-slate-500">/{profile.slug}</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <a
                href={`/${profile.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 sm:px-3 sm:text-sm"
              >
                <ExternalLink className="h-4 w-4" />
                <span className="hidden sm:inline">Ver mi tienda</span>
                <span className="sm:hidden">Tienda</span>
              </a>
              <button
                onClick={copyStoreLink}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 sm:px-3 sm:text-sm"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">
                  {copied ? "¡Copiado!" : "Copiar enlace"}
                </span>
                <span className="sm:hidden">
                  {copied ? "¡Listo!" : "Copiar"}
                </span>
              </button>
              <button
                onClick={handleLogout}
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 pb-28 lg:pb-10">
          {/* Success Message */}
          {showSuccess && (
            <div
              role="status"
              aria-live="polite"
              className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800"
            >
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <p className="text-sm font-medium">
                Producto guardado exitosamente
              </p>
            </div>
          )}

          {/* PRODUCTOS */}
          {activeSection === "products" && (
            <div className="space-y-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Productos</h2>
                  <p className="text-sm text-slate-500">
                    {products.length} de {MAX_PRODUCTS} productos en tu catálogo.
                  </p>
                </div>
                <button
                  onClick={openCreateProductModal}
                  disabled={products.length >= MAX_PRODUCTS}
                  title={
                    products.length >= MAX_PRODUCTS
                      ? `Máximo ${MAX_PRODUCTS} productos por tienda`
                      : undefined
                  }
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  <Plus className="h-4 w-4" />
                  Agregar producto
                </button>
              </div>

              {/* Modal de producto (crear/editar) */}
              {isProductModalOpen && (
                <div
                  className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4"
                  role="presentation"
                  onClick={closeProductModal}
                >
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="product-modal-title"
                    className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                      <div>
                        <h3
                          id="product-modal-title"
                          className="text-lg font-bold text-slate-900"
                        >
                          {editingId ? "Editar producto" : "Nuevo producto"}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          {editingId
                            ? "Edita la información y guarda los cambios."
                            : "Completa la información para agregar al catálogo."}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={closeProductModal}
                        disabled={isSubmitting}
                        aria-label="Cerrar"
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Nombre <span className="text-red-500">*</span>
                    </label>
                    <input
                      value={draft.name}
                      onChange={(e) =>
                        setDraft({ ...draft, name: e.target.value })
                      }
                      placeholder="Ej. Zapatos Deportivos"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Precio <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={draft.price || ""}
                      onChange={(e) =>
                        setDraft({ ...draft, price: Number(e.target.value) })
                      }
                      placeholder="0.00"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Descripción
                    </label>
                    <textarea
                      value={draft.description || ""}
                      onChange={(e) =>
                        setDraft({ ...draft, description: e.target.value })
                      }
                      placeholder="Detalles, tallas, materiales..."
                      className="min-h-24 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                    />
                  </div>

                  {/* IMAGE UPLOAD SECTION */}
                  <div className="space-y-1.5 sm:col-span-2">
                    <div className="flex items-center justify-between">
                      <label className="mb-2 ml-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Imágenes{" "}
                        <span className="font-normal normal-case text-emerald-600">
                          ({imageItems.length}/{MAX_IMAGES})
                        </span>
                      </label>
                      {imageItems.length > 0 && (
                        <button
                          type="button"
                          onClick={clearImages}
                          disabled={isSubmitting}
                          className="mb-2 text-[10px] text-red-500 underline hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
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
                            className="group relative h-20 w-20 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-sm"
                          >
                            <img
                              src={image.url}
                              alt={`Imagen ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                            {idx === 0 && (
                              <span className="absolute left-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                                Portada
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => removeImage(image.id)}
                              disabled={isSubmitting}
                              aria-label={`Quitar imagen ${idx + 1}`}
                              className="absolute inset-0 flex items-center justify-center bg-black/40 text-white opacity-0 transition-opacity focus:opacity-100 group-hover:opacity-100 disabled:cursor-not-allowed"
                            >
                              <X className="h-5 w-5" />
                            </button>
                          </div>
                        ))}
                        {imageItems.length < MAX_IMAGES && (
                          <label
                            className={`group flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 transition-all hover:border-emerald-400 hover:bg-emerald-50 active:scale-95 ${
                              isSubmitting
                                ? "pointer-events-none opacity-50"
                                : ""
                            }`}
                          >
                            <ImagePlus className="h-5 w-5 text-slate-400 transition-colors group-hover:text-emerald-500" />
                            <span className="mt-0.5 text-[9px] text-slate-400">
                              Agregar
                            </span>
                            <input
                              type="file"
                              className="hidden"
                              multiple
                              accept="image/jpeg,image/png,image/webp"
                              onChange={handleFileChange}
                            />
                          </label>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        La primera imagen será la portada. Máximo {MAX_IMAGES}{" "}
                        imágenes JPG, PNG o WebP de 5 MB cada una.
                      </p>
                    </div>
                  </div>
                </div>

                    </div>

                    <div className="flex flex-col gap-2 border-t border-slate-100 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                      <button
                        type="button"
                        onClick={closeProductModal}
                        disabled={isSubmitting}
                        className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => addProduct()}
                        disabled={isSubmitting || isUploading}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-50 sm:w-auto"
                      >
                        {isUploading
                          ? "Subiendo fotos..."
                          : isSubmitting
                            ? "Guardando..."
                            : editingId
                              ? "Guardar Cambios"
                              : "Agregar Producto"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Product List */}
              <section aria-label="Lista de productos">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {products.map((p) => (
                    <article
                      key={p.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                        {p.imageUrl ? (
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-slate-400">
                            <Package className="h-6 w-6" />
                            <span className="text-xs">Sin foto</span>
                          </div>
                        )}
                        {(p.images?.length ?? 0) > 1 ? (
                          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-slate-900/75 px-2 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
                            <Images className="h-3 w-3" />
                            {p.images?.length}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex flex-1 flex-col gap-3 p-4">
                        <div className="flex-1">
                          <h4 className="line-clamp-1 font-bold text-slate-900">
                            {p.name}
                          </h4>
                          <p className="text-sm font-semibold text-emerald-600">
                            {formatMoney(
                              p.price,
                              profile.currency || DEFAULT_CURRENCY,
                            )}
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                            {p.description || "Sin descripción"}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                          <a
                            href={`/${profile.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            title={`Ver ${p.name} en la tienda`}
                            className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-2 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Ver producto
                          </a>
                          <button
                            onClick={() => openEditProductModal(p)}
                            aria-label={`Editar ${p.name}`}
                            title="Editar"
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Editar
                          </button>
                          <button
                            onClick={() => deleteProduct(p.id)}
                            aria-label={`Eliminar ${p.name}`}
                            title="Eliminar"
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Eliminar
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}

                  {products.length === 0 && (
                    <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                        <Package className="h-6 w-6" />
                      </div>
                      <h3 className="mt-4 text-base font-bold text-slate-900">
                        Aún no tienes productos
                      </h3>
                      <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                        Agrega tu primer producto para empezar a vender por
                        WhatsApp.
                      </p>
                      <button
                        onClick={openCreateProductModal}
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
                      >
                        <Plus className="h-4 w-4" />
                        Agregar producto
                      </button>
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* COMPARTIR */}
          {activeSection === "share" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Compartir</h2>
                <p className="text-sm text-slate-500">
                  Lleva tu catálogo a más clientes.
                </p>
              </div>

              {profile.slug ? (
                <>
                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <Link2 className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          Enlace de tu tienda
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                          Este es el enlace que verán tus clientes.
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                      <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                        <Link2 className="h-4 w-4 shrink-0 text-slate-400" />
                        <span className="select-all truncate font-mono text-sm text-slate-700">
                          {storeUrl || `/${profile.slug}`}
                        </span>
                      </div>
                      <button
                        onClick={copyStoreLink}
                        className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                          copied
                            ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {copied ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                        {copied ? "¡Copiado!" : "Copiar enlace"}
                      </button>
                    </div>

                    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                      <button
                        onClick={shareCatalogOnWhatsApp}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700 active:scale-[0.99]"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Compartir catálogo por WhatsApp
                      </button>
                      <a
                        href={`/${profile.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        <ExternalLink className="h-4 w-4" />
                        Ver mi tienda
                      </a>
                    </div>
                  </section>

                  <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 p-5 sm:p-6">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                            <QrCode className="h-5 w-5" />
                          </div>
                          <div>
                            <h3 className="text-base font-bold text-slate-900">
                              Código QR de tu tienda
                            </h3>
                            <p className="mt-1 max-w-xl text-sm text-slate-500">
                              Tus clientes pueden escanearlo con la cámara del
                              celular para abrir tu catálogo al instante.
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-500">
                          <QrCode className="h-3.5 w-3.5" />
                          PNG · {QR_IMAGE_WIDTH} × {QR_IMAGE_HEIGHT} px
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[240px_minmax(0,1fr)]">
                      <div>
                        <div className="mx-auto flex aspect-[4/5] w-full max-w-[240px] items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
                          {isGeneratingQr || (!qrPreview && !qrError) ? (
                            <div className="flex flex-col items-center gap-2 text-slate-400">
                              <Loader2 className="h-6 w-6 animate-spin" />
                              <span className="text-xs font-medium">
                                Generando QR…
                              </span>
                            </div>
                          ) : qrPreview ? (
                            <img
                              src={qrPreview.url}
                              alt={`Código QR para abrir el catálogo de ${
                                profile.store_name || "tu tienda"
                              }`}
                              width={QR_IMAGE_WIDTH}
                              height={QR_IMAGE_HEIGHT}
                              className="block h-full w-full rounded-xl object-contain"
                            />
                          ) : (
                            <p className="px-3 text-center text-xs text-slate-400">
                              {qrError || "No se pudo generar el código QR."}
                            </p>
                          )}
                        </div>
                        {qrError && (
                          <button
                            type="button"
                            onClick={() =>
                              setQrRefreshKey((key) => key + 1)
                            }
                            className="mx-auto mt-2 block text-xs font-semibold text-emerald-700 underline underline-offset-2"
                          >
                            Reintentar
                          </button>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-col">
                        <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5">
                          <p className="text-sm font-bold text-slate-900">
                            Un puente directo a tu catálogo
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            Descárgalo para imprimirlo en tu local, mostrarlo en
                            tu escritorio o enviarlo por WhatsApp. La imagen ya
                            incluye el nombre de tu tienda y el enlace.
                          </p>
                        </div>

                        <div className="mt-4 space-y-2">
                          <button
                            type="button"
                            onClick={handleShareQr}
                            disabled={!qrPreview || isSharingQr}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {isSharingQr ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Share2 className="h-4 w-4" />
                            )}
                            {isSharingQr
                              ? "Preparando..."
                              : "Compartir código QR"}
                          </button>
                          <button
                            type="button"
                            onClick={handleDownloadQr}
                            disabled={!qrPreview}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Download className="h-4 w-4" />
                            Descargar QR
                          </button>
                        </div>

                        {qrFeedback && (
                          <div
                            role="status"
                            aria-live="polite"
                            className="mt-3 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800"
                          >
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                            <p>{qrFeedback.message}</p>
                          </div>
                        )}

                        <p className="mt-3 text-xs text-slate-500">
                          En computador se descarga la imagen; en celular puedes
                          enviarla directo al menú de compartir.
                        </p>
                      </div>
                    </div>
                  </section>

                  <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 p-5 sm:p-6">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                            <Images className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-bold text-slate-900">
                                Compartir como estado
                              </h3>
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                                Nuevo
                              </span>
                            </div>
                            <p className="mt-1 max-w-xl text-sm text-slate-500">
                              Elige hasta {MAX_STATE_IMAGE_PRODUCTS} productos y
                              crea una imagen vertical lista para tu estado de
                              WhatsApp.
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-500">
                          <Smartphone className="h-3.5 w-3.5" />
                          1080 × 1920 px
                        </span>
                      </div>
                    </div>

                    <div className="p-5 sm:p-6">
                      {products.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-6 text-center">
                          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm">
                            <Package className="h-6 w-6" />
                          </div>
                          <h4 className="mt-4 text-base font-bold text-slate-900">
                            Aún no tienes productos para promocionar
                          </h4>
                          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                            Agrega tu primer producto y vuelve aquí para crear
                            una imagen de estado.
                          </p>
                          <button
                            type="button"
                            onClick={() => setActiveSection("products")}
                            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
                          >
                            <Plus className="h-4 w-4" />
                            Agregar producto
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-5">
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-bold text-slate-900">
                                1. Elige los productos
                              </p>
                              <div className="flex items-center gap-3">
                                {selectedStateProductIds.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={clearStateSelection}
                                    disabled={isGeneratingState}
                                    className="text-xs font-semibold text-slate-500 transition hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    Limpiar
                                  </button>
                                )}
                                <span
                                  className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                                    selectedStateProductIds.length > 0
                                      ? "bg-emerald-50 text-emerald-700"
                                      : "bg-slate-100 text-slate-500"
                                  }`}
                                >
                                  {selectedStateProductIds.length}/
                                  {MAX_STATE_IMAGE_PRODUCTS}
                                </span>
                              </div>
                            </div>

                            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                              {products.map((product) => {
                                const isSelected =
                                  selectedStateProductIds.includes(product.id);
                                const isDisabled =
                                  !isSelected &&
                                  selectedStateProductIds.length >=
                                    MAX_STATE_IMAGE_PRODUCTS;

                                return (
                                  <button
                                    key={product.id}
                                    type="button"
                                    aria-pressed={isSelected}
                                    disabled={isDisabled || isGeneratingState}
                                    onClick={() =>
                                      toggleStateProduct(product.id)
                                    }
                                    title={
                                      isGeneratingState
                                        ? "Generando imagen..."
                                        : isDisabled
                                          ? `Máximo ${MAX_STATE_IMAGE_PRODUCTS} productos por imagen`
                                          : undefined
                                    }
                                    className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                                      isSelected
                                        ? "border-emerald-300 bg-emerald-50/70 ring-2 ring-emerald-100"
                                        : "border-slate-200 bg-white hover:border-emerald-200 hover:bg-emerald-50/40"
                                    } disabled:cursor-not-allowed disabled:opacity-45`}
                                  >
                                    <div className="relative shrink-0">
                                      <div className="h-12 w-12 overflow-hidden rounded-lg bg-slate-100">
                                        {product.imageUrl ? (
                                          <img
                                            src={product.imageUrl}
                                            alt=""
                                            loading="lazy"
                                            className="h-full w-full object-cover"
                                          />
                                        ) : (
                                          <div className="flex h-full w-full items-center justify-center text-slate-400">
                                            <Package className="h-4 w-4" />
                                          </div>
                                        )}
                                      </div>
                                      {isSelected && (
                                        <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-white ring-2 ring-white">
                                          <Check className="h-2.5 w-2.5" />
                                        </span>
                                      )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <p className="truncate text-sm font-semibold text-slate-800">
                                        {product.name}
                                      </p>
                                      <p className="text-xs font-medium text-emerald-600">
                                        {formatMoney(
                                          product.price,
                                          profile.currency || DEFAULT_CURRENCY,
                                        )}
                                      </p>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                            <p className="mt-2 text-xs text-slate-400">
                              La imagen incluirá tus productos en el orden en
                              que los selecciones.
                            </p>
                          </div>

                          <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-xs text-slate-500">
                              2. Genera la imagen y compártela en tu estado.
                            </p>
                            <button
                              type="button"
                              onClick={handleGenerateStateImage}
                              disabled={
                                selectedStateProducts.length === 0 ||
                                isGeneratingState
                              }
                              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                            >
                              {isGeneratingState ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Sparkles className="h-4 w-4" />
                              )}
                              {isGeneratingState
                                ? "Generando imagen..."
                                : statePreview
                                  ? "Regenerar imagen"
                                  : "Generar imagen para estado"}
                            </button>
                          </div>

                          {stateFeedback && (
                            <div
                              role="status"
                              aria-live="polite"
                              className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm ${
                                stateFeedback.type === "success"
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                  : "border-red-200 bg-red-50 text-red-700"
                              }`}
                            >
                              {stateFeedback.type === "success" ? (
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                              ) : (
                                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                              )}
                              <p className="font-medium">
                                {stateFeedback.message}
                              </p>
                            </div>
                          )}

                          {statePreview && (
                            <div className="grid gap-5 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4 sm:p-5 lg:grid-cols-[240px_minmax(0,1fr)]">
                              <div>
                                <div className="mx-auto w-full max-w-[240px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-lg shadow-emerald-900/10">
                                  <img
                                    src={statePreview.url}
                                    alt="Vista previa de la imagen para tu estado de WhatsApp"
                                    width={STATE_IMAGE_WIDTH}
                                    height={STATE_IMAGE_HEIGHT}
                                    className="block h-auto w-full"
                                  />
                                </div>
                                <p className="mt-2 text-center text-[11px] font-semibold text-slate-500">
                                  PNG · 1080 × 1920 px
                                </p>
                              </div>

                              <div className="flex min-w-0 flex-col">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <label
                                    htmlFor="state-caption"
                                    className="text-sm font-bold text-slate-900"
                                  >
                                    Texto de acompañamiento
                                  </label>
                                  <span className="text-[11px] font-medium text-slate-400">
                                    Editable
                                  </span>
                                </div>

                                <textarea
                                  id="state-caption"
                                  value={stateCaption}
                                  onChange={(event) =>
                                    setStateCaption(event.target.value)
                                  }
                                  rows={4}
                                  className="mt-2 min-h-24 w-full flex-1 resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm leading-relaxed text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                                />
                                <p className="mt-2 text-xs text-slate-500">
                                  {canShareStateFiles
                                    ? "Al compartir, abriremos el menú de tu teléfono y copiaremos el texto."
                                    : "Descarga la imagen y copia el texto para publicarlo desde WhatsApp."}
                                </p>

                                <div className="mt-4 space-y-2">
                                  <button
                                    type="button"
                                    onClick={handleShareStateImage}
                                    disabled={isSharingState}
                                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                                  >
                                    {isSharingState ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <Share2 className="h-4 w-4" />
                                    )}
                                    {isSharingState
                                      ? "Preparando..."
                                      : "Compartir en Estados"}
                                  </button>

                                  {!canShareStateFiles && (
                                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                                      <p className="flex items-start gap-2 font-medium">
                                        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                                        Tu navegador no puede abrir el menú
                                        nativo con la imagen. Usa los botones de
                                        abajo para descargarla y copiar el texto.
                                      </p>
                                    </div>
                                  )}

                                  <div className="flex flex-col gap-2 sm:flex-row">
                                    <button
                                      type="button"
                                      onClick={handleDownloadStateImage}
                                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                                    >
                                      <Download className="h-4 w-4" />
                                      Descargar imagen
                                    </button>
                                    <button
                                      type="button"
                                      onClick={handleCopyStateCaption}
                                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                                    >
                                      {captionCopied ? (
                                        <Check className="h-4 w-4 text-emerald-600" />
                                      ) : (
                                        <Copy className="h-4 w-4" />
                                      )}
                                      {captionCopied
                                        ? "¡Texto copiado!"
                                        : "Copiar texto"}
                                    </button>
                                  </div>
                                </div>

                                <div className="mt-4">
                                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                    Cómo publicarlo
                                  </p>
                                  <ol className="mt-2 grid gap-2 sm:grid-cols-2">
                                    <li className="flex items-start gap-2.5 rounded-xl border border-emerald-100 bg-white/80 p-3">
                                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                                        1
                                      </span>
                                      <p className="text-xs leading-relaxed text-slate-600">
                                        <span className="font-semibold text-slate-800">
                                          {canShareStateFiles
                                            ? "Elige WhatsApp → Mi estado"
                                            : "Abre WhatsApp → Mi estado"}
                                        </span>
                                      </p>
                                    </li>
                                    <li className="flex items-start gap-2.5 rounded-xl border border-emerald-100 bg-white/80 p-3">
                                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                                        2
                                      </span>
                                      <p className="text-xs leading-relaxed text-slate-600">
                                        <span className="font-semibold text-slate-800">
                                          Pega el texto
                                        </span>{" "}
                                        y publica.
                                      </p>
                                    </li>
                                  </ol>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </section>

                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <MessageCircle className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          Consejos para tu estado
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                          Saca más provecho a la imagen que acabas de crear.
                        </p>
                      </div>
                    </div>
                    <ul className="mt-4 grid gap-2 text-sm text-slate-500 sm:grid-cols-2">
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        La imagen ya incluye nombre, precio, tienda y enlace.
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        Publícala en horarios de mayor visibilidad.
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        Responde rápido los mensajes para cerrar la venta.
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        Usa máximo cuatro productos para mantenerla clara.
                      </li>
                    </ul>
                  </section>
                </>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                    <TriangleAlert className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">
                    Falta configurar tu URL
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Define la URL de tu tienda para poder compartirla.
                  </p>
                  <button
                    onClick={() => setActiveSection("settings")}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
                  >
                    <Settings className="h-4 w-4" />
                    Ir a Configuración
                  </button>
                </div>
              )}
            </div>
          )}

          {/* CONFIGURACIÓN */}
          {activeSection === "settings" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Configuración
                </h2>
                <p className="text-sm text-slate-500">
                  Administra los datos de tu tienda.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-5 sm:p-6">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <Store className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        Datos de la tienda
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Estos datos se muestran en tu catálogo público.
                      </p>
                    </div>
                  </div>
                </div>
                <form
                  onSubmit={handleUpdateProfile}
                  className="space-y-5 p-5 sm:p-6"
                >
                  {profileFeedback && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm ${
                        profileFeedback.type === "success"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-red-200 bg-red-50 text-red-700"
                      }`}
                    >
                      {profileFeedback.type === "success" ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                      )}
                      <p className="font-medium">{profileFeedback.message}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="store-name"
                        className="text-xs font-semibold uppercase tracking-wide text-slate-500"
                      >
                        Nombre de la tienda
                      </label>
                      <input
                        id="store-name"
                        name="storeName"
                        defaultValue={profile.store_name ?? ""}
                        required
                        className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm text-slate-900 outline-none transition-all focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="store-currency"
                        className="text-xs font-semibold uppercase tracking-wide text-slate-500"
                      >
                        Moneda
                      </label>
                      <select
                        id="store-currency"
                        name="currency"
                        defaultValue={normalizeCurrency(profile.currency)}
                        className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm text-slate-900 outline-none transition-all focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                      >
                        {SUPPORTED_CURRENCIES.map((currency) => (
                          <option key={currency.code} value={currency.code}>
                            {currency.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="store-whatsapp"
                        className="text-xs font-semibold uppercase tracking-wide text-slate-500"
                      >
                        WhatsApp de contacto
                      </label>
                      <PhoneInput
                        id="store-whatsapp"
                        name="whatsapp"
                        defaultValue={profile.whatsapp}
                        required
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="store-slug"
                        className="text-xs font-semibold uppercase tracking-wide text-slate-500"
                      >
                        Enlace de la tienda
                      </label>
                      <div className="mt-1.5 flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 transition-all focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-100">
                        <span className="text-sm text-slate-400">/</span>
                        <input
                          id="store-slug"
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
                            setSlugPreview(e.currentTarget.value);
                          }}
                          className="w-full bg-transparent p-2.5 text-sm text-slate-900 outline-none"
                        />
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                        <Link2 className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          {storeOrigin || "https://tu-dominio.com"}/
                          {slugPreview || "tu-tienda"}
                        </span>
                      </p>
                      <p className="mt-1 flex items-start gap-1.5 text-xs text-amber-600">
                        <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        Cuidado: si cambias esto, tu link anterior dejará de
                        funcionar.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <a
                      href={`/${profile.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                    >
                      <ExternalLink className="h-4 w-4" />
                      Ver mi tienda
                    </a>
                    <button
                      type="submit"
                      disabled={isSavingProfile}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSavingProfile ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Check className="h-4 w-4" />
                      )}
                      {isSavingProfile ? "Guardando..." : "Guardar cambios"}
                    </button>
                  </div>
                </form>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <h3 className="text-base font-bold text-slate-900">Sesión</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Cierra sesión en este dispositivo.
                </p>
                <button
                  onClick={handleLogout}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100"
                >
                  <LogOut className="h-4 w-4" />
                  Cerrar sesión
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Bottom nav (móvil) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden"
        aria-label="Navegación del panel"
      >
        <div className="mx-auto grid max-w-md grid-cols-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`flex flex-col items-center gap-1 px-2 py-2.5 text-[11px] font-semibold transition ${
                  isActive
                    ? "text-emerald-600"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
