const multer = require("multer");
const path = require("path");
const fs = require("fs");
const moment = require("moment-timezone");
const InvoiceTemplateSettings = require("../../models/store/settings/invoiceCustomisation");
const logger = require("../../logger");

const uploadDir = path.join(__dirname, "../../assets/UsersImages");

// Ensure directory exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = moment().format("YYYYMMDD-HHmmss-SSS");
    const ext = path.extname(file.originalname);
    const uniqueName = `businessLogo_${uniqueSuffix}${ext}`;
    cb(null, uniqueName);
  },
});

// File filter
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp/;
  const isValid =
    allowedTypes.test(file.mimetype) &&
    allowedTypes.test(path.extname(file.originalname).toLowerCase());

  if (isValid) cb(null, true);
  else cb(new Error("Only jpeg, jpg, png, webp files allowed"));
};

// Multer uploader
const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter,
}).single("businessLogo"); // 👈 only one image

// Middleware handler
const updateBusinessLogo = async (req, res, next) => {
  upload(req, res, async function (err) {
    if (err instanceof multer.MulterError || err) {
      return res.status(400).json({ status: "error", message: err.message });
    }
    if (err) {
      return res.status(400).json({ status: "error", message: err.message });
    }

    const settingsId = req.params.id; // invoice template settings ID
    if (!settingsId) return next();

    try {
      const existingSettings = await InvoiceTemplateSettings.findById(settingsId);
      if (!existingSettings) return next();

      if (req.file) {
        const newLogo = req.file.filename;
        const oldLogo = existingSettings.businessLogo;

        // Delete old image
        if (oldLogo) {
          const oldImagePath = path.join(uploadDir, oldLogo);
          if (fs.existsSync(oldImagePath)) fs.unlinkSync(oldImagePath);
        }

        // Assign new filename to body for DB update
        req.body.businessLogo = newLogo;
      }

      next();
    } catch (error) {
      logger.error("Error in updateBusinessLogo middleware:", error);
      return res.status(500).json({
        status: "error",
        message: "Image processing failed",
      });
    }
  });
};

module.exports = updateBusinessLogo;
