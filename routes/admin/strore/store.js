var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  StoreList,
} = require("../../../controller/admin/store/storeCTR"); // Make sure this path is correct


/**
 * @swagger
 * /admin/store-list/:
 *   get:
 *     summary: Get list of all stores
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
 *     responses:
 *       200:
 *         description: List of stores retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Dashboard 
router.get("/admin/store-list/", common.tokenmiddleware, asyncHandler(StoreList));

module.exports = router;
