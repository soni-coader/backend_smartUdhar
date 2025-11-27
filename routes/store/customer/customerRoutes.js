var express = require("express");
var router = express.Router();
const path = require("path");
const multer = require("multer");

const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

// middleware
const customerExcelParser = require("../../../middleware/customerExcelParser");
const uploadCustomerImage = require("../../../middleware/customer/uploadImage");
const uploadAndReplaceImage = require("../../../middleware/customer/uploadAndReplaceImage");

const {
  createCustomer,
  updateCustomer,
  deleteCustomer,
  findCustomerById,
  getAllCustomers,
  uploadExcelData,
  exportCustomersToExcel,
  searchCustomer
} = require("../../../controller/store/customer/storeCustomerCTR");

/* GET users listing. */
router.get("/", function (req, res, next) { });

/**
 * @swagger
 * /store-customer/create:
 *   post:
 *     summary: Create a new customer
 *     tags: [Customers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - mobile
 *               - email
 *               - store_id
 *               - storeProfile_id
 *             properties:
 *               name:
 *                 type: string
 *                 example: "John Doe"
 *               mobile:
 *                 type: string
 *                 example: "9876543210"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "john@example.com"
 *               address:
 *                 type: string
 *                 example: "Street 12, Main Road"
 *               minidetails:
 *                 type: string
 *                 example: "Locality name"
 *               tehsil:
 *                 type: string
 *                 example: "Tehsil name"
 *               city:
 *                 type: string
 *                 example: "Mumbai"
 *               district:
 *                 type: string
 *                 example: "Thane"
 *               state:
 *                 type: string
 *                 example: "Mizoram"
 *               pin:
 *                 type: string
 *                 example: "400001"
 *               aadharCardNumber:
 *                 type: string
 *                 example: "78956987459"
 *               panNumber:
 *                 type: string
 *                 example: "ABCDE1234F"
 *               companyName:
 *                 type: string
 *                 example: "Booth Walsh Trading"
 *               gstNumber:
 *                 type: string
 *                 example: "22AAAAA0000A1Z5"
 *               store_id:
 *                 type: string
 *               storeProfile_id:
 *                 type: string
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Customer image
 *     responses:
 *       201:
 *         description: Customer created successfully
 *       400:
 *         description: Bad request - Missing required fields
 *       401:
 *         description: Unauthorized - Invalid token or fingerprint
 *       500:
 *         description: Internal server error
 */

// // Protected Routes
router.post("/store-customer/create", common.tokenmiddleware, uploadCustomerImage.single("image"), asyncHandler(createCustomer));

/**
 * @swagger
 * /store-customer/find-all/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Get all customers for a store
 *     tags: [Customers]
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
 *         description: List of customers retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 customers:
 *                   type: array
 *                   items:
 *                     type: object
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get("/store-customer/find-all/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(getAllCustomers));

/**
 * @swagger
 * /store-customer/delete/{id}:
 *   post:
 *     summary: Delete a customer
 *     tags: [Customers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Customer ID
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     responses:
 *       200:
 *         description: Customer deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Customer deleted successfully"
 *       404:
 *         description: Customer not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.post("/store-customer/delete/:id", common.tokenmiddleware, asyncHandler(deleteCustomer));
/**
 * @swagger
 * /store-customer/update:
 *   put:
 *     summary: Update customer information
 *     tags: [Customers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - id
 *             properties:
 *               id:
 *                 type: string
 *                 description: Customer ID to update
 *                 example: "68ede4010669b26ff11585aa"
 *               name:
 *                 type: string
 *               mobile:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               address:
 *                 type: string
 *               minidetails:
 *                 type: string
 *               tehsil:
 *                 type: string
 *               pin:
 *                 type: string
 *               city:
 *                 type: string
 *               district:
 *                 type: string
 *               state:
 *                 type: string
 *               aadharCardNumber:
 *                 type: string
 *               panNumber:
 *                 type: string
 *               companyName:
 *                 type: string
 *               gstNumber:
 *                 type: string
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Upload new image (optional)
 *     responses:
 *       200:
 *         description: Customer updated successfully
 *       400:
 *         description: Invalid ID or missing fields
 *       404:
 *         description: Customer not found
 *       401:
 *         description: Unauthorized - Token / Fingerprint missing
 *       500:
 *         description: Internal server error
 */

router.put("/store-customer/update", common.tokenmiddleware, uploadAndReplaceImage, asyncHandler(updateCustomer));

/**
 * @swagger
 * /store-customer/findBy-id/{id}:
 *   get:
 *     summary: Get customer by ID
 *     tags: [Customers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Customer ID
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     responses:
 *       200:
 *         description: Customer retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 customer:
 *                   type: object
 *       404:
 *         description: Customer not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get("/store-customer/findBy-id/:id", common.tokenmiddleware, asyncHandler(findCustomerById));

/**
 * @swagger
 * /store-customer/search/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Search customers
 *     tags: [Customers]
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
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *         description: Search query
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     responses:
 *       200:
 *         description: Search results retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 customers:
 *                   type: array
 *                   items:
 *                     type: object
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get("/store-customer/search/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(searchCustomer));

// Excel upload route
const upload = multer({
  dest: path.join(__dirname, "../../../assets/uploadCustomerExcel")
});

/**
 * @swagger
 * /store-customer/upload-excel:
 *   post:
 *     summary: Upload customers from Excel file
 *     tags: [Customers]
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
 *                 description: Excel file containing customer data
 *     responses:
 *       200:
 *         description: Customers uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *       400:
 *         description: Bad request - Invalid file or missing file
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.post("/store-customer/upload-excel", common.tokenmiddleware, upload.single("excelFile"), customerExcelParser, uploadExcelData);

/**
 * @swagger
 * /store-customer/export-excel/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Export customers to Excel file
 *     tags: [Customers]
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
router.get("/store-customer/export-excel/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(exportCustomersToExcel));



module.exports = router;
