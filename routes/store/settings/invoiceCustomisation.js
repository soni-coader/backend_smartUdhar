var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  createInvoiceTemplateSettings,
  updateInvoiceTemplateSettings,
  findInvoiceTemplateSettingsById, 
  deleteInvoiceTemplateSettingsById,
  findInvoiceTemplateSettingsByAll
} = require("../../../controller/store/settings/invoiceCustomisation");
const uploadInvoice = require("../../../middleware/setting/uploadInvoice");
const updateBusinessLogo = require("../../../middleware/setting/updateInvoice");

/* Base test route */
router.get("/", function (req, res) {
  res.send("Invoice Template Settings API is working 🚀");
});

/**
 * @swagger
 * /invoice-template-settings/create:
 *   post:
 *     summary: Create invoice template settings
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
 *         multipart/form-data:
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
 *               templateName:
 *                 type: string
 *               headerText:
 *                 type: string
 *               footerText:
 *                 type: string
 *               businessLogo:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Invoice template settings created successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// ✅ Create
router.post(
  "/invoice-template-settings/create",
  common.tokenmiddleware,
  uploadInvoice.single("businessLogo"),
  asyncHandler(createInvoiceTemplateSettings)
);

/**
 * @swagger
 * /invoice-template-settings/findBy-id/{id}:
 *   get:
 *     summary: Get invoice template settings by ID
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
 *         description: Invoice template settings retrieved successfully
 *       404:
 *         description: Invoice template settings not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// ✅ Get by ID
router.get(
  "/invoice-template-settings/findBy-id/:id",
  common.tokenmiddleware,
  asyncHandler(findInvoiceTemplateSettingsById)
);

/**
 * @swagger
 * /invoice-template-settings/find-all/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Get all invoice template settings for a store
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
 *         description: List of invoice template settings retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// ✅ Get by All
router.get(
  "/invoice-template-settings/find-all/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(findInvoiceTemplateSettingsByAll)
);

 
/**
 * @swagger
 * /invoice-template-settings/update/{id}:
 *   put:
 *     summary: Update invoice template settings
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
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               templateName:
 *                 type: string
 *               headerText:
 *                 type: string
 *               footerText:
 *                 type: string
 *               businessLogo:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Invoice template settings updated successfully
 *       404:
 *         description: Invoice template settings not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// ✅ Update
router.put(
  "/invoice-template-settings/update/:id",
  common.tokenmiddleware,
  updateBusinessLogo,
  asyncHandler(updateInvoiceTemplateSettings)
);

/**
 * @swagger
 * /invoice-template-settings/delete/{id}:
 *   delete:
 *     summary: Delete invoice template settings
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
 *         description: Invoice template settings deleted successfully
 *       404:
 *         description: Invoice template settings not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// ✅ Delete
router.delete(
  "/invoice-template-settings/delete/:id",
  common.tokenmiddleware,
  asyncHandler(deleteInvoiceTemplateSettingsById)
);

module.exports = router;
