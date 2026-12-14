import { formatMoney } from "~/lib/money";
import { getProductImages } from "~/lib/product-images";
import type { Product } from "~/types/catalog";

export const STATE_IMAGE_WIDTH = 1080;
export const STATE_IMAGE_HEIGHT = 1920;
export const MAX_STATE_IMAGE_PRODUCTS = 4;

const FONT_FAMILY =
  '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif';
const MARGIN = 80;
const PRODUCTS_TOP = 330;
const PRODUCTS_BOTTOM = 1500;
const FOOTER_TOP = 1570;
const FOOTER_HEIGHT = 240;
const CARD_RADIUS = 36;
const WHITE = "#ffffff";
const INK = "#0f172a";
const MUTED = "#64748b";
const EMERALD = "#059669";
const MINT = "#a7f3d0";

export type StateImageInput = {
  products: Product[];
  storeName: string;
  storeUrl: string;
  currency: string;
};

type CanvasProduct = {
  product: Product;
  image: HTMLImageElement | null;
};

/**
 * Genera la imagen vertical (1080 x 1920) para estados de WhatsApp.
 * Usa Canvas nativo para no agregar dependencias y controlar por completo
 * el encuadre de las fotos y la tipografía.
 */
export async function generateStateImage(
  input: StateImageInput,
): Promise<Blob> {
  const products = input.products.slice(0, MAX_STATE_IMAGE_PRODUCTS);
  if (products.length === 0) {
    throw new Error("Selecciona al menos un producto.");
  }

  await loadFonts();

  const canvas = document.createElement("canvas");
  canvas.width = STATE_IMAGE_WIDTH;
  canvas.height = STATE_IMAGE_HEIGHT;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo preparar el lienzo.");

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  const images = await Promise.all(
    products.map((product) => loadProductImage(getProductImages(product)[0])),
  );

  const entries: CanvasProduct[] = products.map((product, index) => ({
    product,
    image: images[index] ?? null,
  }));

  drawBackground(ctx);
  drawHeader(ctx, input.storeName);

  if (entries.length === 1) {
    drawHeroProduct(ctx, entries[0], input.currency);
  } else {
    drawProductList(ctx, entries, input.currency);
  }

  drawFooter(ctx, input.storeUrl);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("No se pudo generar la imagen."));
    }, "image/png");
  });
}

export function buildStateCaption(input: StateImageInput): string {
  const storeName = input.storeName.trim() || "mi tienda";
  const products = input.products
    .slice(0, MAX_STATE_IMAGE_PRODUCTS)
    .filter((product) => product.name.trim().length > 0);

  if (products.length === 0) {
    return `¡Hola! 👋 Te comparto el catálogo de ${storeName}: ${input.storeUrl}`;
  }

  if (products.length === 1) {
    const product = products[0];
    return `¡Hola! 👋 Mira este producto de ${storeName}: ${
      product.name
    } por ${formatMoney(
      product.price,
      input.currency,
    )}. Puedes pedirlo aquí: ${input.storeUrl}`;
  }

  const names = products.map((product) => product.name);
  const last = names[names.length - 1];
  const list = `${names.slice(0, -1).join(", ")} y ${last}`;

  return `¡Hola! 👋 Mira estos productos de ${storeName}: ${list}. Haz tu pedido aquí: ${input.storeUrl}`;
}

async function loadFonts() {
  if (typeof document === "undefined" || !document.fonts) return;

  try {
    await Promise.race([
      Promise.all([
        document.fonts.load(`800 60px ${FONT_FAMILY}`),
        document.fonts.load(`700 40px ${FONT_FAMILY}`),
        document.fonts.load(`500 30px ${FONT_FAMILY}`),
        document.fonts.ready,
      ]),
      new Promise((resolve) => window.setTimeout(resolve, 1500)),
    ]);
  } catch {
    // Si la fuente no está disponible, Canvas usa la fuente del sistema.
  }
}

