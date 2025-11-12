const express = require("express");
const router = express.Router();

const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");
const {
    addType,
    getTypes,
    deleteType,
    updateType
} = require("../../../controller/admin/notifications/notificationTypeController");

/**
 * @swagger
 * /notification-type/add:
 *   post:
 *     summary: Add a new notification type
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
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 example: "System"
 *               description:
 *                 type: string
 *               parentName:
 *                 type: string
 *               children:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       201:
 *         description: Notification type created successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Add a new type (with optional children)
router.post("/notification-type/add", common.tokenmiddleware, asyncHandler(addType));

/**
 * @swagger
 * /notification-type/list:
 *   get:
 *     summary: Get all notification types or filter by parent name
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
 *         name: name
 *         schema:
 *           type: string
 *         description: Filter by parent name (e.g., "System")
 *     responses:
 *       200:
 *         description: List of notification types retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Get all types or by parent name (?name=System)
router.get("/notification-type/list", common.tokenmiddleware, asyncHandler(getTypes));

/**
 * @swagger
 * /notification-type/delete/{id}:
 *   delete:
 *     summary: Delete a notification type by ID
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
 *         description: Notification type deleted successfully
 *       404:
 *         description: Notification type not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Delete a type by ID
router.delete("/notification-type/delete/:id", common.tokenmiddleware, asyncHandler(deleteType));

/**
 * @swagger
 * /notification-type/update/{id}:
 *   put:
 *     summary: Update a notification type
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
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               parentName:
 *                 type: string
 *               children:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       200:
 *         description: Notification type updated successfully
 *       404:
 *         description: Notification type not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.put("/notification-type/update/:id", common.tokenmiddleware, asyncHandler(updateType));

module.exports = router;
