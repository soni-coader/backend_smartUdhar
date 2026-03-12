var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");
const {
  otpSendIpLimiter,
  otpVerifyIpLimiter,
} = require("../../../middleware/ipRateLimit");

const {
  adminLoginOTP,
  adminLoginVerified,
  adminProfile,
  adminLogout,
  adminUpdateProfile
} = require("../../../controller/admin/auth/adminAuthCTR");
const uploadAdmin = require("../../../middleware/admin/profile/uploadImage");

/* GET admin listing (optional, can be removed) */
router.get("/", function (req, res, next) {
  res.json({ message: "Admin Auth API" });
});

/**
 * @swagger
 * /admin-auth/login-otp:
 *   post:
 *     summary: Request admin login OTP
 *     tags: [Admin Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - mobile
 *               - roles
 *             properties:
 *               mobile:
 *                 type: string
 *                 example: "1234567890"
 *               roles:
 *                 type: string
 *                 example: "admin"
 *     responses:
 *       201:
 *         description: OTP sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "success"
 *                 mobile_otp:
 *                   type: string
 *                   example: "123456"
 *                 message:
 *                   type: string
 *                   example: "OTP Sent to mobile number"
 *       400:
 *         description: Bad request - Missing required fields
 *       404:
 *         description: Admin not found
 *       500:
 *         description: Internal server error
 */
// Public Routes
router.post("/admin-auth/login-otp", otpSendIpLimiter, asyncHandler(adminLoginOTP));

/**
 * @swagger
 * /admin-auth/login-verify:
 *   post:
 *     summary: Verify admin login OTP and get authentication token
 *     tags: [Admin Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - mobile
 *               - roles
 *               - mobile_otp
 *             properties:
 *               mobile:
 *                 type: string
 *                 example: "1234567890"
 *               roles:
 *                 type: string
 *                 example: "admin"
 *               mobile_otp:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "success"
 *                 message:
 *                   type: string
 *                   example: "Login successful"
 *                 token:
 *                   type: string
 *                   description: JWT access token
 *                 store_id:
 *                   type: string
 *       400:
 *         description: Bad request - Missing required fields
 *       404:
 *         description: Invalid credentials
 *       500:
 *         description: Internal server error
 */
router.post(
  "/admin-auth/login-verify",
  otpVerifyIpLimiter,
  asyncHandler(adminLoginVerified)
);

/**
 * @swagger
 * /admin-auth/profile:
 *   get:
 *     summary: Get admin profile
 *     description: Retrieve the authenticated admin's profile information
 *     tags: [Admin Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Admin profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "success"
 *                 message:
 *                   type: string
 *                   example: "Data fetch successful"
 *                 store:
 *                   type: object
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *       500:
 *         description: Internal server error
 */
// Protected Routes
router.get(
  "/admin-auth/profile",
  common.tokenmiddleware,
  asyncHandler(adminProfile)
);

/**
 * @swagger
 * /admin-auth/update-profile:
 *   put:
 *     summary: Update admin profile with image
 *     tags: [Admin Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               img_url:
 *                 type: string
 *                 format: binary
 *                 description: Profile image file
 *               name:
 *                 type: string
 *                 example: "Admin Name"
 *               mobile:
 *                 type: string
 *                 example: "1234567890"
 *               roles:
 *                 type: string
 *                 example: "admin"
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "success"
 *                 message:
 *                   type: string
 *                   example: "Profile updated successfully"
 *                 store:
 *                   type: object
 *       400:
 *         description: Bad request - At least one field is required
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Admin not found
 *       500:
 *         description: Internal server error
 */
router.put(
  "/admin-auth/update-profile",
  common.tokenmiddleware,
  uploadAdmin.single("img_url"),
  asyncHandler(adminUpdateProfile)
);

/**
 * @swagger
 * /admin-auth/logout:
 *   post:
 *     summary: Logout admin
 *     tags: [Admin Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logged out successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "success"
 *                 message:
 *                   type: string
 *                   example: "Logout successful (client should clear token)"
 *       500:
 *         description: Internal server error
 */
router.post(
  "/admin-auth/logout",
  common.tokenmiddleware,
  asyncHandler(adminLogout)
);

module.exports = router;
