"use client";

import { PDFDownloadLink } from "@react-pdf/renderer";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RecipePDF } from "@/components/RecipePDF";
import { getIndianLanguageByCode } from "@/lib/indianLanguages";

export default function RecipePDFDownload({ recipe, languageCode = "en" }) {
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

  return (
    <PDFDownloadLink
      key={`${safeBase}-${languageCode}`}
      document={<RecipePDF recipe={recipe} languageCode={languageCode} />}
      fileName={fileName}
    >
      {({ loading }) => (
        <Button
          variant="outline"
          className="border-2 border-orange-600 text-orange-700 hover:bg-orange-50 gap-2"
          disabled={loading}
        >
          <Download className="w-4 h-4" />
          {loading
            ? "Preparing PDF..."
            : languageCode === "en"
              ? "Download PDF"
              : `Download PDF (${activeLang.nativeName})`}
        </Button>
      )}
    </PDFDownloadLink>
  );
}
