var express = require("express");
var router = express.Router();
const multer = require("multer");
const path = require("path");
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");
const exportToExcel = require("../../../middleware/expense/exportExcel");
const exportToPDF = require("../../../middleware/expense/exportPDF");
const uploadExcel = require("../../../middleware/expense/uploadExcelImage");

const {
  createExpense,
  updateExpense,
  deleteExpense,
  findExpenseById,
  getAllExpenses,
  filterExpenses,
  exportExpenses,
  exportExpensesPDF,
  uploadExpenseExcelData
} = require("../../../controller/store/expense/storeExpenseCTR");
const expenseExcelParser = require("../../../middleware/expense/expenseExcelParser");

/**
 * @swagger
 * /store-expense/create:
 *   post:
 *     summary: Create a new expense
 *     tags: [Expenses]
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
 *               - amount
 *               - category
 *               - store_id
 *               - storeProfile_id
 *             properties:
 *               amount:
 *                 type: number
 *               category:
 *                 type: string
 *               description:
 *                 type: string
 *               date:
 *                 type: string
 *                 format: date
 *               store_id:
 *                 type: string
 *               storeProfile_id:
 *                 type: string
 *               expenseImage:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Expense created successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Protected Routes
router.post(
  "/store-expense/create",
  common.tokenmiddleware,
  uploadExcel.single("expenseImage"),
  asyncHandler(createExpense)
);

/**
 * @swagger
 * /store-expense/find-all/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Get all expenses for a store
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: store_id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: storeProfile_id
 *         required: true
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
 *         description: List of expenses retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get(
  "/store-expense/find-all/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(getAllExpenses)
);

/**
 * @swagger
 * /store-expense/update/{id}:
 *   put:
 *     summary: Update an expense
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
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
 *               amount:
 *                 type: number
 *               category:
 *                 type: string
 *               description:
 *                 type: string
 *               expenseImage:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Expense updated successfully
 *       404:
 *         description: Expense not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.put(
  "/store-expense/update/:id",
  common.tokenmiddleware,
  uploadExcel.single("expenseImage"),
  asyncHandler(updateExpense)
);

/**
 * @swagger
 * /store-expense/delete/{id}:
 *   delete:
 *     summary: Delete an expense
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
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
 *         description: Expense deleted successfully
 *       404:
 *         description: Expense not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.delete(
  "/store-expense/delete/:id",
  common.tokenmiddleware,
  asyncHandler(deleteExpense)
);

/**
 * @swagger
 * /store-expense/findBy-id/{id}:
 *   get:
 *     summary: Get expense by ID
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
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
 *         description: Expense retrieved successfully
 *       404:
 *         description: Expense not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get(
  "/store-expense/findBy-id/:id",
  common.tokenmiddleware,
  asyncHandler(findExpenseById)
);

/**
 * @swagger
 * /store-expense/filter:
 *   post:
 *     summary: Filter expenses based on criteria
 *     tags: [Expenses]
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
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               category:
 *                 type: string
 *               startDate:
 *                 type: string
 *                 format: date
 *               endDate:
 *                 type: string
 *                 format: date
 *               store_id:
 *                 type: string
 *               storeProfile_id:
 *                 type: string
 *     responses:
 *       200:
 *         description: Filtered expenses retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.post(
  "/store-expense/filter",
  common.tokenmiddleware,
  asyncHandler(filterExpenses)
);

/**
 * @swagger
 * /store-expense/export-excel:
 *   get:
 *     summary: Export expenses to Excel file
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
// export excel
router.get(
  "/store-expense/export-excel",
  common.tokenmiddleware,
  asyncHandler(exportExpenses),
  exportToExcel
);

/**
 * @swagger
 * /store-expense/export-pdf:
 *   get:
 *     summary: Export expenses to PDF file
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
  "/store-expense/export-pdf",
  common.tokenmiddleware,
  asyncHandler(exportExpensesPDF),
  exportToPDF
);
 
// Excel upload route
const upload = multer({
  dest: path.join(__dirname, "../../../assets/uploadExpenseImage")
});

/**
 * @swagger
 * /store-expense/upload-excel:
 *   post:
 *     summary: Upload expenses from Excel file
 *     tags: [Expenses]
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
 *                 description: Excel file containing expense data
 *     responses:
 *       200:
 *         description: Expenses uploaded successfully
 *       400:
 *         description: Bad request - Invalid file
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.post(
  "/store-expense/upload-excel",
  common.tokenmiddleware, 
  upload.single("excelFile"), 
  expenseExcelParser,
  uploadExpenseExcelData
);

module.exports = router;
