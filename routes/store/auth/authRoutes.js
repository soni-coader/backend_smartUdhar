var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");
const {businessCommonMiddleware} = require("../../../helper/business-common");
const {
  otpSendIpLimiter,
  otpVerifyIpLimiter,
} = require("../../../middleware/ipRateLimit");

const {
  storeRegistration,
  storeVerificationByMobileOTP,
  storeLoginOTP,
  storeLoginVerified,

  refreshAccessToken,


  storeProfile,
  storeProfileByNumber,
  storeLogout,

  updateStore,
} = require("../../../controller/store/auth/storeAuthCTR");

/* GET users listing. */
router.get("/", function (req, res, next) {});

/**
 * @swagger
 * /store-auth/register:
 *   post:
 *     summary: Register a new store
 *     tags: [Store Auth]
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
 *                 example: "store"
 *     responses:
 *       201:
 *         description: Store registered successfully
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
 *                   example: "Store Registration Successful"
 *                 mobile_otp:
 *                   type: string
 *                   example: "123456"
 *                 store:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     email:
 *                       type: string
 *       400:
 *         description: Bad request - Invalid input or mobile already exists
 *       500:
 *         description: Internal server error
 */
// Public Routes
router.post("/store-auth/register", otpSendIpLimiter, asyncHandler(storeRegistration));

/**
 * @swagger
 * /store-auth/verification:
 *   post:
 *     summary: Verify mobile OTP for store registration
 *     tags: [Store Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - mobile
 *               - mobile_otp
 *             properties:
 *               mobile:
 *                 type: string
 *                 example: "1234567890"
 *               mobile_otp:
 *                 type: string
 *                 example: "123456"
 *     parameters:
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security
 *     responses:
 *       200:
 *         description: Mobile number verified successfully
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
 *                   example: "Mobile number verified successfully"
 *                 token:
 *                   type: string
 *                   description: JWT access token
 *                 refreshToken:
 *                   type: string
 *                   description: JWT refresh token
 *       400:
 *         description: Invalid OTP or OTP expired
 *       401:
 *         description: Missing device fingerprint
 *       404:
 *         description: Mobile number not registered
 *       500:
 *         description: Internal server error
 */
router.post(
  "/store-auth/verification",
  otpVerifyIpLimiter,
  asyncHandler(storeVerificationByMobileOTP)
);

/**
 * @swagger
 * /store-auth/login-otp:
 *   post:
 *     summary: Request login OTP for existing store
 *     tags: [Store Auth]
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
 *                 example: "store"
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
 *         description: Store not found
 *       500:
 *         description: Internal server error
 */
router.post("/store-auth/login-otp", otpSendIpLimiter, asyncHandler(storeLoginOTP));

/**
 * @swagger
 * /store-auth/login-verify:
 *   post:
 *     summary: Verify login OTP and get authentication tokens
 *     tags: [Store Auth]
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
 *                 example: "store"
 *               mobile_otp:
 *                 type: string
 *                 example: "123456"
 *     parameters:
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security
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
 *                 refreshToken:
 *                   type: string
 *                   description: JWT refresh token
 *                 store_id:
 *                   type: string
 *                 storeProfile_id:
 *                   type: string
 *       400:
 *         description: Bad request - Missing required fields
 *       401:
 *         description: Missing device fingerprint
 *       404:
 *         description: Invalid credentials
 *       500:
 *         description: Internal server error
 */
router.post(
  "/store-auth/login-verify",
  otpVerifyIpLimiter,
  asyncHandler(storeLoginVerified)
);

/**
 * @swagger
 * /store-auth/refresh-token/{refreshToken}:
 *   post:
 *     summary: Refresh access token using refresh token
 *     tags: [Store Auth]
 *     parameters:
 *       - in: path
 *         name: refreshToken
 *         required: true
 *         schema:
 *           type: string
 *         description: Refresh token
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security
 *     responses:
 *       200:
 *         description: New access token generated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 accessToken:
 *                   type: string
 *                 refreshToken:
 *                   type: string
 *       401:
 *         description: Missing refresh token or device fingerprint
 *       403:
 *         description: Invalid or expired refresh token
 *       500:
 *         description: Internal server error
 */
router.post("/store-auth/refresh-token/:refreshToken", asyncHandler(refreshAccessToken));

/**
 * @swagger
 * /store-auth/profile:
 *   get:
 *     summary: Get store profile
 *     description: Retrieve the authenticated store's profile information
 *     tags: [Store Auth]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     responses:
 *       200:
 *         description: Store profile retrieved successfully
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
 *         description: Unauthorized - Missing or invalid token/fingerprint
 *       500:
 *         description: Internal server error
 */
// // Protected Routes
router.get("/store-auth/profile", businessCommonMiddleware, asyncHandler(storeProfile));

/**
 * @swagger
 * /store-auth/profileBy-number:
 *   post:
 *     summary: Get store profile by mobile number
 *     tags: [Store Auth]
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
 *               - mobile
 *             properties:
 *               mobile:
 *                 type: string
 *                 example: "1234567890"
 *     responses:
 *       200:
 *         description: Store profile retrieved successfully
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
 *                 store:
 *                   type: array
 *                   items:
 *                     type: object
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.post("/store-auth/profileBy-number", common.tokenmiddleware, asyncHandler(storeProfileByNumber));

/**
 * @swagger
 * /store-auth/logout:
 *   post:
 *     summary: Logout store
 *     tags: [Store Auth]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     responses:
 *       200:
 *         description: Logged out successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Logged out successfully"
 *       404:
 *         description: Store not found
 *       500:
 *         description: Internal server error
 */
router.post("/store-auth/logout", common.tokenmiddleware, asyncHandler(storeLogout));

/**
 * @swagger
 * /store-auth/update-store/{id}:
 *   put:
 *     summary: Update store information
 *     tags: [Store Auth]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Store ID
 *         example: "507f1f77bcf86cd799439011"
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
 *               storeName:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               address:
 *                 type: string
 *     responses:
 *       200:
 *         description: Store updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Store updated successfully"
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Store not found
 *       500:
 *         description: Internal server error
 */
router.put("/store-auth/update-store/:id", businessCommonMiddleware, asyncHandler(updateStore));

module.exports = router;