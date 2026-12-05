"use client";

import React, { Component, useSyncExternalStore } from "react";
import { PDFDownloadLink } from "@react-pdf/renderer";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RecipePDF } from "@/components/RecipePDF";
import { getIndianLanguageByCode } from "@/lib/indianLanguages";

class PDFErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("Recipe PDF render error:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Button
          variant="outline"
          disabled
          className="border-2 border-stone-300 text-stone-500 gap-2"
        >
          <Download className="w-4 h-4" />
          PDF Unavailable
        </Button>
      );
    }
    return this.props.children;
  }
}

const emptySubscribe = () => () => {};

export default function RecipePDFDownload({ recipe, languageCode = "en" }) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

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

  if (!mounted) {
    return (
      <Button
        variant="outline"
        disabled
        className="border-2 border-orange-600 text-orange-700 gap-2"
      >
        <Download className="w-4 h-4" />
        Preparing PDF...
      </Button>
    );
  }

  return (
    <PDFErrorBoundary key={`${safeBase}-${languageCode}`}>
      <PDFDownloadLink
        document={<RecipePDF recipe={recipe} languageCode={languageCode} />}
        fileName={fileName}
      >
        {({ loading, error }) => (
          <Button
            variant="outline"
            className="border-2 border-orange-600 text-orange-700 hover:bg-orange-50 gap-2"
            disabled={loading || Boolean(error)}
          >
            <Download className="w-4 h-4" />
            {error
              ? "PDF Unavailable"
              : loading
                ? "Preparing PDF..."
                : languageCode === "en"
                  ? "Download PDF"
                  : `Download PDF (${activeLang.nativeName})`}
          </Button>
        )}
      </PDFDownloadLink>
    </PDFErrorBoundary>
  );
}
