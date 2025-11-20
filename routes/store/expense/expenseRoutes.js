var express = require("express");
var router = express.Router();
const multer = require("multer");
const path = require("path");
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");
const exportToExcel = require("../../../middleware/expense/exportExcel");
const exportToPDF = require("../../../middleware/expense/exportPDF");
const uploadExcel = require("../../../middleware/expense/uploadExcelImage");
const expenseExcelParser = require("../../../middleware/expense/expenseExcelParser");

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
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - amount
 *               - expenseCategory
 *               - store_id
 *               - storeProfile_id
 *             properties:
 *               date:
 *                 type: string
 *                 format: date
 *               expenseCategory:
 *                 type: string
 *               itemName:
 *                 type: string
 *               amount:
 *                 type: number
 *               vendorName:
 *                 type: string
 *               gstApplicable:
 *                 type: boolean
 *               gstPercentage:
 *                 type: number
 *                 nullable: true
 *               paymentMode:
 *                 type: string
 *               notesOrBill:
 *                 type: string
 *               store_id:
 *                 type: string
 *               storeProfile_id:
 *                 type: string
 *               expenseImage:
 *                 type: string
 *                 format: binary
 */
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
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               date:
 *                 type: string
 *                 format: date
 *               expenseCategory:
 *                 type: string
 *               itemName:
 *                 type: string
 *               amount:
 *                 type: number
 *               vendorName:
 *                 type: string
 *               gstApplicable:
 *                 type: boolean
 *               gstPercentage:
 *                 type: number
 *                 nullable: true
 *               paymentMode:
 *                 type: string
 *               notesOrBill:
 *                 type: string
 *               store_id:
 *                 type: string
 *               storeProfile_id:
 *                 type: string
 *               expenseImage:
 *                 type: string
 *                 format: binary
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
 *     summary: Filter expenses
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *     requestBody:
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
 *     summary: Export expenses into Excel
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
 */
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
 *     summary: Export expenses into PDF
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
 */
router.get(
  "/store-expense/export-pdf",
  common.tokenmiddleware,
  asyncHandler(exportExpensesPDF),
  exportToPDF
);


/* -------------------- Excel Upload -------------------- */

const upload = multer({
  dest: path.join(__dirname, "../../../assets/uploadExpenseImage")
});


/**
 * @swagger
 * /store-expense/upload-excel:
 *   post:
 *     summary: Upload Excel sheet with bulk expenses
 *     tags: [Expenses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *     requestBody:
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
 */
router.post(
  "/store-expense/upload-excel",
  common.tokenmiddleware,
  upload.single("excelFile"),
  expenseExcelParser,
  uploadExpenseExcelData
);

module.exports = router;
