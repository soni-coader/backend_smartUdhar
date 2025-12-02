var express = require("express");
var router = express.Router();
const common = require("../../../helper/common");
// const businessCreate = require("../../../helper/apiBasedChecking/businessCreate");

// middleware
const asyncHandler = require("../../../middleware/async");
const excelParser = require("../../../middleware/excelParser");
const multer = require("multer");
const uploadImage = require("../../../middleware/uploadImage");
const uploadImageWithReplace = require("../../../middleware/uploadImageWithReplace");

const {
  createProduct,
  updateProduct,
  getProductHistory,
  deleteProduct,
  findProductById,
  getAllProducts,
  uploadExcelData,
  exportProductsToExcel,
  searchProducts,
  exportProductsToPDF,
} = require("../../../controller/store/product/storeProductCTR");

// Base route
router.get("/", (req, res) => {
  res.send("Product routes working!");
});

/**
 * @swagger
 * /store-product/create:
 *   post:
 *     summary: Create a new product
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - price
 *               - store_id
 *               - storeProfile_id
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Product Name"
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *                 format: float
 *                 example: 99.99
 *               stock:
 *                 type: integer
 *                 example: 100
 *               category:
 *                 type: string
 *               store_id:
 *                 type: string
 *               storeProfile_id:
 *                 type: string
 *               product_image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Product created successfully
 *       400:
 *         description: Bad request - Missing required fields
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Protected Product Routes
router.post(
  "/store-product/create", 
  common.tokenmiddleware,
  uploadImage.single("product_image"),
  asyncHandler(createProduct)
);

/**
 * @swagger
 * /store-product/delete/{id}:
 *   post:
 *     summary: Delete a product
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ID
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     responses:
 *       200:
 *         description: Product deleted successfully
 *       404:
 *         description: Product not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.post(
  "/store-product/delete/:id",
  common.tokenmiddleware,
  asyncHandler(deleteProduct)
);

/**
 * @swagger
 * /store-product/update/{id}:
 *   put:
 *     summary: Update product information
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ID
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *               stock:
 *                 type: integer
 *               category:
 *                 type: string
 *               product_image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Product updated successfully
 *       404:
 *         description: Product not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.put(
  "/store-product/update/:id",
  common.tokenmiddleware,
  uploadImageWithReplace("product_image"),
  asyncHandler(updateProduct)
);

/**
 * @swagger
 * /store-product/product-history/{id}:
 *   get:
 *     summary: Get product history
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ID
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     responses:
 *       200:
 *         description: Product history retrieved successfully
 *       404:
 *         description: Product not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get(
  "/store-product/product-history/:id",
  common.tokenmiddleware,
  asyncHandler(getProductHistory)
);

/**
 * @swagger
 * /store-product/find-all/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Get all products for a store
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: store_id
 *         required: true
 *         schema:
 *           type: string
 *         description: Store ID
 *       - in: path
 *         name: storeProfile_id
 *         required: true
 *         schema:
 *           type: string
 *         description: Store Profile ID
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     responses:
 *       200:
 *         description: List of products retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get(
  "/store-product/find-all/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(getAllProducts)
);

/**
 * @swagger
 * /store-product/findBy-id/{id}:
 *   get:
 *     summary: Get product by ID
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ID
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     responses:
 *       200:
 *         description: Product retrieved successfully
 *       404:
 *         description: Product not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get(
  "/store-product/findBy-id/:id",
  common.tokenmiddleware,
  asyncHandler(findProductById)
);

/**
 * @swagger
 * /store-product/search:
 *   get:
 *     summary: Search products
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *         description: Search query
 *       - in: query
 *         name: store_id
 *         schema:
 *           type: string
 *       - in: query
 *         name: storeProfile_id
 *         schema:
 *           type: string
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     responses:
 *       200:
 *         description: Search results retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get(
  "/store-product/search",
  common.tokenmiddleware,
  asyncHandler(searchProducts)
);

// Excel upload route
const upload = multer({ dest: "../../../assets/uploadProductExcel" });

/**
 * @swagger
 * /store-product/upload-excel:
 *   post:
 *     summary: Upload products from Excel file
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - excelFile
 *             properties:
 *               excelFile:
 *                 type: string
 *                 format: binary
 *                 description: Excel file containing product data
 *     responses:
 *       200:
 *         description: Products uploaded successfully
 *       400:
 *         description: Bad request - Invalid file
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.post(
  "/store-product/upload-excel",
  common.tokenmiddleware,
  upload.single("excelFile"),
  excelParser,
  uploadExcelData
);

/**
 * @swagger
 * /store-product/export-excel/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Export products to Excel file
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: store_id
 *         required: true
 *         schema:
 *           type: string
 *         description: Store ID
 *       - in: path
 *         name: storeProfile_id
 *         required: true
 *         schema:
 *           type: string
 *         description: Store Profile ID
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     responses:
 *       200:
 *         description: Excel file generated successfully
 *         content:
 *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
 *             schema:
 *               type: string
 *               format: binary
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get(
  "/store-product/export-excel/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(exportProductsToExcel)
);

/**
 * @swagger
 * /store-product/export-pdf/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Export products to PDF file
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: store_id
 *         required: true
 *         schema:
 *           type: string
 *         description: Store ID
 *       - in: path
 *         name: storeProfile_id
 *         required: true
 *         schema:
 *           type: string
 *         description: Store Profile ID
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     responses:
 *       200:
 *         description: PDF file generated successfully
 *         content:
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get(
  "/store-product/export-pdf/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(exportProductsToPDF)
);

module.exports = router;
