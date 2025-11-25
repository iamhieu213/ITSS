// services/ocrService.js
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export const performOcrFromImage = async (
  imageBuffer,
  mimeType = "image/png"
) => {
  try {
    // 👇 ĐỔI MODEL Ở ĐÂY
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash", // hoặc "gemini-2.0-flash" nếu account bạn chưa có 2.5
    });

    const base64Image = imageBuffer.toString("base64");
    const imagePart = {
      inlineData: {
        data: base64Image,
        mimeType,
      },
    };

    const prompt =
      "Extract all readable text from this image. " +
      "Return ONLY the raw text, no explanation and no translation.";

    const result = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }, imagePart],
        },
      ],
    });

    const response = await result.response;
    const text = (await response.text())?.trim() || "";

    return {
      text
    };
  } catch (error) {
    console.error("OCR error (Gemini):", error);
    throw new Error("Failed to run OCR with Gemini");
  }
};
