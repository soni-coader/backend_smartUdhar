var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  getAllStaff,
} = require("../../../controller/admin/store/staff-listCTR"); // Make sure this path is correct


/**
 * @swagger
 * /admin/staff-list:
 *   get:
 *     summary: Get all staff members (admin view)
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
 *         name: store_id
 *         schema:
 *           type: string
 *       - in: query
 *         name: storeProfile_id
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of staff members retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Dashboard 
router.get("/admin/staff-list", common.tokenmiddleware, asyncHandler(getAllStaff));

module.exports = router;
