// middlewares/uploadMiddleware.js
import multer from "multer";

const storage = multer.memoryStorage();
const MAX_FILE_SIZE = 30 * 1024 * 1024; // 30MB

const createSingleUpload = (fieldName) => (req, res, next) => {
    const upload = multer({
      storage,
      limits: { fileSize: MAX_FILE_SIZE },
    }).single(fieldName);

    upload(req, res, (err) => {
      if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          success: false,
          message: "Kích thước tệp tối đa là 30MB. Vui lòng chọn tệp nhỏ hơn.",
        });
      }
      if (err) {
        return next(err);
      }
      next();
    });
  };

export const uploadSingleImage = createSingleUpload("file");
export const uploadSingleFile = createSingleUpload("file");
