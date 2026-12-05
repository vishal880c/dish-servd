import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from "@react-pdf/renderer";
import {
  INDIAN_LANGUAGES,
  getIndianLanguageByCode,
} from "@/lib/indianLanguages";

const registeredFamilies = new Set();
let hyphenationConfigured = false;

function ensurePdfFontsRegistered(langConfig) {
  if (!hyphenationConfigured) {
    Font.registerHyphenationCallback((word) => [word]);
    hyphenationConfigured = true;
  }

  const baseLang = INDIAN_LANGUAGES[0]; // NotoSans (Latin, digits, punctuation)
  const toRegister = [baseLang, langConfig];

  for (const lang of toRegister) {
    if (!lang?.pdfFontFamily || registeredFamilies.has(lang.pdfFontFamily)) {
      continue;
    }
    Font.register({
      family: lang.pdfFontFamily,
      fonts: [
        { src: lang.pdfFontRegularUrl, fontWeight: "normal" },
        { src: lang.pdfFontBoldUrl, fontWeight: "bold" },
      ],
    });
    registeredFamilies.add(lang.pdfFontFamily);
  }
}

const ASCII_AND_SYMBOLS_RE = /([A-Za-z0-9•–—|/:.%()+\-]+)/g;

function MixedText({ text, fontFamily, style }) {
  if (text === null || text === undefined) return null;
  const str = String(text);

  if (fontFamily === "NotoSans") {
    return <Text style={style}>{str}</Text>;
  }

  const parts = str.split(ASCII_AND_SYMBOLS_RE);
  return (
    <Text style={style}>
      {parts.map((part, idx) => {
        if (!part) return null;
        const isAsciiSegment = /^[A-Za-z0-9•–—|/:.%()+\-]+$/.test(part);
        if (isAsciiSegment) {
          return (
            <Text key={idx} style={{ fontFamily: "NotoSans" }}>
              {part}
            </Text>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </Text>
  );
}

export function RecipePDF({ recipe, languageCode = "en" }) {
  const activeLang = getIndianLanguageByCode(languageCode);
  ensurePdfFontsRegistered(activeLang);

  const fontFamily = activeLang.pdfFontFamily || "NotoSans";
  const labels = activeLang.pdfLabels;
  const textAlign = activeLang.rtl ? "right" : "left";

  const styles = StyleSheet.create({
    page: {
      padding: 32,
      fontSize: 10.5,
      fontFamily,
      lineHeight: 1.5,
      color: "#1c1917",
    },
    header: {
      marginBottom: 14,
      paddingBottom: 10,
      borderBottomWidth: 1.5,
      borderBottomColor: "#ea580c",
    },
    title: {
      fontSize: 20,
      fontWeight: "bold",
      marginBottom: 6,
      color: "#1c1917",
      textAlign,
    },
    description: {
      fontSize: 10.5,
      color: "#57534e",
      marginBottom: 4,
      textAlign,
    },
    metaRow: {
      flexDirection: activeLang.rtl ? "row-reverse" : "row",
      flexWrap: "wrap",
      gap: 10,
      marginBottom: 14,
      padding: 8,
      backgroundColor: "#fff7ed",
      borderRadius: 4,
    },
    metaText: {
      fontSize: 9.5,
      color: "#7c2d12",
      textAlign,
    },
    section: {
      marginBottom: 14,
    },
    heading: {
      fontSize: 13,
      fontWeight: "bold",
      color: "#c2410c",
      marginBottom: 6,
      textAlign,
    },
    bulletItem: {
      fontSize: 10,
      marginBottom: 3,
      textAlign,
    },
    stepBlock: {
      marginBottom: 8,
    },
    stepTitle: {
      fontSize: 10.5,
      fontWeight: "bold",
      marginBottom: 2,
      textAlign,
    },
    stepBody: {
      fontSize: 10,
      color: "#292524",
      textAlign,
    },
    stepTip: {
      fontSize: 9.5,
      color: "#9a3412",
      marginTop: 2,
      textAlign,
    },
    footer: {
      marginTop: 12,
      paddingTop: 8,
      borderTopWidth: 0.5,
      borderTopColor: "#d6d3d1",
      fontSize: 8.5,
      color: "#78716c",
      textAlign: "center",
    },
  });

  const totalMins =
    (parseInt(recipe?.prepTime, 10) || 0) +
    (parseInt(recipe?.cookTime, 10) || 0);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Title & Description */}
        <View style={styles.header}>
          <MixedText
            text={recipe?.title}
            fontFamily={fontFamily}
            style={styles.title}
          />
          {recipe?.description ? (
            <MixedText
              text={recipe.description}
              fontFamily={fontFamily}
              style={styles.description}
            />
          ) : null}
        </View>

        {/* Meta */}
        <View style={styles.metaRow}>
          {recipe?.cuisine ? (
            <MixedText
              text={`${recipe.cuisine}${recipe.category ? ` | ${recipe.category}` : ""}`}
              fontFamily={fontFamily}
              style={styles.metaText}
            />
          ) : null}
          {totalMins > 0 ? (
            <MixedText
              text={`${totalMins} ${labels.minsTotal}`}
              fontFamily={fontFamily}
              style={styles.metaText}
            />
          ) : null}
          {recipe?.servings ? (
            <MixedText
              text={`${recipe.servings} ${labels.servings}`}
              fontFamily={fontFamily}
              style={styles.metaText}
            />
          ) : null}
          {recipe?.nutrition?.calories ? (
            <MixedText
              text={`${recipe.nutrition.calories} ${labels.calPerServing}`}
              fontFamily={fontFamily}
              style={styles.metaText}
            />
          ) : null}
        </View>

        {/* Ingredients */}
        {recipe?.ingredients?.length > 0 && (
          <View style={styles.section}>
            <MixedText
              text={labels.ingredients}
              fontFamily={fontFamily}
              style={styles.heading}
            />
            {recipe.ingredients.map((ing, i) => (
              <MixedText
                key={i}
                text={`• ${ing.item} – ${ing.amount}`}
                fontFamily={fontFamily}
                style={styles.bulletItem}
              />
            ))}
          </View>
        )}

        {/* Instructions */}
        {recipe?.instructions?.length > 0 && (
          <View style={styles.section}>
            <MixedText
              text={labels.instructions}
              fontFamily={fontFamily}
              style={styles.heading}
            />
            {recipe.instructions.map((step, idx) => (
              <View key={step.step || idx} style={styles.stepBlock}>
                <MixedText
                  text={`${step.step || idx + 1}. ${step.title || ""}`}
                  fontFamily={fontFamily}
                  style={styles.stepTitle}
                />
                <MixedText
                  text={step.instruction}
                  fontFamily={fontFamily}
                  style={styles.stepBody}
                />
                {step.tip ? (
                  <MixedText
                    text={`${labels.tipPrefix}: ${step.tip}`}
                    fontFamily={fontFamily}
                    style={styles.stepTip}
                  />
                ) : null}
              </View>
            ))}
          </View>
        )}

        {/* Tips */}
        {recipe?.tips?.length > 0 && (
          <View style={styles.section}>
            <MixedText
              text={labels.tips}
              fontFamily={fontFamily}
              style={styles.heading}
            />
            {recipe.tips.map((tip, i) => (
              <MixedText
                key={i}
                text={`• ${tip}`}
                fontFamily={fontFamily}
                style={styles.bulletItem}
              />
            ))}
          </View>
        )}

        {/* Footer */}
        <MixedText
          text={`${labels.generatedBy} (${activeLang.nativeName})`}
          fontFamily={fontFamily}
          style={styles.footer}
        />
      </Page>
    </Document>
  );
}
