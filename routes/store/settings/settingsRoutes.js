var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
    createBankDetail,
  findBankDetailById,  
  updateBankDetail,
  deleteBankDetailById,
  findBankDetailByAll
} = require("../../../controller/store/settings/settingsCTR");

/* GET base route */
router.get("/", function (req, res) {
  res.send("Payment Setup API is working 🚀");
});

/**
 * @swagger
 * /payment-setup/create:
 *   post:
 *     summary: Create payment setup (bank details)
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
 *               - bankName
 *               - accountNumber
 *               - store_id
 *               - storeProfile_id
 *             properties:
 *               bankName:
 *                 type: string
 *               accountNumber:
 *                 type: string
 *               ifscCode:
 *                 type: string
 *               accountHolderName:
 *                 type: string
 *               branchName:
 *                 type: string
 *               store_id:
 *                 type: string
 *               storeProfile_id:
 *                 type: string
 *     responses:
 *       201:
 *         description: Payment setup created successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// ✅ Create Payment Setup
router.post(
  "/payment-setup/create",
  common.tokenmiddleware,
  asyncHandler(createBankDetail)
);

/**
 * @swagger
 * /payment-setup/findBy-id/{id}:
 *   get:
 *     summary: Get payment setup by ID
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
 *         description: Payment setup retrieved successfully
 *       404:
 *         description: Payment setup not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// ✅ Get Payment Setup by ID
router.get(
  "/payment-setup/findBy-id/:id",
  common.tokenmiddleware,
  asyncHandler(findBankDetailById)
);

/**
 * @swagger
 * /payment-setup/find-all/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Get all payment setups for a store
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
 *         description: List of payment setups retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// ✅ Get Payment Setup by All
router.get(
  "/payment-setup/find-all/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(findBankDetailByAll)
);

 

/**
 * @swagger
 * /payment-setup/delete/{id}:
 *   delete:
 *     summary: Delete payment setup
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
 *         description: Payment setup deleted successfully
 *       404:
 *         description: Payment setup not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// ✅ Delete Payment Setup
router.delete(
  "/payment-setup/delete/:id",
  common.tokenmiddleware,
  asyncHandler(deleteBankDetailById)
);

/**
 * @swagger
 * /payment-setup/update/{id}:
 *   put:
 *     summary: Update payment setup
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
 *               bankName:
 *                 type: string
 *               accountNumber:
 *                 type: string
 *               ifscCode:
 *                 type: string
 *               accountHolderName:
 *                 type: string
 *               branchName:
 *                 type: string
 *     responses:
 *       200:
 *         description: Payment setup updated successfully
 *       404:
 *         description: Payment setup not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// ✅ Update Payment Setup
router.put(
  "/payment-setup/update/:id",
  common.tokenmiddleware,
  asyncHandler(updateBankDetail)
);

module.exports = router;
