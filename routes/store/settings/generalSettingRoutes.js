var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  createGeneralSettings,
  updateGeneralSettings,
  findGeneralSettingsById,
  deleteGeneralSettingsById,
  findGeneralAllSettings
} = require("../../../controller/store//settings/generalSettingCTR");

/* GET base route */
router.get("/", function (req, res) {
  res.send("General Settings API is working 🚀");
});

/**
 * @swagger
 * /general-settings/create:
 *   post:
 *     summary: Create general settings
 *     tags: [Settings]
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
 *               - store_id
 *               - storeProfile_id
 *             properties:
 *               store_id:
 *                 type: string
 *               storeProfile_id:
 *                 type: string
 *               settingName:
 *                 type: string
 *               settingValue:
 *                 type: string
 *     responses:
 *       201:
 *         description: General settings created successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// ✅ Create General Settings
router.post(
  "/general-settings/create",
  common.tokenmiddleware,
  asyncHandler(createGeneralSettings)
);

/**
 * @swagger
 * /general-settings/findBy-id/{id}:
 *   get:
 *     summary: Get general settings by ID
 *     tags: [Settings]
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
 *         description: General settings retrieved successfully
 *       404:
 *         description: General settings not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// ✅ Get General Settings by ID
router.get(
  "/general-settings/findBy-id/:id",
  common.tokenmiddleware,
  asyncHandler(findGeneralSettingsById)
);

/**
 * @swagger
 * /general-settings/delete/{id}:
 *   delete:
 *     summary: Delete general settings
 *     tags: [Settings]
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
 *         description: General settings deleted successfully
 *       404:
 *         description: General settings not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// ✅ Delete General Settings
router.delete(
  "/general-settings/delete/:id",
  common.tokenmiddleware,
  asyncHandler(deleteGeneralSettingsById)
);

/**
 * @swagger
 * /general-settings/update/{id}:
 *   put:
 *     summary: Update general settings
 *     tags: [Settings]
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
 *               settingName:
 *                 type: string
 *               settingValue:
 *                 type: string
 *     responses:
 *       200:
 *         description: General settings updated successfully
 *       404:
 *         description: General settings not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// ✅ Update General Settings
router.put(
  "/general-settings/update/:id",
  common.tokenmiddleware,
  asyncHandler(updateGeneralSettings)
);

/**
 * @swagger
 * /general-settings/find-all/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Get all general settings for a store
 *     tags: [Settings]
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
 *         description: List of general settings retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// ✅ Update General Settings
router.get(
  "/general-settings/find-all/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(findGeneralAllSettings)
);

module.exports = router;
