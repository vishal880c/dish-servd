"use client";

import React from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PDFDownloadLink } from "@react-pdf/renderer";
import { RecipePDF } from "./RecipePDF";

export default function RecipePDFDownload({ recipe }) {
  if (!recipe) return null;

  const fileName = `${(recipe.title || "recipe")
    .replace(/\s+/g, "-")
    .toLowerCase()}.pdf`;

  return (
    <PDFDownloadLink document={<RecipePDF recipe={recipe} />} fileName={fileName}>
      {({ loading }) => (
        <Button
          variant="outline"
          className="border-2 border-orange-600 text-orange-700 hover:bg-orange-50 gap-2"
          disabled={loading}
        >
          <Download className="w-4 h-4" />
          {loading ? "Preparing PDF..." : "Download PDF"}
        </Button>
      )}
    </PDFDownloadLink>
  );
}