function loadProductImage(url?: string): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);

  return new Promise((resolve) => {
    const image = new Image();
    let settled = false;

    const finish = (value: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    const timeout = window.setTimeout(() => finish(null), 12000);

    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onload = () => {
      window.clearTimeout(timeout);
      finish(image.naturalWidth > 0 ? image : null);
    };
    image.onerror = () => {
      window.clearTimeout(timeout);
      finish(null);
    };
    image.src = url;
  });
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function fillRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  color: string,
) {
  roundedRectPath(ctx, x, y, width, height, radius);
  ctx.fillStyle = color;
  ctx.fill();
}

function strokeRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  color: string,
  lineWidth = 2,
) {
  roundedRectPath(ctx, x, y, width, height, radius);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function drawBackground(ctx: CanvasRenderingContext2D) {
  const background = ctx.createLinearGradient(
    0,
    0,
    STATE_IMAGE_WIDTH,
    STATE_IMAGE_HEIGHT,
  );
  background.addColorStop(0, "#022c22");
  background.addColorStop(0.52, "#064e3b");
  background.addColorStop(1, "#0f766e");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, STATE_IMAGE_WIDTH, STATE_IMAGE_HEIGHT);

  const topGlow = ctx.createRadialGradient(980, 170, 0, 980, 170, 560);
  topGlow.addColorStop(0, "rgba(52, 211, 153, 0.34)");
  topGlow.addColorStop(1, "rgba(52, 211, 153, 0)");
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, STATE_IMAGE_WIDTH, 900);

  const bottomGlow = ctx.createRadialGradient(70, 1710, 0, 70, 1710, 520);
  bottomGlow.addColorStop(0, "rgba(45, 212, 191, 0.18)");
  bottomGlow.addColorStop(1, "rgba(45, 212, 191, 0)");
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 1200, STATE_IMAGE_WIDTH, 720);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.055)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(990, 130, 330, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(30, 1780, 260, 0, Math.PI * 2);
  ctx.stroke();
}

function drawHeader(ctx: CanvasRenderingContext2D, storeName: string) {
  fillRoundedRect(ctx, MARGIN, 78, 64, 64, 20, "rgba(255, 255, 255, 0.14)");

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#d1fae5";
  ctx.font = `800 32px ${FONT_FAMILY}`;
  ctx.fillText("C", MARGIN + 32, 111);

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#6ee7b7";
  ctx.font = `600 22px ${FONT_FAMILY}`;
  ctx.fillText("CATÁLOGO DIGITAL", MARGIN + 84, 118);

  const name = storeName.trim() || "Mi tienda";
  drawFittedText(
    ctx,
    name,
    MARGIN,
    214,
    STATE_IMAGE_WIDTH - MARGIN * 2,
    62,
    38,
    800,
    WHITE,
  );

  ctx.fillStyle = MINT;
  ctx.font = `500 28px ${FONT_FAMILY}`;
  ctx.fillText("Productos destacados", MARGIN, 266);
}

function drawHeroProduct(
  ctx: CanvasRenderingContext2D,
  entry: CanvasProduct,
  currency: string,
) {
  const x = MARGIN;
  const y = PRODUCTS_TOP;
  const width = STATE_IMAGE_WIDTH - MARGIN * 2;
  const height = 1150;

  drawCardBase(ctx, x, y, width, height);

  const pad = 24;
  const imageX = x + pad;
  const imageY = y + pad;
  const imageWidth = width - pad * 2;
  const imageHeight = 660;

  drawProductImage(
    ctx,
    entry,
    imageX,
    imageY,
    imageWidth,
    imageHeight,
    26,
  );

  drawPill(ctx, "DESTACADO", imageX + 28, imageY + 28, {
    background: "rgba(255, 255, 255, 0.94)",
    color: EMERALD,
  });

  const textX = x + 56;
  const textWidth = width - 112;
  const nameY = imageY + imageHeight + 84;

  ctx.font = `800 58px ${FONT_FAMILY}`;
  const name = drawWrappedText(
    ctx,
    entry.product.name.trim() || "Producto",
    textX,
    nameY,
    textWidth,
    70,
    2,
    INK,
  );

  const priceY = name.endY + 78;
  ctx.font = `800 54px ${FONT_FAMILY}`;
  ctx.fillStyle = EMERALD;
  ctx.fillText(
    formatMoney(entry.product.price, currency),
    textX,
    priceY,
  );

  const description = entry.product.description?.trim();
  if (description) {
    ctx.font = `500 27px ${FONT_FAMILY}`;
    drawWrappedText(
      ctx,
      description,
      textX,
      priceY + 50,
      textWidth,
      38,
      2,
      MUTED,
    );
  }

  drawCardCta(ctx, textX, y + height - 88, textWidth);
}

