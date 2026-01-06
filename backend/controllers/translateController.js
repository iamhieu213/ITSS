// controllers/translateController.js
import { performOcrFromImage } from "../services/ocrService.js";
import { translateTextService } from "../services/translateService.js";
import TranslationHistory from "../models/TranslationHistoryModel.js";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";

export const healthCheck = async (req, res) => {
  res.json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
};

// Tùy chọn lưu lịch sử nếu có user đăng nhập (req.user được gán bởi authenticate)
const maybeSaveHistory = async ({
  userId,
  sourceText,
  translatedText,
  sourceLanguage,
  targetLanguage,
  translationType,
  fileInfo,
  saveHistory = true, // Mặc định là true để giữ tương thích
}) => {
  if (!userId || !saveHistory) return;
  await TranslationHistory.create({
    userId,
    sourceText,
    translatedText,
    sourceLanguage,
    targetLanguage,
    translationType,
    fileInfo,
  });
};

export const translateTextController = async (req, res, next) => {
  try {
    const {
      text,
      from = "auto",
      to = "vi",
      mode = "translate",
      provider = "gemini",
      saveHistory = true, // Mặc định lưu, nhưng có thể tắt bằng cách gửi saveHistory: false
    } = req.body;

    if (!text) {
      return res.status(400).json({
        success: false,
        message: "text is required",
      });
    }

    if (provider === "google" && mode !== "translate") {
      return res.status(400).json({
        success: false,
        message: "Google Translate only supports translate mode",
      });
    }

    const result = await translateTextService(text, from, to, mode, provider);

    // Lưu lịch sử nếu người dùng đã đăng nhập và saveHistory = true
    // Không lưu cho popup dictionary (furigana/definition) vì đó chỉ là tra cứu nhanh
    const shouldSave = saveHistory && mode === "translate";
    await maybeSaveHistory({
      userId: req.user?.id,
      sourceText: text,
      translatedText: result.translatedText,
      sourceLanguage: from,
      targetLanguage: to,
      translationType: provider === "google" ? "GOOGLE" : "POPUP",
      saveHistory: shouldSave,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    console.error("translateTextController error:", err);
    // Trả về lỗi rõ ràng hơn cho client
    const statusCode = err.message?.includes("cấu hình") || err.message?.includes("không hợp lệ") ? 500 : 400;
    res.status(statusCode).json({
      success: false,
      message: err.message || "Translation failed",
    });
  }
};

export const translateImageController = async (req, res, next) => {
  try {
    const file = req.file;
    const { from = "auto", to = "vi", provider = "gemini" } = req.body;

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
      to,
      "translate",
      provider
    );

    // Không lưu lịch sử cho OCR - chỉ hiển thị kết quả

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

export const translateFileController = async (req, res, next) => {
  try {
    const file = req.file;
    const {
      from = "auto",
      to = "vi",
      mode = "translate",
      provider = "gemini",
      saveHistory = false, // Mặc định không lưu cho file để tránh rác history
    } = req.body;

    if (!file) {
      return res.status(400).json({
        success: false,
        message: "File is required (field name 'file')",
      });
    }

    if (provider === "google" && mode !== "translate") {
      return res.status(400).json({
        success: false,
        message: "Google Translate only supports translate mode",
      });
    }

    const mime = file.mimetype || "";
    const filename = file.originalname?.toLowerCase() || "";
    const isTextExt = /\.(txt|json|md|csv|log)$/i.test(filename);
    const isPdf = mime === "application/pdf" || /\.pdf$/i.test(filename);
    const isDocx =
      mime ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      /\.docx$/i.test(filename);
    const isAllowedMime =
      mime.startsWith("text/") ||
      mime === "application/json" ||
      mime === "application/octet-stream" ||
      mime === "" ||
      isPdf ||
      isDocx;

    if (!isAllowedMime && !isTextExt) {
      return res.status(400).json({
        success: false,
        message:
          "Unsupported file type. Please upload a text/JSON/PDF/DOCX file.",
      });
    }

    let fileText = "";

    if (isPdf) {
      const parsed = await pdfParse(file.buffer);
      fileText = parsed.text || "";
    } else if (isDocx) {
      const parsed = await mammoth.extractRawText({ buffer: file.buffer });
      fileText = parsed.value || "";
    } else {
      fileText = file.buffer.toString("utf-8");
    }

    if (!fileText.trim()) {
      return res.status(400).json({
        success: false,
        message: "Cannot extract text from this file.",
      });
    }

    const result = await translateTextService(
      fileText,
      from,
      to,
      mode,
      provider
    );

    // Lưu lịch sử nếu được yêu cầu (saveHistory = true)
    await maybeSaveHistory({
      userId: req.user?.id,
      sourceText: fileText,
      translatedText: result.translatedText,
      sourceLanguage: from,
      targetLanguage: to,
      translationType: "FILE", 
      fileInfo: {
        fileName: file.originalname,
        fileType: file.mimetype,
        fileUrl: undefined,
      },
      saveHistory,
    });

    res.json({
      success: true,
      data: {
        filename: file.originalname,
        size: file.size,
        from,
        to,
        originalText: fileText,
        translatedText: result.translatedText,
        provider: result.provider,
        mode: result.mode,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ===== CRUD lịch sử/bản dịch theo user =====

// Tạo mới bản dịch đã có kết quả (client gửi lên)
export const createTranslationController = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const {
      sourceText = null,
      translatedText = null,
      title = "",
      sourceLanguage = "auto",
      targetLanguage = "vi",
      translationType = "POPUP",
      fileInfo,
    } = req.body;

    if (!title.trim()) {
      return res.status(400).json({
        success: false,
        message: "title là bắt buộc",
      });
    }

    const doc = await TranslationHistory.create({
      userId,
      sourceText,
      translatedText,
      title,
      sourceLanguage,
      targetLanguage,
      translationType,
      fileInfo,
    });

    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
};

// Lấy danh sách lịch sử theo user (mặc định sort mới nhất)
export const listTranslationsController = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const { limit = 50, offset = 0 } = req.query;
    const docs = await TranslationHistory.find({ userId })
      .sort({ createdAt: -1 })
      .skip(Number(offset) || 0)
      .limit(Math.min(Number(limit) || 50, 200));

    res.json({ success: true, data: docs });
  } catch (err) {
    next(err);
  }
};

// Cập nhật bản dịch (chỉ chủ sở hữu)
export const updateTranslationController = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const update = req.body || {};
    const doc = await TranslationHistory.findOneAndUpdate(
      { _id: id, userId },
      update,
      { new: true }
    );

    if (!doc) {
      return res.status(404).json({ success: false, message: "Not found" });
    }

    res.json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
};

// Xóa bản dịch (chỉ chủ sở hữu)
export const deleteTranslationController = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const doc = await TranslationHistory.findOneAndDelete({ _id: id, userId });
    if (!doc) {
      return res.status(404).json({ success: false, message: "Not found" });
    }

    res.json({ success: true, message: "Deleted" });
  } catch (err) {
    next(err);
  }
};

// Xóa hàng loạt bản dịch (chỉ chủ sở hữu)
export const deleteMultipleTranslationsController = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const { ids } = req.body;
    
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: "ids array is required" });
    }

    const result = await TranslationHistory.deleteMany({ 
      _id: { $in: ids }, 
      userId 
    });

    res.json({ 
      success: true, 
      message: `Deleted ${result.deletedCount} translation(s)` 
    });
  } catch (err) {
    next(err);
  }
};
