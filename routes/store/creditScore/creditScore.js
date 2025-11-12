var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  createCreditScore,
  updateCreditScore,
  deleteCreditScore,
  findCreditScoreById,
  getAllCreditScores,
  findCreditScoreByName,
  findCreditScoreDetails
} = require("../../../controller/store/creditScore/creditScoreCTR"); // Make sure this path is correct

/* GET Credit Score route test */
router.get("/credit-score", function (req, res, next) {
  res.send("Credit Score route working");
});

/**
 * @swagger
 * /credit-score/create:
 *   post:
 *     summary: Create a credit score entry
 *     tags: [Credit Score]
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
 *               - score
 *               - store_id
 *               - storeProfile_id
 *             properties:
 *               customerId:
 *                 type: string
 *               score:
 *                 type: number
 *               notes:
 *                 type: string
 *               store_id:
 *                 type: string
 *               storeProfile_id:
 *                 type: string
 *     responses:
 *       201:
 *         description: Credit score created successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Protected Routes
router.post(
  "/credit-score/create",
  common.tokenmiddleware,
  asyncHandler(createCreditScore)
);

/**
 * @swagger
 * /credit-score/find-all/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Get all credit scores for a store
 *     tags: [Credit Score]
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
 *         description: List of credit scores retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get(
  "/credit-score/find-all/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(getAllCreditScores)
);

/**
 * @swagger
 * /credit-score/delete/{id}:
 *   post:
 *     summary: Delete a credit score entry
 *     tags: [Credit Score]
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
 *         description: Credit score deleted successfully
 *       404:
 *         description: Credit score not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.post(
  "/credit-score/delete/:id",
  common.tokenmiddleware,
  asyncHandler(deleteCreditScore)
);

/**
 * @swagger
 * /credit-score/update/{id}:
 *   put:
 *     summary: Update credit score entry
 *     tags: [Credit Score]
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
 *               score:
 *                 type: number
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Credit score updated successfully
 *       404:
 *         description: Credit score not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.put(
  "/credit-score/update/:id",
  common.tokenmiddleware,
  asyncHandler(updateCreditScore)
);

/**
 * @swagger
 * /credit-score/findBy-id/{id}:
 *   get:
 *     summary: Get credit score by ID
 *     tags: [Credit Score]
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
 *         description: Credit score retrieved successfully
 *       404:
 *         description: Credit score not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get(
  "/credit-score/findBy-id/:id",
  common.tokenmiddleware,
  asyncHandler(findCreditScoreById)
);

/**
 * @swagger
 * /credit-score/findBy-name/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Get credit score by customer name
 *     tags: [Credit Score]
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
 *       - in: query
 *         name: name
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
 *         description: Credit score retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get(
  "/credit-score/findBy-name/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(findCreditScoreByName)
);

/**
 * @swagger
 * /credit-score/find-details/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Get credit score details
 *     tags: [Credit Score]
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
 *         description: Credit score details retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get(
  "/credit-score/find-details/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(findCreditScoreDetails)
);

module.exports = router;
