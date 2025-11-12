var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  createPlan,
  getPlans,
  getSinglePlan,
  updatePlan,
  deletePlan,
} = require("../../../controller/admin/plans/plansCTR");

/* GET plans API info */
router.get("/", function (req, res, next) {
  res.json({ message: "Admin Plans API" });
});

/**
 * @swagger
 * /plan/create:
 *   post:
 *     summary: Create a new plan (Admin Only)
 *     tags: [Admin Plans]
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
 *               - price
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Basic Plan"
 *               price:
 *                 type: number
 *                 example: 99.99
 *               description:
 *                 type: string
 *               features:
 *                 type: array
 *                 items:
 *                   type: string
 *               duration:
 *                 type: integer
 *                 example: 30
 *     responses:
 *       201:
 *         description: Plan created successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Create Plan (Admin Only)
router.post(
  "/plan/create",
  common.tokenmiddleware,
  asyncHandler(createPlan)
);

/**
 * @swagger
 * /plan/list:
 *   get:
 *     summary: Get all plans
 *     tags: [Admin Plans]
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
 *     responses:
 *       200:
 *         description: List of plans retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Get All Plans (Public / Admin)
router.get(
  "/plan/list",
  common.tokenmiddleware,
  asyncHandler(getPlans)
);

/**
 * @swagger
 * /plan/{id}:
 *   get:
 *     summary: Get single plan by ID
 *     tags: [Admin Plans]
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
 *         description: Plan retrieved successfully
 *       404:
 *         description: Plan not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Get Single Plan
router.get(
  "/plan/:id",
  common.tokenmiddleware,
  asyncHandler(getSinglePlan)
);

/**
 * @swagger
 * /plan/update/{id}:
 *   put:
 *     summary: Update a plan
 *     tags: [Admin Plans]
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
 *               price:
 *                 type: number
 *               description:
 *                 type: string
 *               features:
 *                 type: array
 *                 items:
 *                   type: string
 *               duration:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Plan updated successfully
 *       404:
 *         description: Plan not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Update Plan
router.put(
  "/plan/update/:id",
  common.tokenmiddleware,
  asyncHandler(updatePlan)
);

/**
 * @swagger
 * /plan/delete/{id}:
 *   delete:
 *     summary: Delete a plan
 *     tags: [Admin Plans]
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
 *         description: Plan deleted successfully
 *       404:
 *         description: Plan not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Delete Plan
router.delete(
  "/plan/delete/:id",
  common.tokenmiddleware,
  asyncHandler(deletePlan)
);

module.exports = router;
