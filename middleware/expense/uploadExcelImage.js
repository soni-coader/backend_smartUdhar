
const multer = require("multer");
const path = require("path");

const uploadDir = path.join(__dirname, "../../assets/uploadExpenseImage");

// Storage config
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    },
});

// File filter (only images)
const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
        cb(null, true);
    } else {
        cb(new Error("Only image files are allowed!"), false);
    }
};

const uploadExcel = multer({ storage, limits: { fileSize: 2 * 1024 * 1024 }, fileFilter });  // 2MB max

module.exports = uploadExcel;
