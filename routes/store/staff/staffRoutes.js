var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");
const uploadStaffImage = require("../../../middleware/staff/uploadImage");
const uploadAndReplaceImage = require("../../../middleware/staff/uploadAndReplaceImage");

const {
  createStaff,
  updateStaff,
  deleteStaff,
  findStaffById,
  getAllStaff,
  findStaffByName,
  findStaffDetails
} = require("../../../controller/store/staff/storeStaffCTR");

/* GET staff listing. */
router.get("/store-staff", function (req, res, next) {
  res.send("Staff route working");
});

/**
 * @swagger
 * /store-staff/create:
 *   post:
 *     summary: Create a new staff member
 *     tags: [Staff]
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
 *               - name
 *               - mobile
 *               - store_id
 *               - storeProfile_id
 *             properties:
 *               name:
 *                 type: string
 *               mobile:
 *                 type: string
 *               email:
 *                 type: string
 *               address:
 *                 type: string
 *               store_id:
 *                 type: string
 *               storeProfile_id:
 *                 type: string
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Staff member created successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// Protected Routes
router.post(
  "/store-staff/create",
  common.tokenmiddleware,
  uploadStaffImage.single("image"),
  asyncHandler(createStaff)
);

/**
 * @swagger
 * /store-staff/find-all/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Get all staff members for a store
 *     tags: [Staff]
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
 *         description: List of staff members retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get(
  "/store-staff/find-all/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(getAllStaff)
);

/**
 * @swagger
 * /store-staff/delete/{id}:
 *   post:
 *     summary: Delete a staff member
 *     tags: [Staff]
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
 *         description: Staff member deleted successfully
 *       404:
 *         description: Staff member not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.post(
  "/store-staff/delete/:id",
  common.tokenmiddleware,
  asyncHandler(deleteStaff)
);

/**
 * @swagger
 * /store-staff/update/{id}:
 *   put:
 *     summary: Update staff member information
 *     tags: [Staff]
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
 *               name:
 *                 type: string
 *               mobile:
 *                 type: string
 *               email:
 *                 type: string
 *               address:
 *                 type: string
 *               image:
 *                 type: string
 *     responses:
 *       200:
 *         description: Staff member updated successfully
 *       404:
 *         description: Staff member not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.put(
  "/store-staff/update/:id",
  common.tokenmiddleware,
  uploadAndReplaceImage,
  asyncHandler(updateStaff)
);

/**
 * @swagger
 * /store-staff/findBy-id/{id}:
 *   get:
 *     summary: Get staff member by ID
 *     tags: [Staff]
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
 *         description: Staff member retrieved successfully
 *       404:
 *         description: Staff member not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get(
  "/store-staff/findBy-id/:id",
  common.tokenmiddleware,
  asyncHandler(findStaffById)
);

/**
 * @swagger
 * /store-staff/findBy-name/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Get staff member by name
 *     tags: [Staff]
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
 *         description: Staff member retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get(
  "/store-staff/findBy-name/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(findStaffByName)
);

/**
 * @swagger
 * /store-staff/find-details/{store_id}/{storeProfile_id}:
 *   get:
 *     summary: Get staff details
 *     tags: [Staff]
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
 *         description: Staff details retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get(
  "/store-staff/find-details/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(findStaffDetails)
);

module.exports = router;
