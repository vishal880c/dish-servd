"use client";

import React, { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getIndianLanguageByCode } from "@/lib/indianLanguages";
import { toast } from "sonner";

const GOOGLE_FONT_SLUGS = {
  en: "Noto+Sans:wght@400;700",
  hi: "Noto+Sans+Devanagari:wght@400;700",
  bho: "Noto+Sans+Devanagari:wght@400;700",
  mr: "Noto+Sans+Devanagari:wght@400;700",
  bn: "Noto+Sans+Bengali:wght@400;700",
  ta: "Noto+Sans+Tamil:wght@400;700",
  te: "Noto+Sans+Telugu:wght@400;700",
  gu: "Noto+Sans+Gujarati:wght@400;700",
  kn: "Noto+Sans+Kannada:wght@400;700",
  ml: "Noto+Sans+Malayalam:wght@400;700",
  pa: "Noto+Sans+Gurmukhi:wght@400;700",
  ur: "Noto+Sans+Arabic:wght@400;700",
};

const SCRIPT_FONT_FAMILIES = {
  en: '"Noto Sans", system-ui, -apple-system, sans-serif',
  hi: '"Noto Sans Devanagari", "Noto Sans", "Nirmala UI", "Kohinoor Devanagari", sans-serif',
  bho: '"Noto Sans Devanagari", "Noto Sans", "Nirmala UI", "Kohinoor Devanagari", sans-serif',
  mr: '"Noto Sans Devanagari", "Noto Sans", "Nirmala UI", "Kohinoor Devanagari", sans-serif',
  bn: '"Noto Sans Bengali", "Noto Sans", "Nirmala UI", "Kohinoor Bangla", sans-serif',
  ta: '"Noto Sans Tamil", "Noto Sans", "Nirmala UI", "InaiMathi", sans-serif',
  te: '"Noto Sans Telugu", "Noto Sans", "Nirmala UI", "Kohinoor Telugu", sans-serif',
  gu: '"Noto Sans Gujarati", "Noto Sans", "Nirmala UI", "Kohinoor Gujarati", sans-serif',
  kn: '"Noto Sans Kannada", "Noto Sans", "Nirmala UI", "Kannada Sangam MN", sans-serif',
  ml: '"Noto Sans Malayalam", "Noto Sans", "Nirmala UI", "Malayalam Sangam MN", sans-serif',
  pa: '"Noto Sans Gurmukhi", "Noto Sans", "Nirmala UI", "Gurmukhi MN", sans-serif',
  ur: '"Noto Sans Arabic", "Noto Sans", "Segoe UI", "Tahoma", sans-serif',
};

async function ensureBrowserScriptFont(languageCode) {
  if (typeof document === "undefined") return;
  const slug = GOOGLE_FONT_SLUGS[languageCode];
  if (slug) {
    const linkId = `pdf-font-${languageCode}`;
    if (!document.getElementById(linkId)) {
      const link = document.createElement("link");
      link.id = linkId;
      link.rel = "stylesheet";
      link.href = `https://fonts.googleapis.com/css2?family=${slug}&display=swap`;
      document.head.appendChild(link);
    }
  }

  if (document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
  }
}