function drawProductList(
  ctx: CanvasRenderingContext2D,
  entries: CanvasProduct[],
  currency: string,
) {
  const count = entries.length;
  const gap = count === 2 ? 30 : count === 3 ? 24 : 20;
  const cardHeight =
    (PRODUCTS_BOTTOM - PRODUCTS_TOP - gap * (count - 1)) / count;

  entries.forEach((entry, index) => {
    const y = PRODUCTS_TOP + index * (cardHeight + gap);
    drawListCard(
      ctx,
      entry,
      MARGIN,
      y,
      STATE_IMAGE_WIDTH - MARGIN * 2,
      cardHeight,
      currency,
      count,
    );
  });
}

function drawListCard(
  ctx: CanvasRenderingContext2D,
  entry: CanvasProduct,
  x: number,
  y: number,
  width: number,
  height: number,
  currency: string,
  count: number,
) {
  drawCardBase(ctx, x, y, width, height);

  const pad = 18;
  const imageHeight = height - pad * 2;
  const imageWidth = count === 2 ? Math.min(360, imageHeight) : imageHeight;

  drawProductImage(
    ctx,
    entry,
    x + pad,
    y + pad,
    imageWidth,
    imageHeight,
    count === 2 ? 28 : 24,
  );

  const textX =
    x + pad + imageWidth + (count === 2 ? 44 : count === 3 ? 36 : 30);
  const textWidth = x + width - textX - (count === 2 ? 48 : 40);

  const nameFont = count === 2 ? 46 : count === 3 ? 42 : 32;
  const nameLineHeight = count === 2 ? 56 : count === 3 ? 50 : 38;
  const nameY = y + (count === 2 ? 104 : count === 3 ? 82 : 56);

  ctx.font = `800 ${nameFont}px ${FONT_FAMILY}`;
  const name = drawWrappedText(
    ctx,
    entry.product.name.trim() || "Producto",
    textX,
    nameY,
    textWidth,
    nameLineHeight,
    count === 2 ? 3 : 2,
    INK,
  );

  const priceFont = count === 2 ? 46 : count === 3 ? 38 : 30;
  const priceY =
    name.endY + (count === 2 ? 62 : count === 3 ? 58 : 38);

  ctx.font = `800 ${priceFont}px ${FONT_FAMILY}`;
  ctx.fillStyle = EMERALD;
  ctx.fillText(
    formatMoney(entry.product.price, currency),
    textX,
    priceY,
  );

  const description = entry.product.description?.trim();
  if (description) {
    const descriptionFont = count === 2 ? 25 : count === 3 ? 23 : 21;
    const descriptionLineHeight = count === 2 ? 35 : 31;
    const descriptionLines = count === 2 ? 3 : count === 3 ? 2 : 1;

    ctx.font = `500 ${descriptionFont}px ${FONT_FAMILY}`;
    drawWrappedText(
      ctx,
      description,
      textX,
      priceY + (count === 2 ? 50 : count === 3 ? 44 : 34),
      textWidth,
      descriptionLineHeight,
      descriptionLines,
      MUTED,
    );
  }

  if (count <= 3) {
    drawCardCta(ctx, textX, y + height - 88, textWidth);
  }
}

function drawCardBase(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.28)";
  ctx.shadowBlur = 38;
  ctx.shadowOffsetY = 16;
  fillRoundedRect(ctx, x, y, width, height, CARD_RADIUS, WHITE);
  ctx.restore();

  strokeRoundedRect(
    ctx,
    x,
    y,
    width,
    height,
    CARD_RADIUS,
    "rgba(255, 255, 255, 0.65)",
    2,
  );
}

