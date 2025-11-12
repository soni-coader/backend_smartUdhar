var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  sendNotification,
  getNotifications,
  deleteNotification,
} = require("../../../controller/admin/notifications/notificationsCTR");

/* GET notifications API info */
router.get("/", function (req, res, next) {
  res.json({ message: "Admin Notification API" });
});

/**
 * @swagger
 * /notification/send:
 *   post:
 *     summary: Send a notification
 *     tags: [Admin Notifications]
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
 *               - title
 *               - message
 *               - type
 *             properties:
 *               title:
 *                 type: string
 *                 example: "New Update"
 *               message:
 *                 type: string
 *                 example: "This is a notification message"
 *               type:
 *                 type: string
 *                 example: "info"
 *               recipientId:
 *                 type: string
 *               recipientType:
 *                 type: string
 *                 example: "store"
 *     responses:
 *       201:
 *         description: Notification sent successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Public Routes (if any, e.g., for testing)
router.post("/notification/send", common.tokenmiddleware, asyncHandler(sendNotification));

/**
 * @swagger
 * /notification/list:
 *   get:
 *     summary: Get all notifications
 *     tags: [Admin Notifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     parameters:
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
 *         name: type
 *         schema:
 *           type: string
 *       - in: query
 *         name: recipientId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of notifications retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Protected Routes
router.get(
  "/notification/list",
  common.tokenmiddleware,
  asyncHandler(getNotifications)
);

/**
 * @swagger
 * /notification/delete/{id}:
 *   delete:
 *     summary: Delete a notification
 *     tags: [Admin Notifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Notification deleted successfully
 *       404:
 *         description: Notification not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.delete(
  "/notification/delete/:id",
  common.tokenmiddleware,
  asyncHandler(deleteNotification)
);

module.exports = router;
