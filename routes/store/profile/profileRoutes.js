var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");
// const businessCreate = require("../../../helper/apiBasedChecking/businessCreate");

const {
  createProfile,
  updateProfile,
  findProfileById,
  findAllProfiles,
  deleteProfileById,
} = require("../../../controller/store/profile/storeProfileCTR");
const uploadProfile = require("../../../middleware/profile/uploadProfile");
const updateProfileImage = require("../../../middleware/profile/updateProfileImage");

/* GET users listing. */
router.get("/", function (req, res, next) {});

/**
 * @swagger
 * /store-business-profile/create:
 *   post:
 *     summary: Create a new business profile
 *     tags: [Store Profile]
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
 *               - businessName
 *               - address
 *               - pincode
 *               - mobile
 *               - email
 *               - industry
 *               - store_id
 *             properties:
 *               businessName:
 *                 type: string
 *                 example: "My Business"
 *               gstNumber:
 *                 type: string
 *               city:
 *                 type: string
 *               district:
 *                 type: string
 *               state:
 *                 type: string
 *               address:
 *                 type: string
 *               pincode:
 *                 type: string
 *               mobile:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               shortBio:
 *                 type: string
 *               industry:
 *                 type: string
 *               fbURL:
 *                 type: string
 *               twitterURL:
 *                 type: string
 *               linkedInURL:
 *                 type: string
 *               instagramURL:
 *                 type: string
 *               websiteURL:
 *                 type: string
 *               store_id:
 *                 type: string
 *               businessLogo:
 *                 type: string
 *                 format: binary
 *               signatureImage:
 *                 type: string
 *                 format: binary
 *               logoImage:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Business profile created successfully
 *       400:
 *         description: Bad request - Missing required fields
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// // Protected Routes
router.post(
  "/store-business-profile/create",
    // uploadProfile.none(),
    common.tokenmiddleware,
  uploadProfile.fields([
    { name: "businessLogo", maxCount: 1 },
    { name: "signatureImage", maxCount: 1 },
    { name: "logoImage", maxCount: 1 },
  ]),
  asyncHandler(createProfile)
);
 
/**
 * @swagger
 * /store-business-profile/findBy-id/{id}:
 *   get:
 *     summary: Get business profile by ID
 *     tags: [Store Profile]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Profile ID
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     responses:
 *       200:
 *         description: Business profile retrieved successfully
 *       404:
 *         description: Profile not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get(
  "/store-business-profile/findBy-id/:id",
  common.tokenmiddleware,
  asyncHandler(findProfileById)
);

/**
 * @swagger
 * /store-business-profile/find-all/{store_id}:
 *   get:
 *     summary: Get all business profiles for a store
 *     tags: [Store Profile]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: store_id
 *         required: true
 *         schema:
 *           type: string
 *         description: Store ID
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     responses:
 *       200:
 *         description: List of business profiles retrieved successfully
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
router.get(
  "/store-business-profile/find-all/:store_id",
  common.tokenmiddleware,
  asyncHandler(findAllProfiles)
);

/**
 * @swagger
 * /store-business-profile/delete/{id}:
 *   delete:
 *     summary: Delete business profile by ID
 *     tags: [Store Profile]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Profile ID
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     responses:
 *       200:
 *         description: Business profile deleted successfully
 *       404:
 *         description: Profile not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
//delete profile
router.delete(
  "/store-business-profile/delete/:id",
  common.tokenmiddleware,
  asyncHandler(deleteProfileById)
);

/**
 * @swagger
 * /store-business-profile/update/{id}:
 *   put:
 *     summary: Update business profile
 *     tags: [Store Profile]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Profile ID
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
 *               businessName:
 *                 type: string
 *               address:
 *                 type: string
 *               mobile:
 *                 type: string
 *               email:
 *                 type: string
 *               businessLogo:
 *                 type: string
 *                 format: binary
 *               signatureImage:
 *                 type: string
 *                 format: binary
 *               logoImage:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Business profile updated successfully
 *       404:
 *         description: Profile not found
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
//update proofile
router.post(
  "/store-business-profile/update/:id",
  common.tokenmiddleware,
  updateProfileImage,
  asyncHandler(updateProfile)
);


module.exports = router;
