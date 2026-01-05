// services/translateService.js
import { GoogleGenerativeAI } from "@google/generative-ai";
import { v2 as GoogleTranslate } from "@google-cloud/translate";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Khởi tạo Google Translate client chỉ khi có key
let googleTranslateClient = null;
if (process.env.GOOGLE_TRANSLATE_KEY) {
  try {
    googleTranslateClient = new GoogleTranslate.Translate({
      key: process.env.GOOGLE_TRANSLATE_KEY,
    });
  } catch (error) {
    console.error("Failed to initialize Google Translate client:", error);
  }
}

const buildGeminiPrompt = (text, from, to, mode) => {
  const fromLabel = from === "auto" ? "auto-detected source language" : from;

  if (mode === "furigana") {
    return `
You are a Japanese tutor. Add furigana (hiragana readings) for every kanji word in the following Japanese text.
Return ONLY the annotated text. For each kanji word, append its hiragana reading in parentheses immediately after the word.
Use pure hiragana for the readings, for example: 東京 should become 東京(とうきょう), 勉強 should become 勉強(べんきょう).
If a token contains only hiragana/katakana/latin characters, keep it unchanged and DO NOT add parentheses.
Preserve the original sentence order and punctuation.

Text:
${text}
`.trim();
  }

  if (mode === "definition") {
    return `
You are a bilingual dictionary. Provide a concise definition/explanation of the following text in ${to}.
Limit the answer to 2 sentences. Do not add extra commentary.

Text:
${text}
`.trim();
  }

  if (mode === "example") {
    return `
You are a language tutor. Generate one example sentence in ${to} that uses the meaning of the following text.
Return ONLY the example sentence.

Text:
${text}
`.trim();
  }

  return `
Translate the following text from ${fromLabel} to ${to}.
Return ONLY the translated text, no notes, no explanation.

Text:
${text}
`.trim();
};

const translateWithGemini = async (text, from, to, mode) => {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash-lite",
  });

  const prompt = buildGeminiPrompt(text, from, to, mode);

  const result = await model.generateContent({
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ],
  });

  const response = await result.response;
  const translated = (await response.text())?.trim() || "";

  return {
    originalText: text,
    translatedText: translated,
    from,
    to,
    provider: "gemini-2.5-flash-lite",
    mode,
  };
};

const translateWithGoogle = async (text, from, to) => {
  if (!process.env.GOOGLE_TRANSLATE_KEY) {
    throw new Error("GOOGLE_TRANSLATE_KEY không được cấu hình. Vui lòng kiểm tra biến môi trường.");
  }

  if (!googleTranslateClient) {
    throw new Error("Google Translate client chưa được khởi tạo. Vui lòng kiểm tra cấu hình.");
  }

  try {
    const [translatedText] = await googleTranslateClient.translate(text, {
      from: from === "auto" ? undefined : from,
      to,
    });

    return {
      originalText: text,
      translatedText: translatedText?.trim() || "",
      from,
      to,
      provider: "google-translate",
      mode: "translate",
    };
  } catch (error) {
    console.error("Google Translate API error:", error);
    // Nếu lỗi do API key hoặc quota, trả về lỗi rõ ràng
    if (error.message?.includes("API key") || error.message?.includes("quota") || error.message?.includes("403")) {
      throw new Error("Google Translate API key không hợp lệ hoặc đã hết quota. Vui lòng kiểm tra cấu hình.");
    }
    if (error.message?.includes("429")) {
      throw new Error("Google Translate API đã đạt giới hạn. Vui lòng thử lại sau.");
    }
    throw new Error(`Lỗi Google Translate: ${error.message || "Lỗi không xác định"}`);
  }
};

export const translateTextService = async (
  text,
  from = "auto",
  to = "vi",
  mode = "translate",
  provider = "gemini"
) => {
  try {
    if (provider === "google") {
      try {
        return await translateWithGoogle(text, from, to);
      } catch (googleError) {
        // Nếu Google Translate không khả dụng, fallback sang Gemini
        console.warn("Google Translate failed, falling back to Gemini:", googleError.message);
        if (!process.env.GOOGLE_TRANSLATE_KEY || googleError.message?.includes("cấu hình")) {
          console.log("Using Gemini as fallback for Google Translate");
          return await translateWithGemini(text, from, to, mode);
        }
        // Nếu là lỗi khác (API, quota), vẫn throw để người dùng biết
        throw googleError;
      }
    }

    return await translateWithGemini(text, from, to, mode);
  } catch (error) {
    console.error(`Translate error (${provider}):`, error);
    throw new Error(
      provider === "google"
        ? `Failed to translate text with Google Translate: ${error.message}`
        : `Failed to translate text with Gemini: ${error.message}`
    );
  }
};
