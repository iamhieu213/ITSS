// services/translateService.js
import { GoogleGenerativeAI } from "@google/generative-ai";

// Utility to normalize whitespace: collapse multiple spaces/tabs/newlines into a single space and trim
import { v2 as GoogleTranslate } from "@google-cloud/translate";

function cleanWhitespace(text) {
  if (!text) return "";
  return text
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .trim();
}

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

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const withRetry = async (fn, maxRetries = 3, initialDelay = 1000) => {
  let lastError;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      // Nếu lỗi là do quá tải (503) hoặc rate limit (429), thử lại
      const isRetryable =
        error.message?.includes("503") ||
        error.message?.includes("overloaded") ||
        error.message?.includes("429") ||
        error.message?.includes("quota");

      if (!isRetryable || i === maxRetries - 1) break;

      const delay = initialDelay * Math.pow(2, i); // Exponential backoff
      console.warn(`Gemini overloaded, retrying in ${delay}ms (attempt ${i + 1}/${maxRetries})...`);
      await sleep(delay);
    }
  }
  throw lastError;
};

const translateWithGemini = async (text, from, to, mode) => {
  return await withRetry(async () => {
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
    const cleaned = cleanWhitespace(translated);

    return {
      originalText: text,
      translatedText: cleaned,
      from,
      to,
      provider: "gemini-2.5-flash-lite",
      mode,
    };
  });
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
      translatedText: cleanWhitespace(translatedText) || "",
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
  const providers = provider === "google" ? ["google", "gemini"] : ["gemini", "google"];
  let lastError;

  for (const p of providers) {
    try {
      if (p === "google") {
        if (!process.env.GOOGLE_TRANSLATE_KEY || !googleTranslateClient) {
          if (provider === "google") throw new Error("Google Translate chưa được cấu hình.");
          continue; // Bỏ qua nếu là fallback
        }
        return await translateWithGoogle(text, from, to);
      } else {
        return await translateWithGemini(text, from, to, mode);
      }
    } catch (error) {
      lastError = error;
      console.warn(`${p} failed, trying next provider if available. Error: ${error.message}`);
      // Nếu là lỗi cấu hình thì bỏ qua luôn để thử provider khác
      if (error.message?.includes("cấu hình") || error.message?.includes("chưa được khởi tạo")) {
        continue;
      }
      // Nếu là lỗi API nhưng vẫn còn provider khác, tiếp tục
    }
  }

  // Nếu tất cả đều thất bại
  console.error(`All translation providers failed.`);
  throw new Error(
    `Translation failed after trying ${providers.join(" and ")}. Last error: ${lastError?.message}`
  );
};
