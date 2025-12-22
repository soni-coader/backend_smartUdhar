var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  createInvoice,
  updateInvoice,
  deleteInvoice,
  findInvoiceById,
  getAllInvoices,
  getAllInvoicesOfCustomer,
  paidMilestones,
  filterInvoices,
  findSequenceValue,
  exportInvoicesPDF,
  dashboardExport,
  updateLowStockAlert,
  paymentHistory,
  AllTransaction,
  updatePartialAmount,
  deletePartialAmount,
} = require("../../../controller/store/invoice/storeInvoiceCTR"); // Make sure this path is correct


// Base route
router.get("/", (req, res) => {
  res.send("Invoice routes working!");
});

/**
 * @swagger
 * /store-invoice/create:
 *   post:
 *     summary: Create a new invoice
 *     tags: [Invoices]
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
 *             required:
 *               - customerId
 *               - store_id
 *               - storeProfile_id
 *             properties:
 *               customerId:
 *                 type: string
 *               store_id:
 *                 type: string
 *               storeProfile_id:
 *                 type: string
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *               totalAmount:
 *                 type: number
 *               dueDate:
 *                 type: string
 *                 format: date
 *     responses:
 *       201:
 *         description: Invoice created successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Protected Invoice Routes
router.post("/store-invoice/create", common.tokenmiddleware, asyncHandler(createInvoice));

/**
 * @swagger
 * /store-invoice/find-all/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Get all invoices for a store
 *     tags: [Invoices]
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
 *         description: List of invoices retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get("/store-invoice/find-all/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(getAllInvoices));

/**
 * @swagger
 * /store-invoice/delete/{id}:
 *   post:
 *     summary: Delete an invoice
 *     tags: [Invoices]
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
 *         description: Invoice deleted successfully
 *       404:
 *         description: Invoice not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.post("/store-invoice/delete/:id", common.tokenmiddleware, asyncHandler(deleteInvoice));

/**
 * @swagger
 * /store-invoice/update/{id}:
 *   put:
 *     summary: Update an invoice
 *     tags: [Invoices]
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
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               items:
 *                 type: array
 *               totalAmount:
 *                 type: number
 *               status:
 *                 type: string
 *     responses:
 *       200:
 *         description: Invoice updated successfully
 *       404:
 *         description: Invoice not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.put("/store-invoice/update/:id", common.tokenmiddleware, asyncHandler(updateInvoice));

/**
 * @swagger
 * /store-invoice/findBy-id/{id}:
 *   get:
 *     summary: Get invoice by ID
 *     tags: [Invoices]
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
 *         description: Invoice retrieved successfully
 *       404:
 *         description: Invoice not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get("/store-invoice/findBy-id/:id", common.tokenmiddleware, asyncHandler(findInvoiceById));

/**
 * @swagger
 * /store-customer-invoice/find-all/{customer_id}/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Get all invoices for a customer
 *     tags: [Invoices]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: customer_id
 *         required: true
 *         schema:
 *           type: string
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
 *         description: List of customer invoices retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Customer-specific routes
router.get("/store-customer-invoice/find-all/:customer_id/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(getAllInvoicesOfCustomer));

/**
 * @swagger
 * /store-customer-invoice/paid-milestone/{id}:
 *   put:
 *     summary: Update invoice paid milestone
 *     tags: [Invoices]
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
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               paidAmount:
 *                 type: number
 *     responses:
 *       200:
 *         description: Milestone updated successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.put("/store-customer-invoice/paid-milestone/:id", common.tokenmiddleware, asyncHandler(paidMilestones));

/**
 * @swagger
 * /store-invoice/sequence-value/{storeProfile_id}:
 *   get:
 *     summary: Get invoice sequence value
 *     tags: [Invoices]
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *         description: Sequence value retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// get sequence value
router.get("/store-invoice/sequence-value/:storeProfile_id", common.tokenmiddleware, asyncHandler(findSequenceValue));

/**
 * @swagger
 * /store-invoice/filter:
 *   get:
 *     summary: Filter invoices based on criteria
 *     tags: [Invoices]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *       - in: query
 *         name: dueDate
 *         schema:
 *           type: string
 *           format: date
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
 *         description: Filtered invoices retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Filter invoices based on due date and status  
router.get("/store-invoice/filter", common.tokenmiddleware, asyncHandler(filterInvoices));

/**
 * @swagger
 * /store-invoice/export-filter-data:
 *   get:
 *     summary: Export filtered invoices to PDF
 *     tags: [Invoices]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *       - in: query
 *         name: dueDate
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
router.get("/store-invoice/export-filter-data", common.tokenmiddleware, asyncHandler(exportInvoicesPDF));

/**
 * @swagger
 * /store-invoice/update-low-stock-alert:
 *   post:
 *     summary: Update low stock alert settings
 *     tags: [Invoices]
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
 *               productId:
 *                 type: string
 *               lowStockThreshold:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Low stock alert updated successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
//updateLowStockAlert
router.post("/store-invoice/update-low-stock-alert", common.tokenmiddleware, asyncHandler(updateLowStockAlert));

/**
 * @swagger
 * /store-invoice/payment-history/{id}:
 *   get:
 *     summary: Get payment history for an invoice
 *     tags: [Invoices]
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
 *         description: Payment history retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
//payment History consistency
router.get("/store-invoice/payment-history/:id", common.tokenmiddleware, asyncHandler(paymentHistory));

/**
 * @swagger
 * /store-invoice/dashboard-export/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Export dashboard data
 *     tags: [Invoices]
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
 *         description: Dashboard data exported successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Dashboard 
router.get("/store-invoice/dashboard-export/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(dashboardExport));

/**
 * @swagger
 * /store-invoice/all-transaction/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Get all transactions with filters + pagination
 *     tags: [Invoices]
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
 *         description: Device fingerprint for security verification
 *
 *       # ---------- Pagination ----------
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: Page number (default = 1)
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Items per page (default = 10)
 *
 *       # ---------- Sorting ----------
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *         description: Sort by createdAt (default = desc)
 *
 *       # ---------- Filters ----------
 *       - in: query
 *         name: customerName
 *         schema:
 *           type: string
 *         description: Filter by customer name (regex search)
 *
 *       - in: query
 *         name: paymentStatus
 *         schema:
 *           type: string
 *           enum: [Paid, Partial]
 *         description: Filter by invoice payment status
 *
 *       - in: query
 *         name: invoiceId
 *         schema:
 *           type: string
 *         description: Filter by invoice ObjectId
 *
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter submittedDate >= startDate
 *
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter submittedDate <= endDate
 *
 *     responses:
 *       200:
 *         description: Transactions fetched successfully
 *       401:
 *         description: Unauthorized - Missing/Invalid token or fingerprint
 *       500:
 *         description: Internal server error
 */

router.get("/store-invoice/all-transaction/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(AllTransaction));

/**
 * @swagger
 * /store-invoice/update-partial-amount/{id}:
 *   put:
 *     summary: Update partial amount of a specific milestone in an invoice
 *     tags: [Invoices]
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
 *         description: Device fingerprint for security verification
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               milestoneIndex:
 *                 type: integer
 *               partialAmount:
 *                 type: number
 *     responses:
 *       200:
 *         description: Partial amount updated successfully
 *       404:
 *         description: Invoice or milestone not found
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.put("/store-invoice/update-partial-amount/:id", common.tokenmiddleware, asyncHandler(updatePartialAmount));


/**
 * @swagger
 * /store-invoice/delete-partial-amount/{id}:
 *   delete:
 *     summary: Delete partial amount of a specific milestone in an invoice
 *     tags: [Invoices]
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
 *         description: Device fingerprint for security verification
 *     responses:
 *       200:
 *         description: Partial amount deleted successfully
 *       404:
 *         description: Invoice or milestone not found
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */

router.delete("/store-invoice/delete-partial-amount/:id", common.tokenmiddleware, asyncHandler(deletePartialAmount));

module.exports = router;