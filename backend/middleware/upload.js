import path from "node:path";
import multer from "multer";

const ALLOWED_EXTENSIONS = /\.(jpeg|jpg|png|gif)$/i;
const ALLOWED_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
]);

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const isValidExt = ALLOWED_EXTENSIONS.test(ext);
  const isValidMime = ALLOWED_MIMES.has((file.mimetype || "").toLowerCase());

  if (isValidExt && isValidMime) {
    return cb(null, true);
  }

  const err = new Error(
    "Invalid file type. Only JPEG, JPG, PNG, and GIF images are allowed."
  );
  err.statusCode = 400;
  return cb(err);
};

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
  },
  fileFilter,
});

export default upload;