function drawProductImage(
  ctx: CanvasRenderingContext2D,
  entry: CanvasProduct,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  if (entry.image) {
    drawCoverImage(ctx, entry.image, x, y, width, height, radius);
  } else {
    drawPlaceholder(ctx, entry.product.name, x, y, width, height, radius);
  }
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const sourceWidth = image.naturalWidth;
  const sourceHeight = image.naturalHeight;
  if (!sourceWidth || !sourceHeight) {
    drawPlaceholder(ctx, "", x, y, width, height, radius);
    return;
  }

  const scale = Math.max(width / sourceWidth, height / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  const drawX = x + (width - drawWidth) / 2;
  const drawY = y + (height - drawHeight) / 2;

  ctx.save();
  roundedRectPath(ctx, x, y, width, height, radius);
  ctx.clip();
  ctx.drawImage(image, drawX, drawY, drawWidth, drawHeight);
  ctx.restore();
}

function drawPlaceholder(
  ctx: CanvasRenderingContext2D,
  name: string,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.save();
  roundedRectPath(ctx, x, y, width, height, radius);
  ctx.clip();

  const background = ctx.createLinearGradient(x, y, x + width, y + height);
  background.addColorStop(0, "#d1fae5");
  background.addColorStop(1, "#f0fdf4");
  ctx.fillStyle = background;
  ctx.fillRect(x, y, width, height);

  ctx.fillStyle = "rgba(16, 185, 129, 0.12)";
  ctx.beginPath();
  ctx.arc(
    x + width * 0.82,
    y + height * 0.2,
    Math.min(width, height) * 0.3,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.beginPath();
  ctx.arc(
    x + width * 0.14,
    y + height * 0.9,
    Math.min(width, height) * 0.22,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  const initial =
    name.trim().charAt(0).toLocaleUpperCase("es") || "P";

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(5, 150, 105, 0.55)";
  ctx.font = `800 ${Math.round(Math.min(width, height) * 0.34)}px ${FONT_FAMILY}`;
  ctx.fillText(initial, x + width / 2, y + height / 2 - 6);

  ctx.fillStyle = "rgba(5, 150, 105, 0.7)";
  ctx.font = `600 ${Math.max(16, Math.round(Math.min(width, height) * 0.06))}px ${FONT_FAMILY}`;
  ctx.fillText("Sin foto", x + width / 2, y + height / 2 + Math.min(width, height) * 0.28);

  ctx.restore();
}

function drawCardCta(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
) {
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + width, y);
  ctx.stroke();

  ctx.fillStyle = EMERALD;
  ctx.font = `700 24px ${FONT_FAMILY}`;
  ctx.fillText("Pídelo por WhatsApp", x, y + 42);
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: { background: string; color: string },
) {
  ctx.font = `700 20px ${FONT_FAMILY}`;
  const textWidth = ctx.measureText(text).width;
  const width = textWidth + 46;
  const height = 48;

  fillRoundedRect(
    ctx,
    x,
    y,
    width,
    height,
    height / 2,
    options.background,
  );

  ctx.fillStyle = options.color;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + 23, y + height / 2 + 1);
  ctx.textBaseline = "alphabetic";
}

function drawFooter(ctx: CanvasRenderingContext2D, storeUrl: string) {
  const x = MARGIN;
  const y = FOOTER_TOP;
  const width = STATE_IMAGE_WIDTH - MARGIN * 2;

  fillRoundedRect(
    ctx,
    x,
    y,
    width,
    FOOTER_HEIGHT,
    34,
    "rgba(255, 255, 255, 0.09)",
  );
  strokeRoundedRect(
    ctx,
    x,
    y,
    width,
    FOOTER_HEIGHT,
    34,
    "rgba(255, 255, 255, 0.16)",
    2,
  );

  const iconX = x + 82;
  const iconY = y + 118;
  const iconGradient = ctx.createLinearGradient(
    iconX - 40,
    iconY - 40,
    iconX + 40,
    iconY + 40,
  );
  iconGradient.addColorStop(0, "#34d399");
  iconGradient.addColorStop(1, "#059669");
  ctx.fillStyle = iconGradient;
  ctx.beginPath();
  ctx.arc(iconX, iconY, 42, 0, Math.PI * 2);
  ctx.fill();

  drawWhatsAppGlyph(ctx, iconX, iconY);

  ctx.fillStyle = WHITE;
  ctx.font = `700 34px ${FONT_FAMILY}`;
  ctx.fillText("Haz tu pedido por WhatsApp", iconX + 72, y + 96);

  const shortUrl = storeUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const linkX = iconX + 72;
  const linkY = y + 122;
  const maxLinkWidth = x + width - linkX - 34;

  ctx.font = `600 25px ${FONT_FAMILY}`;
  const measuredWidth = Math.min(
    maxLinkWidth,
    ctx.measureText(shortUrl).width + 48,
  );

  fillRoundedRect(
    ctx,
    linkX,
    linkY,
    measuredWidth,
    56,
    16,
    "rgba(2, 44, 34, 0.55)",
  );

  drawFittedText(
    ctx,
    shortUrl,
    linkX + 24,
    linkY + 36,
    measuredWidth - 48,
    25,
    18,
    600,
    MINT,
  );

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.font = `500 22px ${FONT_FAMILY}`;
  ctx.fillText(
    "Hecho con CatalogoYa",
    STATE_IMAGE_WIDTH / 2,
    STATE_IMAGE_HEIGHT - 42,
  );
  ctx.textAlign = "left";
}

function drawWhatsAppGlyph(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
) {
  ctx.save();
  ctx.translate(centerX, centerY);

  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-14, 9);
  ctx.lineTo(-20, 24);
  ctx.lineTo(-3, 17);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#059669";
  for (const offset of [-8, 0, 8]) {
    ctx.beginPath();
    ctx.arc(offset, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  startSize: number,
  minSize: number,
  weight: number,
  color: string,
) {
  let size = startSize;
  ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;

  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
  }

  let display = text;
  if (ctx.measureText(display).width > maxWidth) {
    while (
      display.length > 1 &&
      ctx.measureText(`${display}…`).width > maxWidth
    ) {
      display = display.slice(0, -1);
    }
    display = `${display.trimEnd()}…`;
  }

  ctx.fillStyle = color;
  ctx.fillText(display, x, y);
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
  color: string,
): { endY: number; lines: number } {
  const lines = wrapText(ctx, text, maxWidth, maxLines);
  ctx.fillStyle = color;

  lines.forEach((line, index) => {
    ctx.fillText(line, x, y + index * lineHeight);
  });

  return {
    endY: y + Math.max(0, lines.length - 1) * lineHeight,
    lines: lines.length,
  };
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0 || maxLines <= 0) return [];

  const lines: string[] = [];
  let line = "";

  for (let index = 0; index < words.length; index++) {
    const word = words[index];
    const candidate = line ? `${line} ${word}` : word;

    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
      continue;
    }

    if (line) {
      lines.push(line);
      line = "";
      if (lines.length === maxLines) {
        return withEllipsis(ctx, lines, maxWidth);
      }
      index--;
      continue;
    }

    let chunk = word;
    while (chunk.length > 1 && ctx.measureText(chunk).width > maxWidth) {
      chunk = chunk.slice(0, -1);
    }
    lines.push(chunk);
    if (lines.length === maxLines) {
      return withEllipsis(ctx, lines, maxWidth);
    }

    const remainder = word.slice(chunk.length).trimStart();
    words[index] = remainder;
    if (remainder) index--;
  }

  if (line) lines.push(line);
  return lines;
}

function withEllipsis(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  maxWidth: number,
): string[] {
  let last = lines[lines.length - 1].trimEnd();

  while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
    last = last.slice(0, -1);
  }

  lines[lines.length - 1] = `${last}…`;
  return lines;
}
