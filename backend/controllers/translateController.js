// controllers/translateController.js
import { performOcrFromImage } from "../services/ocrService.js";
import { translateTextService } from "../services/translateService.js";

export const healthCheck = async (req, res) => {
  res.json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
};

export const translateTextController = async (req, res, next) => {
  try {
    const { text, from = "auto", to = "vi", mode = "translate" } = req.body;

    if (!text) {
      return res.status(400).json({
        success: false,
        message: "text is required",
      });
    }

    const result = await translateTextService(text, from, to, mode);

    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

export const translateImageController = async (req, res, next) => {
  try {
    const file = req.file;
    const { from = "auto", to = "vi" } = req.body;

    if (!file) {
      return res.status(400).json({
        success: false,
        message: "Image file is required (field name 'file')",
      });
    }

    // OCR bằng Gemini
    const ocrResult = await performOcrFromImage(
      file.buffer,
      file.mimetype || "image/png"
    );

    if (!ocrResult.text) {
      return res.status(500).json({
        success: false,
        message: "Cannot extract text from image",
      });
    }

    // Dịch bằng Gemini
    const translateResult = await translateTextService(
      ocrResult.text,
      from,
      to
    );

    res.json({
      success: true,
      data: {
        from,
        to,
        ocrText: ocrResult.text,
        translatedText: translateResult.translatedText,
        confidence: ocrResult.confidence,
        ocrProvider: ocrResult.provider,
        translateProvider: translateResult.provider,
      },
    });
  } catch (err) {
    next(err);
  }
};
