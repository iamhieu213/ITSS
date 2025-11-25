// services/translateService.js
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export const translateTextService = async (
  text,
  from = "auto",
  to = "vi",
  mode = "translate"
) => {
  try {
    // 👇 ĐỔI MODEL Ở ĐÂY
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash-lite", // hoặc "gemini-2.5-flash" nếu tài khoản bạn có
    });

    const fromLabel =
      from === "auto" ? "auto-detected source language" : from;

    let prompt = "";

    if (mode === "furigana") {
      prompt = `
You are a Japanese tutor. Add furigana (hiragana readings) for every kanji word in the following Japanese text.
Return ONLY the annotated text. For each kanji word, append its hiragana reading in parentheses immediately after the word.
Use pure hiragana for the readings, for example: 東京 should become 東京(とうきょう), 勉強 should become 勉強(べんきょう).
If a token contains only hiragana/katakana/latin characters, keep it unchanged and DO NOT add parentheses.
Preserve the original sentence order and punctuation.

Text:
${text}
`.trim();
    } else if (mode === "definition") {
      prompt = `
You are a bilingual dictionary. Provide a concise definition/explanation of the following text in ${to}.
Limit the answer to 2 sentences. Do not add extra commentary.

Text:
${text}
`.trim();
    } else if (mode === "example") {
      prompt = `
You are a language tutor. Generate one example sentence in ${to} that uses the meaning of the following text.
Return ONLY the example sentence.

Text:
${text}
`.trim();
    } else {
      prompt = `
Translate the following text from ${fromLabel} to ${to}.
Return ONLY the translated text, no notes, no explanation.

Text:
${text}
`.trim();
    }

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
  } catch (error) {
    console.error("Translate error (Gemini):", error);
    throw new Error("Failed to translate text with Gemini");
  }
};
