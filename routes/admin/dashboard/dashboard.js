var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  dashboardExport,
} = require("../../../controller/admin/dashboard/dashboardCTR"); // Make sure this path is correct


/**
 * @swagger
 * /admin/dashboard-export/:
 *   get:
 *     summary: Export admin dashboard data
 *     tags: [Admin Dashboard]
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
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: Dashboard data exported successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Dashboard 
router.get("/admin/dashboard-export/", common.tokenmiddleware, asyncHandler(dashboardExport));

module.exports = router;
