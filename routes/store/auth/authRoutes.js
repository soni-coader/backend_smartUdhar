var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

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

// Public Routes
router.post("/store-auth/register", asyncHandler(storeRegistration));
router.post("/store-auth/verification", asyncHandler(storeVerificationByMobileOTP));
router.post('/store-auth/login-otp', asyncHandler(storeLoginOTP))
router.post('/store-auth/login-verify', asyncHandler(storeLoginVerified))

router.post('/store-auth/refresh-token/:refreshToken', asyncHandler(refreshAccessToken))

// // Protected Routes
router.get("/store-auth/profile", common.tokenmiddleware, asyncHandler(storeProfile));
router.post("/store-auth/profileBy-number", common.tokenmiddleware, asyncHandler(storeProfileByNumber));
router.post("/store-auth/logout", common.tokenmiddleware, asyncHandler(storeLogout));

router.put("/store-auth/update-store/:id", common.tokenmiddleware, asyncHandler(updateStore));

module.exports = router;