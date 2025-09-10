var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  getAllStaff,
} = require("../../../controller/admin/store/staff-listCTR"); // Make sure this path is correct


// Dashboard 
router.get("/admin/staff-list", common.tokenmiddleware, asyncHandler(getAllStaff));

module.exports = router;