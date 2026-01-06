import mongoose from "mongoose";

const TranslationHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true, // query theo user rất nhiều
    },

    sourceText: {
      type: String,
      default: null,
    },

    title: {
      type: String,
      default: "",
    },

    translatedText: {
      type: String,
      default: null,
    },

    sourceLanguage: {
      type: String,
      default: "ja",
    },

    targetLanguage: {
      type: String,
      default: "vi",
    },

    translationType: {
      type: String,
      enum: ["OCR", "POPUP", "GOOGLE", "FILE"],
      required: true,
      index: true,
    },

    // Chỉ dùng cho OCR
    fileInfo: {
      fileName: { type: String },
      fileType: { type: String }, // pdf / png / jpg / webp
      fileUrl: { type: String },
    },
  },
  {
    timestamps: true, // createdAt, updatedAt
  }
);

// Tối ưu truy vấn: lấy lịch sử mới nhất của 1 user
TranslationHistorySchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model(
  "TranslationHistory",
  TranslationHistorySchema
);
