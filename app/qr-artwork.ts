import type { CornerDotType, CornerSquareType, DotType, ErrorCorrectionLevel, Gradient } from "qr-code-styling";

export const artworkSize = 640;

export type Design = {
  pattern: DotType;
  corners: CornerSquareType;
  eyes: CornerDotType;
  ink: string;
  inkEnd: string;
  paper: string;
  fill: "solid" | "linear" | "radial";
  angle: number;
  transparent: boolean;
  logo: string;
  logoSize: number;
  frame: "none" | "outline" | "label";
  caption: string;
  correction: ErrorCorrectionLevel;
};

export const initialDesign: Design = {
  pattern: "square", corners: "square", eyes: "square", ink: "#161616", inkEnd: "#4b4b4b",
  paper: "#ffffff", fill: "solid", angle: 45, transparent: false, logo: "", logoSize: 25,
  frame: "none", caption: "", correction: "M",
};

function svgElement(tag: string, attributes: Record<string, string | number>) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  return element;
}

export async function renderArtwork(data: string, design: Design) {
  const { default: QRCodeStyling } = await import("qr-code-styling");
  const hasCaption = Boolean(design.caption.trim());
  const framed = design.frame !== "none";
  const size = framed || hasCaption ? 544 : artworkSize;
  const gradient: Gradient | undefined = design.fill === "solid" ? undefined : {
    type: design.fill, rotation: design.angle * Math.PI / 180,
    colorStops: [{ offset: 0, color: design.ink }, { offset: 1, color: design.inkEnd }],
  };
  const payload = new TextEncoder().encode(data);
  if (payload.length > 2953) throw new Error("QR content exceeds capacity");
  // The encoder reads one byte per code unit in Byte mode.
  const qr = new QRCodeStyling({
    type: "svg", width: size, height: size, margin: Math.ceil(size * 0.14), data: String.fromCharCode(...payload),
    qrOptions: { errorCorrectionLevel: design.correction, mode: "Byte" },
    dotsOptions: { type: design.pattern, color: design.ink, gradient },
    cornersSquareOptions: { type: design.corners, color: design.ink },
    cornersDotOptions: { type: design.eyes, color: design.ink },
    backgroundOptions: { color: "transparent" },
    image: design.logo || undefined,
    imageOptions: { imageSize: design.logoSize / 100, hideBackgroundDots: true, margin: 6 },
  });
  const raw = await qr.getRawData("svg");
  if (!(raw instanceof Blob)) throw new Error("QR artwork unavailable");

  const code = new DOMParser().parseFromString(await raw.text(), "image/svg+xml").documentElement;
  const svg = svgElement("svg", { width: artworkSize, height: artworkSize, viewBox: `0 0 ${artworkSize} ${artworkSize}` });
  if (!design.transparent) svg.append(svgElement("rect", { width: artworkSize, height: artworkSize, fill: design.paper }));
  if (design.pattern === "square" && design.corners === "square" && design.eyes === "square") {
    code.setAttribute("shape-rendering", "crispEdges");
  }
  code.setAttribute("x", String((artworkSize - size) / 2));
  code.setAttribute("y", String(framed || hasCaption ? 14 : 0));
  svg.append(code);

  if (framed) {
    svg.append(svgElement("rect", { x: 18, y: 18, width: 604, height: 604, fill: "none", stroke: design.ink, "stroke-width": 5 }));
    if (design.frame === "label") svg.append(svgElement("rect", { x: 18, y: 528, width: 604, height: 94, fill: design.ink }));
  }
  if (hasCaption || design.frame === "label") {
    const caption = svgElement("text", {
      x: 320, y: 580, "text-anchor": "middle", "dominant-baseline": "central",
      "font-family": "Arial, sans-serif", "font-size": 26, "font-weight": 700,
      fill: design.frame === "label" ? contrastText(design.ink) : design.ink,
    });
    caption.textContent = design.caption.trim() || "SCAN ME";
    svg.append(caption);
    const width = caption.textContent.length * 26;
    if (width > 550) {
      caption.setAttribute("textLength", "550");
      caption.setAttribute("lengthAdjust", "spacingAndGlyphs");
    }
  }
  return new XMLSerializer().serializeToString(svg);
}

function contrastText(hex: string) {
  const channels = hex.slice(1).match(/../g)!.map((value) => {
    const channel = parseInt(value, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722 > 0.179 ? "#000000" : "#ffffff";
}

function svgBlob(svg: string, size: number) {
  return new Blob([svg.replace(`width="${artworkSize}" height="${artworkSize}"`, `width="${size}" height="${size}"`)], { type: "image/svg+xml" });
}

async function rasterize(svg: string, size: number, white = false) {
  const url = URL.createObjectURL(svgBlob(svg, size));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    if (white) {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, size, size);
    }
    context.drawImage(image, 0, 0, size, size);
    return { canvas, context };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function validateArtwork(svg: string, data: string, size = artworkSize) {
  const [{ default: jsQR }, { context }] = await Promise.all([import("jsqr"), rasterize(svg, size, true)]);
  const pixels = context.getImageData(0, 0, size, size);
  return jsQR(pixels.data, size, size)?.data === data;
}

export type ExportFormat = "png" | "svg" | "jpeg" | "webp" | "pdf";

export async function exportArtwork(svg: string, format: ExportFormat, size: number) {
  if (format === "svg") return svgBlob(svg, size);
  const { canvas } = await rasterize(svg, size, format === "jpeg");
  const mime = format === "pdf" ? "image/png" : `image/${format}`;
  const image = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob?.type === mime) resolve(blob);
      else reject(new Error(`${mime} export is unavailable in this browser.`));
    }, mime, 0.95);
  });
  if (format !== "pdf") return image;

  const { PDFDocument } = await import("pdf-lib");
  const document = await PDFDocument.create();
  const pageSize = size * 0.75;
  const page = document.addPage([pageSize, pageSize]);
  const embedded = await document.embedPng(await image.arrayBuffer());
  page.drawImage(embedded, { x: 0, y: 0, width: pageSize, height: pageSize });
  return new Blob([new Uint8Array(await document.save())], { type: "application/pdf" });
}