function dataUrlToUint8Array(dataUrl) {
  const base64 = dataUrl.split(",")[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function buildPdfBlobFromJpegs(pages) {
  const encoder = new TextEncoder();
  const chunks = [];
  let byteOffset = 0;

  const pushBytes = (uint8) => {
    chunks.push(uint8);
    byteOffset += uint8.length;
  };
  const pushText = (str) => pushBytes(encoder.encode(str));

  const pageWidthPt = 595.28;
  const pageHeightPt = 841.89;
  const totalObjs = 2 + pages.length * 3;
  const offsets = new Array(totalObjs + 1).fill(0);

  pushText("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");

  const startObj = (id) => {
    offsets[id] = byteOffset;
    pushText(`${id} 0 obj\n`);
  };
  const endObj = () => pushText("\nendobj\n");

  // 1: Catalog
  startObj(1);
  pushText("<< /Type /Catalog /Pages 2 0 R >>");
  endObj();

  // 2: Pages
  const kidsRefs = pages.map((_, idx) => `${3 + idx * 3} 0 R`).join(" ");
  startObj(2);
  pushText(`<< /Type /Pages /Kids [ ${kidsRefs} ] /Count ${pages.length} >>`);
  endObj();

  // Pages (Page + Content + Image XObject)
  pages.forEach((page, idx) => {
    const pageId = 3 + idx * 3;
    const contentId = 4 + idx * 3;
    const imgId = 5 + idx * 3;

    startObj(pageId);
    pushText(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidthPt} ${pageHeightPt}] /Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    endObj();

    const streamCmd = `q ${pageWidthPt} 0 0 ${pageHeightPt} 0 0 cm /Im0 Do Q`;
    startObj(contentId);
    pushText(
      `<< /Length ${streamCmd.length} >>\nstream\n${streamCmd}\nendstream`
    );
    endObj();

    startObj(imgId);
    pushText(
      `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.bytes.length} >>\nstream\n`
    );
    pushBytes(page.bytes);
    pushText("\nendstream");
    endObj();
  });

  const xrefOffset = byteOffset;
  pushText(`xref\n0 ${totalObjs + 1}\n`);
  pushText("0000000000 65535 f \n");
  for (let i = 1; i <= totalObjs; i++) {
    pushText(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }

  pushText(
    `trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  );

  return new Blob(chunks, { type: "application/pdf" });
}

function wrapTextLines(ctx, text, maxWidth) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (ctx.measureText(word).width <= maxWidth) {
        current = word;
      } else {
        // Hard-break unusually long tokens
        let chunk = "";
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function generateRecipePdfBlob(recipe, languageCode) {
  await ensureBrowserScriptFont(languageCode);

  const activeLang = getIndianLanguageByCode(languageCode);
  const labels = activeLang.pdfLabels;
  const fontStack = SCRIPT_FONT_FAMILIES[languageCode] || SCRIPT_FONT_FAMILIES.en;
  const isRtl = Boolean(activeLang.rtl);

  const width = 1240;
  const height = 1754;
  const padX = 84;
  const topPad = 84;
  const bottomLimit = height - 96;
  const contentWidth = width - padX * 2;
  const anchorX = isRtl ? width - padX : padX;

  const canvases = [];
  let ctx = null;
  let y = topPad;

  const newPage = () => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);

    // Subtle top accent bar
    context.fillStyle = "#ea580c";
    context.fillRect(0, 0, width, 14);

    context.direction = isRtl ? "rtl" : "ltr";
    context.textAlign = isRtl ? "right" : "left";
    context.textBaseline = "top";

    canvases.push(canvas);
    ctx = context;
    y = topPad;
  };

  const ensureSpace = (needed) => {
    if (!ctx || y + needed > bottomLimit) {
      newPage();
    }
  };

  const drawWrapped = (text, { size = 22, bold = false, color = "#292524", lineHeight = 1.45, indent = 0 } = {}) => {
    if (!text) return;
    ctx.font = `${bold ? "700" : "400"} ${size}px ${fontStack}`;
    ctx.fillStyle = color;
    const drawX = isRtl ? anchorX - indent : anchorX + indent;
    const lines = wrapTextLines(ctx, text, contentWidth - indent);
    const stepY = Math.round(size * lineHeight);
    for (const line of lines) {
      ensureSpace(stepY);
      ctx.font = `${bold ? "700" : "400"} ${size}px ${fontStack}`;
      ctx.fillStyle = color;
      ctx.fillText(line, drawX, y);
      y += stepY;
    }
  };

  newPage();

  // Title & Description
  drawWrapped(recipe.title || "Recipe", {
    size: 40,
    bold: true,
    color: "#1c1917",
    lineHeight: 1.25,
  });
  y += 10;

  if (recipe.description) {
    drawWrapped(recipe.description, {
      size: 22,
      color: "#57534e",
      lineHeight: 1.45,
    });
    y += 18;
  }

  // Meta bar
  const totalMins =
    (parseInt(recipe.prepTime, 10) || 0) + (parseInt(recipe.cookTime, 10) || 0);
  const metaParts = [
    recipe.cuisine
      ? `${recipe.cuisine}${recipe.category ? ` | ${recipe.category}` : ""}`
      : null,
    totalMins > 0 ? `${totalMins} ${labels.minsTotal}` : null,
    recipe.servings ? `${recipe.servings} ${labels.servings}` : null,
    recipe.nutrition?.calories
      ? `${recipe.nutrition.calories} ${labels.calPerServing}`
      : null,
  ].filter(Boolean);

  if (metaParts.length > 0) {
    const metaText = metaParts.join("   •   ");
    ctx.font = `600 20px ${fontStack}`;
    const metaLines = wrapTextLines(ctx, metaText, contentWidth - 36);
    const boxHeight = metaLines.length * 30 + 26;
    ensureSpace(boxHeight + 16);

    ctx.fillStyle = "#fff7ed";
    ctx.fillRect(padX, y, contentWidth, boxHeight);
    ctx.strokeStyle = "#fed7aa";
    ctx.lineWidth = 2;
    ctx.strokeRect(padX, y, contentWidth, boxHeight);

    y += 14;
    drawWrapped(metaText, {
      size: 20,
      bold: true,
      color: "#9a3412",
      lineHeight: 1.45,
      indent: 18,
    });
    y += 22;
  }

  // Divider
  ensureSpace(16);
  ctx.fillStyle = "#e7e5e4";
  ctx.fillRect(padX, y, contentWidth, 2);
  y += 26;

  // Ingredients
  const ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
  if (ingredients.length > 0) {
    ensureSpace(50);
    drawWrapped(labels.ingredients, {
      size: 28,
      bold: true,
      color: "#c2410c",
      lineHeight: 1.35,
    });
    y += 8;

    for (const ing of ingredients) {
      drawWrapped(`•  ${ing?.item || ""} – ${ing?.amount || ""}`, {
        size: 21,
        color: "#1c1917",
        lineHeight: 1.45,
        indent: 12,
      });
      y += 4;
    }
    y += 18;
  }

  // Instructions
  const instructions = Array.isArray(recipe.instructions) ? recipe.instructions : [];
  if (instructions.length > 0) {
    ensureSpace(60);
    drawWrapped(labels.instructions, {
      size: 28,
      bold: true,
      color: "#c2410c",
      lineHeight: 1.35,
    });
    y += 10;

    instructions.forEach((step, idx) => {
      ensureSpace(70);
      const stepNum = step?.step ?? idx + 1;
      drawWrapped(`${stepNum}. ${step?.title || ""}`, {
        size: 22,
        bold: true,
        color: "#1c1917",
        lineHeight: 1.4,
      });
      if (step?.instruction) {
        drawWrapped(step.instruction, {
          size: 21,
          color: "#44403c",
          lineHeight: 1.48,
          indent: 18,
        });
      }
      if (step?.tip) {
        drawWrapped(`${labels.tipPrefix}: ${step.tip}`, {
          size: 19,
          color: "#9a3412",
          lineHeight: 1.42,
          indent: 18,
        });
      }
      y += 14;
    });
  }

  // Chef's Tips
  const tips = Array.isArray(recipe.tips) ? recipe.tips : [];
  if (tips.length > 0) {
    ensureSpace(60);
    y += 6;
    drawWrapped(labels.tips, {
      size: 28,
      bold: true,
      color: "#c2410c",
      lineHeight: 1.35,
    });
    y += 8;

    for (const tip of tips) {
      drawWrapped(`•  ${tip}`, {
        size: 21,
        color: "#292524",
        lineHeight: 1.45,
        indent: 12,
      });
      y += 4;
    }
  }

  // Footer
  ensureSpace(50);
  y += 20;
  ctx.fillStyle = "#e7e5e4";
  ctx.fillRect(padX, y, contentWidth, 1.5);
  y += 14;
  ctx.direction = "ltr";
  ctx.textAlign = "center";
  ctx.font = `400 18px ${fontStack}`;
  ctx.fillStyle = "#78716c";
  ctx.fillText(
    `${labels.generatedBy} (${activeLang.nativeName})`,
    width / 2,
    y
  );

  const pageImages = canvases.map((canvas) => ({
    width: canvas.width,
    height: canvas.height,
    bytes: dataUrlToUint8Array(canvas.toDataURL("image/jpeg", 0.92)),
  }));

  return buildPdfBlobFromJpegs(pageImages);
}

export default function RecipePDFDownload({ recipe, languageCode = "en" }) {
  const [generating, setGenerating] = useState(false);

  if (!recipe) return null;

  const activeLang = getIndianLanguageByCode(languageCode);
  const safeBase =
    (recipe.title || "recipe")
      .replace(/[\\/:*?"<>|]+/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .toLowerCase() || "recipe";
  const fileName =
    languageCode === "en"
      ? `${safeBase}.pdf`
      : `${safeBase}-${languageCode}.pdf`;

  const handleDownload = async () => {
    try {
      setGenerating(true);
      const blob = await generateRecipePdfBlob(recipe, languageCode);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast.success(`Downloaded PDF (${activeLang.nativeName})`);
    } catch (error) {
      console.error("Failed to generate recipe PDF:", error);
      toast.error("Could not generate PDF. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      onClick={handleDownload}
      disabled={generating}
      className="border-2 border-orange-600 text-orange-700 hover:bg-orange-50 gap-1.5 sm:gap-2 text-xs sm:text-sm px-3 sm:px-4"
    >
      {generating ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Download className="w-4 h-4" />
      )}
      {generating
        ? "Preparing PDF..."
        : languageCode === "en"
          ? "Download PDF"
          : `Download PDF (${activeLang.nativeName})`}
    </Button>
  );
}
