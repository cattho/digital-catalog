import QRCode from "qrcode";

export const QR_IMAGE_WIDTH = 1080;
export const QR_IMAGE_HEIGHT = 1350;

const FONT_FAMILY =
  '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif';
const WHITE = "#ffffff";
const INK = "#0f172a";
const MUTED = "#64748b";
const EMERALD = "#059669";

export type QrImageInput = {
  storeName: string;
  storeUrl: string;
};

/**
 * Genera la imagen descargable/compartible del código QR de la tienda
 * (1080 x 1350 px). Usa Canvas nativo y la librería `qrcode` para la matriz.
 */
export async function generateQrImage(input: QrImageInput): Promise<Blob> {
  if (!input.storeUrl) {
    throw new Error("Falta el enlace de la tienda.");
  }

  await loadFonts();

  const canvas = document.createElement("canvas");
  canvas.width = QR_IMAGE_WIDTH;
  canvas.height = QR_IMAGE_HEIGHT;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo preparar el lienzo.");

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = WHITE;
  ctx.fillRect(0, 0, QR_IMAGE_WIDTH, QR_IMAGE_HEIGHT);

  // Barra superior de marca.
  ctx.fillStyle = EMERALD;
  ctx.fillRect(0, 0, QR_IMAGE_WIDTH, 24);

  const storeName = input.storeName.trim() || "Mi tienda";
  drawFittedText(ctx, storeName, {
    x: QR_IMAGE_WIDTH / 2,
    y: 150,
    maxWidth: 900,
    fontSize: 64,
    weight: 800,
    color: INK,
  });

  ctx.font = `500 30px ${FONT_FAMILY}`;
  ctx.fillStyle = MUTED;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Escanea para ver el catálogo", QR_IMAGE_WIDTH / 2, 225);

  const qrSize = 760;
  const qrX = (QR_IMAGE_WIDTH - qrSize) / 2;
  const qrY = 300;

  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, input.storeUrl, {
    width: qrSize,
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: INK, light: WHITE },
  });

  // Marco suave alrededor del QR para separarlo del fondo blanco.
  ctx.strokeStyle = "#d1fae5";
  ctx.lineWidth = 4;
  roundedRectPath(ctx, qrX - 12, qrY - 12, qrSize + 24, qrSize + 24, 32);
  ctx.stroke();

  ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

  const displayUrl = input.storeUrl.replace(/^https?:\/\//, "");
  drawFittedText(ctx, displayUrl, {
    x: QR_IMAGE_WIDTH / 2,
    y: 1170,
    maxWidth: 900,
    fontSize: 32,
    weight: 600,
    color: EMERALD,
  });

  ctx.font = `500 24px ${FONT_FAMILY}`;
  ctx.fillStyle = MUTED;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Hecho con CatalogoYa", QR_IMAGE_WIDTH / 2, 1270);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("No se pudo generar el código QR."));
    }, "image/png");
  });
}

async function loadFonts() {
  if (typeof document === "undefined" || !document.fonts) return;

  try {
    await Promise.race([
      Promise.all([
        document.fonts.load(`800 64px ${FONT_FAMILY}`),
        document.fonts.load(`600 32px ${FONT_FAMILY}`),
        document.fonts.load(`500 30px ${FONT_FAMILY}`),
        document.fonts.ready,
      ]),
      new Promise((resolve) => window.setTimeout(resolve, 1500)),
    ]);
  } catch {
    // Si la fuente no está disponible, Canvas usa la fuente del sistema.
  }
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  options: {
    x: number;
    y: number;
    maxWidth: number;
    fontSize: number;
    weight: number;
    color: string;
  },
) {
  let size = options.fontSize;
  const minimumSize = 24;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  while (size > minimumSize) {
    ctx.font = `${options.weight} ${size}px ${FONT_FAMILY}`;
    if (ctx.measureText(text).width <= options.maxWidth) break;
    size -= 2;
  }

  ctx.font = `${options.weight} ${size}px ${FONT_FAMILY}`;

  let value = text;
  while (value.length > 4 && ctx.measureText(value).width > options.maxWidth) {
    value = `${value.slice(0, -2).trimEnd()}…`;
  }

  ctx.fillStyle = options.color;
  ctx.fillText(value, options.x, options.y);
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
