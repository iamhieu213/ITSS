// routes/translate.route.js
import { Router } from "express";
import { uploadSingleImage } from "../middleWare/uploadMiddleware.js";

import {
  healthCheck,
  translateTextController,
  translateImageController,
} from "../controllers/translateController.js";

export const translateRouter = Router();

translateRouter.get("/health", healthCheck);
translateRouter.post("/text", translateTextController);
translateRouter.post("/image", uploadSingleImage, translateImageController);

export default translateRouter;