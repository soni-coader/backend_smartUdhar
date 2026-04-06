var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const {businessCommonMiddleware} = require("../../../helper/business-common");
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

// Protected Routes
// businessCommonMiddleware only for create profile
router.post(
  "/store-business-profile/create",
    // uploadProfile.none(),
    businessCommonMiddleware,
  uploadProfile.fields([
    { name: "businessLogo", maxCount: 1 },
    { name: "signatureImage", maxCount: 1 },
    { name: "logoImage", maxCount: 1 },
  ]),
  asyncHandler(createProfile)
);  

router.get(
  "/store-business-profile/findBy-id/:id",
  businessCommonMiddleware,
  asyncHandler(findProfileById)
);
 
router.get(
  "/store-business-profile/find-all/:store_id",
  businessCommonMiddleware,
  asyncHandler(findAllProfiles)
);

//delete profile
router.delete(
  "/store-business-profile/delete/:id",
  businessCommonMiddleware,
  asyncHandler(deleteProfileById)
);
 
//update proofile
router.post(
  "/store-business-profile/update/:id",
  businessCommonMiddleware,
  updateProfileImage,
  asyncHandler(updateProfile)
);


module.exports = router;
