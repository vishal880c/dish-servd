import { GoogleGenerativeAI } from "@google/generative-ai";

const PREFERRED_FLASH_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-flash-latest",
  "gemini-3.8-flash",
];

let discoveredModelCache = null;

/**
 * Checks whether a real GEMINI_API_KEY is configured in the current environment.
 */
export function isGeminiConfigured() {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== "your-gemini-api-key-here");
}

/**
 * Discovers an available Flash model that supports generateContent for the current API key.
 */
async function discoverFlashModel(apiKey) {
  if (discoveredModelCache) return discoveredModelCache;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
        apiKey
      )}`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return null;

    const data = await res.json();
    const models = data.models || [];
    const candidate = models.find(
      (m) =>
        m.supportedGenerationMethods?.includes("generateContent") &&
        m.name?.toLowerCase().includes("flash") &&
        !m.name?.toLowerCase().includes("1.5")
    );

    if (candidate?.name) {
      discoveredModelCache = candidate.name.replace(/^models\//, "");
      return discoveredModelCache;
    }
  } catch (err) {
    console.warn("Model discovery skipped:", err.message);
  }
  return null;
}

/**
 * Calls Gemini with automatic model fallback and JSON output enforcement.
 */
export async function generateGeminiJson(contents, generationConfig = {}) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your-gemini-api-key-here") {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const modelsToTry = discoveredModelCache
    ? [discoveredModelCache, ...PREFERRED_FLASH_MODELS.filter((m) => m !== discoveredModelCache)]
    : [...PREFERRED_FLASH_MODELS];

  let lastError = null;

  for (const modelName of modelsToTry) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
          ...generationConfig,
        },
      });
      const result = await model.generateContent(contents);
      const text = result.response.text();
      discoveredModelCache = modelName;
      return parseJsonFromText(text);
    } catch (err) {
      lastError = err;
      const msg = (err?.message || "").toLowerCase();
      const shouldTryNext =
        msg.includes("404") ||
        msg.includes("503") ||
        msg.includes("429") ||
        msg.includes("not found") ||
        msg.includes("not supported") ||
        msg.includes("no longer available") ||
        msg.includes("service unavailable") ||
        msg.includes("high demand") ||
        msg.includes("overloaded");
      if (!shouldTryNext) {
        throw err;
      }
      console.warn(`Gemini model ${modelName} unavailable, trying next:`, err?.message);
    }
  }

  // Last-resort dynamic model lookup if static model names weren't enabled on this key
  const dynamicModel = await discoverFlashModel(apiKey);
  if (dynamicModel && !modelsToTry.includes(dynamicModel)) {
    const model = genAI.getGenerativeModel({
      model: dynamicModel,
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.2,
        ...generationConfig,
      },
    });
    const result = await model.generateContent(contents);
    return parseJsonFromText(result.response.text());
  }

  throw lastError || new Error("No compatible Gemini model available");
}

/**
 * Extracts and parses a JSON object or array from a Gemini text response.
 */
export function parseJsonFromText(text) {
  const cleaned = (text || "")
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/g, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const arrayMatch = cleaned.match(/\[[\s\S]*\]/);
    if (arrayMatch) {
      return JSON.parse(arrayMatch[0]);
    }
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    if (objMatch) {
      return JSON.parse(objMatch[0]);
    }
    throw new Error("Invalid JSON returned from AI model");
  }
}
