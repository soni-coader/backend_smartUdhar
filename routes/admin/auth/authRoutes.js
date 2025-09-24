var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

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

// Public Routes
router.post("/admin-auth/login-otp", asyncHandler(adminLoginOTP));
router.post("/admin-auth/login-verify", asyncHandler(adminLoginVerified));

// Protected Routes
router.get(
  "/admin-auth/profile",
  common.tokenmiddleware,
  asyncHandler(adminProfile)
);

router.put(
  "/admin-auth/update-profile",
  common.tokenmiddleware,
  uploadAdmin.single("img_url"),
  asyncHandler(adminUpdateProfile)
);

router.post(
  "/admin-auth/logout",
  common.tokenmiddleware,
  asyncHandler(adminLogout)
);

module.exports = router;
