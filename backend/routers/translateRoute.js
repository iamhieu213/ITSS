// routes/translate.route.js
import { Router } from "express";
import {
  uploadSingleFile,
  uploadSingleImage,
} from "../middleWare/uploadMiddleware.js";

import {
  healthCheck,
  translateTextController,
  translateImageController,
  translateFileController,
  createTranslationController,
  listTranslationsController,
  updateTranslationController,
  deleteTranslationController,
  deleteMultipleTranslationsController,
} from "../controllers/translateController.js";
import { authenticate } from "../middlewares/authMiddleware.js";

export const translateRouter = Router();

translateRouter.get("/health", healthCheck);
// Cho phép translate công khai nhưng nếu gửi kèm Bearer token thì sẽ lưu lịch sử
translateRouter.post("/text", authenticate, translateTextController);
translateRouter.post("/image", authenticate, uploadSingleImage, translateImageController);
translateRouter.post("/file", authenticate, uploadSingleFile, translateFileController);

// CRUD lịch sử/bản dịch cho user đã đăng nhập
translateRouter.post("/translations", authenticate, createTranslationController);
translateRouter.get("/translations", authenticate, listTranslationsController);
translateRouter.put(
  "/translations/:id",
  authenticate,
  updateTranslationController
);
translateRouter.delete(
  "/translations/:id",
  authenticate,
  deleteTranslationController
);
translateRouter.post(
  "/translations/delete-multiple",
  authenticate,
  deleteMultipleTranslationsController
);

export default translateRouter;