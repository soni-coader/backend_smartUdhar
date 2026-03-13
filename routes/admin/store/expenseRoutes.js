var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  getAllExpenses,
} = require("../../../controller/admin/store/expnese-listCTR"); // Make sure this path is correct


/**
 * @swagger
 * /admin/expense-list/:
 *   get:
 *     summary: Get all expenses (admin view)
 *     tags: [Admin Store]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of expenses retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Dashboard 
router.get("/admin/expense-list/", common.tokenmiddleware, asyncHandler(getAllExpenses));

/**
 * @swagger
 * /admin/expense-list/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Get all expenses for a specific store (admin view)
 *     tags: [Admin Store]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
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
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of expenses retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get("/admin/expense-list/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(getAllExpenses));

module.exports = router;
